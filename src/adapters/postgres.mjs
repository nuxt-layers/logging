import { randomUUID } from 'node:crypto'

// All operations use a checked-out client, transaction-local configuration and one
// schema-owned lock. No connection credentials or driver ownership in Logging.
const lock = '7268425190640132'
function statement(sql) {
  let n=0
  return sql.replace(/\?(\d+)?/g,(_,index)=>'$'+(index??++n))
}
function transactionAdapter(client) {
  let rollback=false
  return {
    get rollback(){return rollback},
    async exec(command){
      if(command==='ROLLBACK')rollback=true
      else if(command!=='BEGIN IMMEDIATE'&&command!=='COMMIT')throw new Error('LOG_SQL_TRANSACTION')
    },
    prepare(sql){
      const query=async args=>{
        const result=await client.query(statement(sql),args)
        return {...result,rows:result.rows.map(row=>{
          if(!Object.hasOwn(row,'tenantid'))return row
          const {tenantid,...rest}=row
          return {...rest,tenantId:tenantid}
        })}
      }
      return {
        async get(...args){return (await query(args)).rows[0]},
        async all(...args){return (await query(args)).rows},
        async run(...args){return {changes:(await query(args)).rowCount}}
      }
    }
  }
}
export async function createPostgresDiagnosticStore(pool, capacity=100000) {
  if(!pool||typeof pool.connect!=='function'||!Number.isSafeInteger(capacity)||capacity<1||capacity>1000000)throw new Error('LOG_INVALID_CONFIG')
  async function execute(name,args,maintenance=false){
    const client=await pool.connect()
    let discard=false
    try{
      await client.query('BEGIN')
      await client.query("SET LOCAL search_path TO logging, pg_catalog")
      await client.query("SET LOCAL lock_timeout TO '5s'")
      await client.query("SET LOCAL statement_timeout TO '10s'")
      await client.query('SELECT pg_advisory_xact_lock($1::bigint)',[lock])
      // Scoped reads are restricted by RLS as well as explicit query predicates.
      // Owner operations require cross-scope capacity, retention or journal access.
      const tenant=name==='load'?args[0]:['visibility','retentionRecord'].includes(name)?args[0].tenantId:null
      await client.query("SELECT set_config('logging.scope',$1,true),set_config('logging.tenant',$2,true)",[tenant===null?'owner':'tenant',tenant??''])
      const db=transactionAdapter(client)
      const operations=makeOperations(db,capacity)
      const result=await (maintenance?operations.maintenance[name]:operations[name])(...args)
      await client.query(db.rollback?'ROLLBACK':'COMMIT')
      return result
    }catch(error){
      try{await client.query('ROLLBACK')}catch{discard=true}
      throw error
    }finally{client.release(discard)}
  }
  const client=await pool.connect()
  try{
    const {rows:[r]}=await client.query(`SELECT current_user AS role,
      current_setting('server_version_num')::integer AS version,
      (SELECT version FROM logging.schema_version WHERE singleton) AS schema_version,
      (SELECT rolbypassrls OR rolsuper FROM pg_roles WHERE rolname=current_user) AS bypass`)
    if(!r||r.version<180000||r.version>=190000||r.schema_version!==1||r.role!=='nl_logging_runtime'||r.bypass!==false)throw new Error('LOG_DATABASE_INCOMPATIBLE')
  }finally{client.release()}
  const methods=['retirementCandidates','retire','health','observeSink','reserveExternal','save','load','reserveDeliveryRecovery','finishDeliveryRecovery','updateDelivery','expired','retentionRecord','expire','commit','recordExternalObservation','recordExportRelease','visibility','pending','acknowledge']
  return {...Object.fromEntries(methods.map(name=>[name,(...args)=>execute(name,args)])),maintenance:{
    acknowledgedBefore:(...args)=>execute('acknowledgedBefore',args,true),
    removeAcknowledged:(...args)=>execute('removeAcknowledged',args,true)
  }}
}
function makeOperations(db,capacity) {
  const lookup = db.prepare("SELECT fingerprint FROM logging_requests WHERE tenant=?1 AND source=?2 AND request=?3 UNION ALL SELECT 'delivery-recovery' FROM logging_delivery_recovery WHERE tenant=?1 AND source=?2 AND request=?3 LIMIT 1")
  const insertRequest = db.prepare('INSERT INTO logging_requests(tenant,source,request,fingerprint,retirement_version) VALUES(?,?,?,?,gen_random_uuid()::text)')
  const mutate = db.prepare(`INSERT INTO logging_lifecycle(tenant,source,record,state,retirement_version) VALUES(?,?,?,?,gen_random_uuid()::text)
    ON CONFLICT(tenant,source,record) DO UPDATE SET state=CASE
    WHEN logging_lifecycle.state='erased' THEN 'erased' ELSE excluded.state END, retirement_version=excluded.retirement_version`)
  const state = db.prepare('SELECT state FROM logging_lifecycle WHERE tenant=? AND source=? AND record=?')
  const insertEvent = db.prepare('INSERT INTO logging_outbox(id,payload) VALUES(?,?)')
  const pending = db.prepare('SELECT payload FROM logging_outbox WHERE acknowledged=0 ORDER BY seq LIMIT ?')
  const acknowledge = db.prepare('UPDATE logging_outbox SET acknowledged=1, acknowledged_at=? WHERE id=? AND acknowledged=0')
  const requestCount=db.prepare('SELECT COUNT(*)::integer AS n FROM logging_requests')
  const markerCount=db.prepare('SELECT COUNT(*)::integer AS n FROM logging_lifecycle')
  const eventCount=db.prepare('SELECT COUNT(*)::integer AS n FROM logging_outbox')
  const reservations=db.prepare("SELECT COUNT(*)::integer AS n FROM logging_requests WHERE (fingerprint::jsonb->>0)='external-pending'")
  const pendingCount=db.prepare('SELECT COUNT(*)::integer AS n FROM logging_outbox WHERE acknowledged=0')
  const oldestPending=db.prepare("SELECT (payload::jsonb->>'committedAt') AS stamp FROM logging_outbox WHERE acknowledged=0 ORDER BY seq LIMIT 1")
  const eventFull=async()=>(await eventCount.get()).n+(await reservations.get()).n>=capacity
  const requestFull=async()=>(await requestCount.get()).n>=capacity
  const detailOf=x=>x.kind==='provider'?{kind:'provider',action:x.action,recordId:x.recordId,destination:x.destination}:x.kind==='policy'?{kind:'policy',expectedRevision:x.expectedRevision,revision:x.revision}:null
  const reservation=(subjectId,detail)=>JSON.stringify(['external-pending',subjectId,detail])
  // Conservative eligibility: no retained outbox reference, no unresolved reservation,
  // and no diagnostic or outstanding request in the marker's scope.
  const eligible = `
    SELECT 'request' AS kind,r.tenant AS tenantId,r.source,r.request AS id,r.retirement_version AS version
    FROM logging_requests r
    WHERE (r.fingerprint::jsonb->>0)!='external-pending'
      AND NOT EXISTS(SELECT 1 FROM logging_outbox o WHERE (o.payload::jsonb->>'tenantId')=r.tenant AND (o.payload::jsonb->>'source')=r.source AND (o.payload::jsonb->>'requestId')=r.request)
    UNION ALL
    SELECT 'marker' AS kind,l.tenant AS tenantId,l.source,l.record AS id,l.retirement_version AS version
    FROM logging_lifecycle l
    WHERE NOT EXISTS(SELECT 1 FROM logging_diagnostics d WHERE d.tenant=l.tenant AND d.source=l.source AND d.record=l.record)
      AND NOT EXISTS(SELECT 1 FROM logging_requests r WHERE r.tenant=l.tenant AND r.source=l.source)
      AND NOT EXISTS(SELECT 1 FROM logging_delivery_recovery r WHERE r.tenant=l.tenant AND r.source=l.source AND r.record=l.record)
      AND NOT EXISTS(SELECT 1 FROM logging_outbox o WHERE (o.payload::jsonb->>'tenantId')=l.tenant AND (o.payload::jsonb->>'source')=l.source AND (o.payload::jsonb->>'recordId')=l.record)
    UNION ALL
    SELECT 'recovery',r.tenant,r.source,r.request,r.retirement_version
    FROM logging_delivery_recovery r
    WHERE r.state IN ('delivered','refused')
      AND NOT EXISTS(SELECT 1 FROM logging_diagnostics d WHERE d.tenant=r.tenant AND d.source=r.source AND d.record=r.record)
    UNION ALL
    SELECT 'sink',s.tenant,s.source,s.destination,s.retirement_version
    FROM logging_sink_state s
    WHERE NOT EXISTS(SELECT 1 FROM logging_outbox o WHERE (o.payload::jsonb->>'tenantId')=s.tenant AND (o.payload::jsonb->>'source')=s.source AND (o.payload::jsonb->>'destination')=s.destination)
      AND NOT EXISTS(SELECT 1 FROM logging_diagnostics d WHERE d.tenant=s.tenant AND d.source=s.source)
  `
  return {
    async retirementCandidates(limit,after) {
      if(!Number.isSafeInteger(limit)||limit<1||limit>100)throw new Error('LOG_INVALID_LIMIT')
      return (await db.prepare('SELECT * FROM ('+eligible+') AS candidates WHERE (kind,tenantId,source,id)>(?,?,?,?) ORDER BY kind,tenantId,source,id LIMIT ?').all(after?.kind??'',after?.tenantId??'',after?.source??'',after?.id??'',limit))
    },
    async retire(candidate) {
      const {kind,tenantId,source,id,version}=candidate
      if(!['request','marker','recovery','sink'].includes(kind))return 'blocked'
      try {
        await db.exec('BEGIN IMMEDIATE')
        const current=(await db.prepare('SELECT * FROM ('+eligible+') AS candidates WHERE kind=? AND tenantId=? AND source=? AND id=?').get(kind,tenantId,source,id))
        if(!current||current.version!==version){await db.exec('ROLLBACK');return 'blocked'}
        const sql=({request:'DELETE FROM logging_requests WHERE tenant=? AND source=? AND request=? AND retirement_version=?',marker:'DELETE FROM logging_lifecycle WHERE tenant=? AND source=? AND record=? AND retirement_version=?',recovery:'DELETE FROM logging_delivery_recovery WHERE tenant=? AND source=? AND request=? AND retirement_version=?',sink:'DELETE FROM logging_sink_state WHERE tenant=? AND source=? AND destination=? AND retirement_version=?'})[kind]
        const result=(await db.prepare(sql).run(tenantId,source,id,version))
        await db.exec('COMMIT');return result.changes?'removed':'absent'
      }catch(error){try{await db.exec('ROLLBACK')}catch{}throw error}
    },
    async health() {
      return {capacity,requests:(await requestCount.get()).n,markers:(await markerCount.get()).n,events:(await eventCount.get()).n,reservations:(await reservations.get()).n,pending:(await pendingCount.get()).n,oldestPendingAt:(await oldestPending.get())?.stamp??null}
    },
    async observeSink(observation) {
      const {tenantId,source,destination,state,committedAt,timeQuality}=observation
      if(![tenantId,source,destination].every(v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(v))||
         !['ready','degraded'].includes(state)||!['verified','degraded','unknown'].includes(timeQuality)||
         !Number.isFinite(Date.parse(committedAt)))return 'uncertain'
      try {
        await db.exec('BEGIN IMMEDIATE')
        const previous=(await db.prepare('SELECT state,observed_at FROM logging_sink_state WHERE tenant=? AND source=? AND destination=?').get(tenantId,source,destination))
        if(previous&&Date.parse(previous.observed_at)>Date.parse(committedAt)){await db.exec('ROLLBACK');return 'uncertain'}
        const transition=previous?previous.state!==state:state==='degraded'
        if((!previous&&(await db.prepare('SELECT COUNT(*)::integer AS n FROM logging_sink_state').get()).n>=capacity)||(transition&&(await eventFull()))){
          await db.exec('ROLLBACK');return 'full'
        }
        ;(await db.prepare('INSERT INTO logging_sink_state(tenant,source,destination,state,observed_at,retirement_version) VALUES(?,?,?,?,?,gen_random_uuid()::text) ON CONFLICT(tenant,source,destination) DO UPDATE SET state=excluded.state,observed_at=excluded.observed_at,retirement_version=excluded.retirement_version').run(tenantId,source,destination,state,committedAt))
        if(transition){
          const event={version:1,id:randomUUID(),type:state==='degraded'?'logging.sink.degraded':'logging.sink.recovered',tenantId,source,destination,state,committedAt,timeQuality}
          ;(await insertEvent.run(event.id,JSON.stringify(event)))
        }
        await db.exec('COMMIT');return transition?'committed':'unchanged'
      }catch{try{await db.exec('ROLLBACK')}catch{}return 'uncertain'}
    },
    async reserveExternal(intent) {
      const {tenantId,source,requestId,subjectId}=intent
      const detail=detailOf(intent)
      if(!detail)return 'conflict'
      const fingerprint=reservation(subjectId,detail)
      try {
        await db.exec('BEGIN IMMEDIATE')
        const previous=(await lookup.get(tenantId,source,requestId))
        if(previous){await db.exec('ROLLBACK');return previous.fingerprint===fingerprint?'uncertain':'conflict'}
        if((await requestFull())||(await eventFull())){await db.exec('ROLLBACK');return 'full'}
        ;(await insertRequest.run(tenantId,source,requestId,fingerprint))
        await db.exec('COMMIT');return 'reserved'
      } catch {try{await db.exec('ROLLBACK')}catch{}return 'uncertain'}
    },
    async save(entry,capacity) {
      if(!Number.isSafeInteger(capacity)||capacity<1||capacity>10000)return 'uncertain'
      const r=entry.record
      try {
        await db.exec('BEGIN IMMEDIATE')
        if((await db.prepare('SELECT COUNT(*)::integer AS n FROM logging_diagnostics').get()).n>=capacity) {
          await db.exec('ROLLBACK');return 'full'
        }
        if((await state.get(r.tenantId,r.source,r.id))){await db.exec('ROLLBACK');return 'uncertain'}
        ;(await db.prepare('INSERT INTO logging_diagnostics VALUES(?,?,?,?,?,?)').run(r.tenantId,r.source,r.id,Date.parse(r.receiptTime),JSON.stringify(r),JSON.stringify(entry.delivery)))
        await db.exec('COMMIT');return 'stored'
      } catch {try{await db.exec('ROLLBACK')}catch{}return 'uncertain'}
    },
    async load(tenantId,source,limit) {
      if(!Number.isSafeInteger(limit)||limit<1||limit>10000)throw new Error('LOG_INVALID_LIMIT')
      return (await db.prepare(`SELECT d.payload,d.delivery FROM logging_diagnostics d
        LEFT JOIN logging_lifecycle l ON d.tenant=l.tenant AND d.source=l.source AND d.record=l.record
        WHERE d.tenant=? AND d.source=? AND l.state IS NULL ORDER BY d.receipt,d.record LIMIT ?`).all(tenantId,source,limit)).map(row=>({record:JSON.parse(row.payload),delivery:JSON.parse(row.delivery)}))
    },
    async reserveDeliveryRecovery(request,expected,subjectId,evidenceRef,stamp) {
      const {target,destination,requestId,mode}=request
      const {tenantId,source,id}=target
      try {
        await db.exec('BEGIN IMMEDIATE')
        const previous=(await lookup.get(tenantId,source,requestId))
        const recovery=(await db.prepare('SELECT 1 FROM logging_delivery_recovery WHERE tenant=? AND source=? AND request=?').get(tenantId,source,requestId))
        const row=(await db.prepare('SELECT delivery FROM logging_diagnostics WHERE tenant=? AND source=? AND record=?').get(tenantId,source,id))
        const current=row?JSON.parse(row.delivery).find(d=>d.target===destination):undefined
        const eligible=current&&current.status===expected.status&&current.attempts===expected.attempts&&current.time===expected.time&&
          (mode==='retry'?current.status==='exhausted'&&current.attempts>0&&current.attempts<3:mode==='reconcile'&&current.status==='uncertain')
        const pending=(await db.prepare("SELECT 1 FROM logging_delivery_recovery WHERE tenant=? AND source=? AND record=? AND destination=? AND state='pending'").get(tenantId,source,id,destination))
        if(previous||recovery||!eligible||(await state.get(tenantId,source,id))||(mode==='retry'&&pending)){
          await db.exec('ROLLBACK');return 'blocked'
        }
        if((await db.prepare('SELECT COUNT(*)::integer AS n FROM logging_delivery_recovery').get()).n>=capacity){await db.exec('ROLLBACK');return 'full'}
        ;(await db.prepare('INSERT INTO logging_delivery_recovery(tenant,source,request,record,destination,mode,subject,approval,state,evidence,stamp,retirement_version) VALUES(?,?,?,?,?,?,?,?,?,?,?,gen_random_uuid()::text)').run(tenantId,source,requestId,id,destination,mode,subjectId,evidenceRef,'pending',null,stamp))
        // Reserve before the external call. A crash can never make this a definite refusal.
        if(mode==='retry'){
          const delivery=JSON.parse(row.delivery).map(d=>d.target===destination?{...d,status:'uncertain',attempts:d.attempts+1,time:stamp}:d)
          ;(await db.prepare('UPDATE logging_diagnostics SET delivery=? WHERE tenant=? AND source=? AND record=?').run(JSON.stringify(delivery),tenantId,source,id))
        }
        await db.exec('COMMIT');return 'reserved'
      }catch{try{await db.exec('ROLLBACK')}catch{}return 'uncertain'}
    },
    async finishDeliveryRecovery(request,result,stamp) {
      const {target,destination,requestId,mode}=request
      const {tenantId,source,id}=target
      try {
        await db.exec('BEGIN IMMEDIATE')
        const reserved=(await db.prepare("SELECT * FROM logging_delivery_recovery WHERE tenant=? AND source=? AND request=? AND state='pending'").get(tenantId,source,requestId))
        const row=(await db.prepare('SELECT delivery FROM logging_diagnostics WHERE tenant=? AND source=? AND record=?').get(tenantId,source,id))
        if(!reserved||reserved.record!==id||reserved.destination!==destination||reserved.mode!==mode||!row||(await state.get(tenantId,source,id))){
          await db.exec('ROLLBACK');return 'uncertain'
        }
        const delivery=JSON.parse(row.delivery)
        const current=delivery.find(d=>d.target===destination)
        if(!current||current.status!=='uncertain'){await db.exec('ROLLBACK');return 'uncertain'}
        const status=result.status==='refused'?'exhausted':result.status
        ;(await db.prepare('UPDATE logging_diagnostics SET delivery=? WHERE tenant=? AND source=? AND record=?').run(JSON.stringify(delivery.map(d=>d.target===destination?{...d,status,time:stamp}:d)),tenantId,source,id))
        ;(await db.prepare('UPDATE logging_delivery_recovery SET state=?,evidence=?,stamp=?,retirement_version=gen_random_uuid()::text WHERE tenant=? AND source=? AND request=?').run(result.status,result.evidenceRef??null,stamp,tenantId,source,requestId))
        if(mode==='reconcile'&&result.status!=='uncertain'){
          ;(await db.prepare("UPDATE logging_delivery_recovery SET state=?,evidence=?,stamp=?,retirement_version=gen_random_uuid()::text WHERE tenant=? AND source=? AND record=? AND destination=? AND state IN ('pending','uncertain')").run(result.status,result.evidenceRef,stamp,tenantId,source,id,destination))
        }
        await db.exec('COMMIT');return 'committed'
      }catch{try{await db.exec('ROLLBACK')}catch{}return 'uncertain'}
    },
    async updateDelivery(target,delivery) {
      ;(await db.prepare('UPDATE logging_diagnostics SET delivery=? WHERE tenant=? AND source=? AND record=?').run(JSON.stringify(delivery),target.tenantId,target.source,target.id))
    },
    async expired(before,limit,after) {
      if(!Number.isSafeInteger(limit)||limit<1||limit>100||!Number.isFinite(Date.parse(before)))throw new Error('LOG_INVALID_LIMIT')
      return after ? (await db.prepare('SELECT tenant AS tenantId,source,record AS id FROM logging_diagnostics WHERE receipt<=? AND (tenant,source,record)>(?,?,?) ORDER BY tenant,source,record LIMIT ?').all(Date.parse(before),after.tenantId,after.source,after.id,limit)) : (await db.prepare('SELECT tenant AS tenantId,source,record AS id FROM logging_diagnostics WHERE receipt<=? ORDER BY tenant,source,record LIMIT ?').all(Date.parse(before),limit))
    },
    async retentionRecord(target) {
      const row=(await db.prepare('SELECT payload FROM logging_diagnostics WHERE tenant=? AND source=? AND record=?').get(target.tenantId,target.source,target.id))
      return row?JSON.parse(row.payload):null
    },
    async expire(target,before,committedAt) {
      if(!Number.isFinite(Date.parse(before))||!Number.isFinite(Date.parse(committedAt)))throw new Error('LOG_INVALID_LIMIT')
      try {
        await db.exec('BEGIN IMMEDIATE')
        if((await eventFull()))throw new Error('LOG_JOURNAL_CAPACITY')
        const result=(await db.prepare('DELETE FROM logging_diagnostics WHERE tenant=? AND source=? AND record=? AND receipt<=?').run(target.tenantId,target.source,target.id,Date.parse(before)))
        if(!result.changes){await db.exec('ROLLBACK');return 'absent'}
        const event={version:1,id:randomUUID(),type:'logging.expired',tenantId:target.tenantId,source:target.source,recordId:target.id,committedAt}
        ;(await insertEvent.run(event.id,JSON.stringify(event)))
        await db.exec('COMMIT')
        return 'removed'
      } catch(error){try{await db.exec('ROLLBACK')}catch{}throw error}
    },
    async commit(command) {
      const {action,target,requestId,subjectId,evidenceRef,committedAt}=command
      const {tenantId,source,id}=target
      if(action!=='erase'&&action!=='restrict')return 'conflict'
      const fingerprint=JSON.stringify([action,id,subjectId,evidenceRef])
      try {
        await db.exec('BEGIN IMMEDIATE')
        const previous=(await lookup.get(tenantId,source,requestId))
        if(previous) {
          await db.exec('ROLLBACK')
          return previous.fingerprint===fingerprint?'duplicate':'conflict'
        }
        if(action==='restrict'&&(await state.get(tenantId,source,id))?.state==='erased') {
          await db.exec('ROLLBACK')
          return 'conflict'
        }
        if((await requestFull())||(await eventFull())||(!(await state.get(tenantId,source,id))&&(await markerCount.get()).n>=capacity)){await db.exec('ROLLBACK');return 'full'}
        const event={version:1,id:randomUUID(),type:action==='erase'?'logging.erased':'logging.restricted',tenantId,source,recordId:id,requestId,subjectId,evidenceRef,committedAt}
        ;(await mutate.run(tenantId,source,id,action==='erase'?'erased':'restricted'))
        if(action==='erase')(await db.prepare('DELETE FROM logging_diagnostics WHERE tenant=? AND source=? AND record=?').run(tenantId,source,id))
        ;(await insertRequest.run(tenantId,source,requestId,fingerprint))
        ;(await insertEvent.run(event.id,JSON.stringify(event)))
        await db.exec('COMMIT')
        return 'committed'
      } catch {
        try {await db.exec('ROLLBACK')} catch {}
        return 'uncertain'
      }
    },
    async recordExternalObservation(observation) {
      const {tenantId,source,requestId,subjectId,evidenceRef,committedAt}=observation
      const detail=detailOf(observation)
      if(!detail||!Number.isFinite(Date.parse(committedAt)))return 'conflict'
      const fingerprint=JSON.stringify(['external',subjectId,evidenceRef,detail])
      try {
        await db.exec('BEGIN IMMEDIATE')
        const previous=(await lookup.get(tenantId,source,requestId))
        const reserved=previous?.fingerprint===reservation(subjectId,detail)
        if(previous&&!reserved){await db.exec('ROLLBACK');return previous.fingerprint===fingerprint?'duplicate':'conflict'}
        if(!reserved&&((await requestFull())||(await eventFull()))){await db.exec('ROLLBACK');return 'full'}
        const event={version:1,id:randomUUID(),type:'logging.external.confirmation.observed',tenantId,source,requestId,subjectId,evidenceRef,committedAt,...detail}
        if(reserved)(await db.prepare('UPDATE logging_requests SET fingerprint=?, retirement_version=gen_random_uuid()::text WHERE tenant=? AND source=? AND request=?').run(fingerprint,tenantId,source,requestId))
        else (await insertRequest.run(tenantId,source,requestId,fingerprint))
        ;(await insertEvent.run(event.id,JSON.stringify(event)))
        await db.exec('COMMIT')
        return 'committed'
      } catch {try{await db.exec('ROLLBACK')}catch{}return 'uncertain'}
    },
    async recordExportRelease(release) {
      const {tenantId,source,requestId,subjectId,evidenceRef,committedAt,count}=release
      if(!Number.isSafeInteger(count)||count<0||count>100||!Number.isFinite(Date.parse(committedAt)))return 'conflict'
      try {
        await db.exec('BEGIN IMMEDIATE')
        if((await lookup.get(tenantId,source,requestId))){await db.exec('ROLLBACK');return 'conflict'}
        if((await requestFull())||(await eventFull())){await db.exec('ROLLBACK');return 'full'}
        const event={version:1,id:randomUUID(),type:'logging.export.released',tenantId,source,requestId,subjectId,evidenceRef,committedAt,count}
        ;(await insertRequest.run(tenantId,source,requestId,JSON.stringify(['export',subjectId,evidenceRef])))
        ;(await insertEvent.run(event.id,JSON.stringify(event)))
        await db.exec('COMMIT')
        return 'committed'
      } catch {try{await db.exec('ROLLBACK')}catch{}return 'uncertain'}
    },
    async visibility({tenantId,source,id}) {
      return (await state.get(tenantId,source,id))?.state??'visible'
    },
    async pending(limit) {
      if(!Number.isSafeInteger(limit)||limit<1||limit>100)throw new Error('LOG_INVALID_LIMIT')
      return (await pending.all(limit)).map(row=>JSON.parse(row.payload))
    },
    async acknowledge(eventId,acknowledgedAt) {
      const ms=Date.parse(acknowledgedAt??'')
      ;(await acknowledge.run(Number.isFinite(ms)?ms:null,eventId))
    },
    maintenance: {
      async acknowledgedBefore(before,limit,after) {
        const ms=Date.parse(before)
        if(!Number.isFinite(ms)||!Number.isSafeInteger(limit)||limit<1||limit>100)throw new Error('LOG_INVALID_LIMIT')
        return (await db.prepare('SELECT payload FROM logging_outbox WHERE acknowledged=1 AND acknowledged_at<=? AND id>? ORDER BY id LIMIT ?').all(ms,after??'',limit)).map(row=>JSON.parse(row.payload))
      },
      async removeAcknowledged(eventId,before) {
        const ms=Date.parse(before)
        if(!Number.isFinite(ms))throw new Error('LOG_INVALID_LIMIT')
        return (await db.prepare('DELETE FROM logging_outbox WHERE id=? AND acknowledged=1 AND acknowledged_at<=?').run(eventId,ms)).changes?'removed':'absent'
      }
    }
  }
}
