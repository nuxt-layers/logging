import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createLogging} from '../../src/index.ts'
const caller={tenantId:'a',subjectId:'operator',assurance:null,source:'visible'}
test('source discovery is scoped, authorised and independent of stored records',async()=>{
 const service=createLogging({fixtureMode:true,resolveCaller:async(e:typeof caller)=>e,resolveProducer:async e=>e,decide:async(_,action,r)=>({allowed:action==='logging.read'&&r.source==='visible',reason:'fixture'}),now:()=>({instant:'2026-11-29T00:00:00Z',quality:'unknown'}),localSink:{write:async()=> 'delivered'},rules:['visible','hidden'].map(source=>({source,code:'fixture.ok',purpose:'test',attributes:[]})),policyRevision:'v1',retentionMs:1000})
 assert.deepEqual(await service.readSources(caller,{tenantId:'a'}),{status:'completed',sources:['visible']})
 assert.deepEqual(await service.readSources(caller,{tenantId:'b'}),{status:'rejected',sources:[]})
})
