<script setup lang="ts">
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { UiButton, UiSelectMenu, UiTable, UiBadge, UiInput, UiNavigation, UiWorkspace, UiSurface, UiEmptyState } from '#components'
const props=defineProps<{section:'overview'|'records'|'detail'|'delivery'|'settings'|'data'}>()
const route=useRoute()
const { t }=useI18n()
const defaults=useRuntimeConfig().public.loggingQueryDefaults as {tenantId?:string;source?:string;autoLoad?:boolean}
const handoff=useState<{id:string;tenantId:string;source:string;from:string;to:string}|null>('logging-detail-handoff',()=>null)
function localInput(date:Date){return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16)}
let pendingInitial:{tenantId:string;source:string;autoLoad:boolean}|null=null
const tenantId=ref(''), source=ref(''), from=ref(''), to=ref(''), recordId=ref('')
const offset=ref(0), busy=ref(false), result=ref<unknown>(null), notice=ref('')
const requestId=ref(''), destination=ref(''), action=ref('restrict'), policy=ref('')
const confirmed=ref(false)
const severity=ref(''), code=ref(''), correlation=ref('')
let generation=0
const sourceOptions=ref<string[]>([]), sourceLoading=ref(false), sourceFailed=ref(false)
watch(tenantId,async (tenant,_,onCleanup)=>{
 const controller=new AbortController()
 onCleanup(()=>controller.abort())
 source.value='';sourceOptions.value=[];sourceFailed.value=false;sourceLoading.value=false
 if(!/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(tenant))return
 sourceLoading.value=true
 try {
  const response=await $fetch<{status:string;sources:string[]}>('/api/logging/operation',{method:'POST',headers:{'x-logging-request':'1'},body:{operation:'sources',input:{tenantId:tenant}},signal:controller.signal})
  if(!controller.signal.aborted){sourceOptions.value=response.status==='completed'?response.sources:[];sourceFailed.value=response.status!=='completed'}
 }catch{if(!controller.signal.aborted)sourceFailed.value=true}
 finally{
  if(!controller.signal.aborted){
   sourceLoading.value=false
   const pending=pendingInitial;pendingInitial=null
   if(pending&&pending.tenantId===tenant&&sourceOptions.value.includes(pending.source)){
    source.value=pending.source
    if(pending.autoLoad)void call()
   }
  }
 }
},{flush:'sync'})
const intent=ref('')
const routes=[['overview','/logging'],['records','/logging/records'],['delivery','/logging/delivery'],['settings','/logging/settings'],['data','/logging/data-management']]
const navigationItems=computed(()=>routes.map(([key,path])=>({key:key!,to:path!,label:t('logging.'+key),current:props.section===key||(props.section==='detail'&&key==='records')})))
const navigationPaths:Record<string,string> = {
 overview:'M3 3v18h18M7 14l4-4 4 4 5-6',
 records:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
 delivery:'M3 7h18M3 12h18M3 17h18M7 7h.01M7 12h.01M7 17h.01',
 settings:'M4 6h16M4 12h16M4 18h16M8 4v4M16 10v4M10 16v4',
 data:'M4 7c0-2 3.6-4 8-4s8 2 8 4-3.6 4-8 4-8-2-8-4ZM4 7v10c0 2 3.6 4 8 4s8-2 8-4V7M4 12c0 2 3.6 4 8 4s8-2 8-4'
}
function severityTone(level:string):'neutral'|'info'|'warning'|'error' {
 return level==='fatal'||level==='error'?'error':level==='warn'?'warning':level==='info'?'info':'neutral'
}
function deliveryTone(status:string):'neutral'|'success'|'warning'|'error'|'notification' {
 return status==='delivered'?'success':status==='uncertain'?'warning':status==='exhausted'||status==='refused'?'error':status==='retrying'||status==='pending'?'notification':'neutral'
}
const operation=computed(()=>({overview:'health',records:'records',detail:'records',delivery:'delivery',settings:'policy',data:'records'}[props.section]))
const detailId=computed(()=>props.section==='detail'?String(route.params.id??''):recordId.value)
const outcome=computed(()=>{const r=result.value as {status?:string}|null;return typeof r?.status==='string'&&['completed','completed-local','committed','confirmed','blocked','rejected','unavailable','uncertain','conflict','delivered','refused'].includes(r.status)?r.status:'unknown'})
const health=computed(()=>{const r=result.value as {records?:number;delivered?:number;exhausted?:number;uncertain?:number;withoutDelivery?:number;backlogRecords?:number;coverage?:string}|null;return props.section==='overview'&&r&&typeof r.records==='number'?r:null})
type DiagnosticRow={id:string;code:string;severity:string;receiptTime:string;source:string;correlation?:string}
type DeliveryRow={id:string;delivery:{target:string;status:string;attempts:number;time:string}[]}
const rows=computed(()=>{const r=result.value as {records?:(DiagnosticRow|DeliveryRow)[]}|null;return Array.isArray(r?.records)?r.records:[]})
const diagnosticRows=computed(()=>rows.value.filter((r):r is DiagnosticRow=>'code' in r))
const deliveryRows=computed(()=>rows.value.filter((r):r is DeliveryRow=>'delivery' in r).flatMap(r=>r.delivery.map(d=>({...d,id:r.id}))))
const recordColumns=computed(()=>[{accessorKey:'receiptTime',header:t('logging.receiptTime')},{accessorKey:'code',header:t('logging.code')},{accessorKey:'severity',header:t('logging.severity')},{accessorKey:'correlation',header:t('logging.correlation')},{accessorKey:'id',header:t('logging.recordId')}])
const deliveryColumns=computed(()=>[{accessorKey:'id',header:t('logging.recordId')},{accessorKey:'target',header:t('logging.destination')},{accessorKey:'status',header:t('logging.deliveryStatus')},{accessorKey:'attempts',header:t('logging.attempts')},{accessorKey:'time',header:t('logging.receiptTime')}])
function selectDelivery(row:DeliveryRow['delivery'][number]&{id:string}){
 recordId.value=row.id;destination.value=row.target
 intent.value=row.status==='uncertain'?'delivery.reconcile':'delivery.retry'
 requestId.value=globalThis.crypto.randomUUID()
}
const policyView=computed(()=>{const r=result.value as {policy?:{revision:string;rules:{source:string;code:string;purpose:string;minimumSeverity?:string;sampleEvery?:number;destinations?:string[]}[]}}|null;return r?.policy})
const policyColumns=computed(()=>[{accessorKey:'code',header:t('logging.code')},{accessorKey:'purpose',header:t('logging.purpose')},{accessorKey:'minimumSeverity',header:t('logging.severity')},{accessorKey:'sampleEvery',header:t('logging.sampleEvery')},{accessorKey:'destinations',header:t('logging.destination')}])
function query(){
 return {tenantId:tenantId.value,source:source.value,from:new Date(from.value).toISOString(),to:new Date(to.value).toISOString(),limit:20,offset:offset.value,...(detailId.value?{id:detailId.value}:{}),...(severity.value?{severity:severity.value}:{}),...(code.value?{code:code.value}:{}),...(correlation.value?{correlation:correlation.value}:{})}
}
async function call(op:string=operation.value){
 if(busy.value)return
 const requestGeneration=++generation
 result.value=null;notice.value='';busy.value=true
 try {
  const target={tenantId:tenantId.value,source:source.value,id:detailId.value}
  const mutating=['erase','restrict','provider','policy.change','export','delivery.retry','delivery.reconcile'].includes(op)
  if(mutating&&(!confirmed.value||intent.value!==op)){notice.value=t('logging.confirmRequired');return}
  let input:unknown
  if(op==='policy')input={tenantId:tenantId.value,source:source.value}
  else if(op==='erase'||op==='restrict')input=target
  else if(op==='delivery.retry'||op==='delivery.reconcile')input={target,destination:destination.value,requestId:requestId.value,mode:op==='delivery.retry'?'retry':'reconcile'}
  else if(op==='provider')input={action:action.value,target,destination:destination.value,requestId:requestId.value}
  else if(op==='policy.change')input={...JSON.parse(policy.value),tenantId:tenantId.value,source:source.value,requestId:requestId.value}
  else input=query()
  confirmed.value=false
  const response=await $fetch('/api/logging/operation',{method:'POST',headers:{'x-logging-request':'1'},body:{operation:op,input,requestId:requestId.value}})
  if(requestGeneration!==generation)return
  result.value=response
  notice.value=t('logging.outcome.'+outcome.value)
 } catch {if(requestGeneration===generation)notice.value=t('logging.failed')}
 finally {busy.value=false;confirmed.value=false}
}
function clear(){generation++;result.value=null;notice.value='';offset.value=0;confirmed.value=false}
watch([tenantId,source,from,to,detailId,severity,code,correlation,requestId,destination,action,policy,intent,()=>route.fullPath],clear,{flush:'sync'})
function openDetail(row:DiagnosticRow){
 handoff.value={id:row.id,tenantId:tenantId.value,source:source.value,from:from.value,to:to.value}
}
function initialise(){
 const saved=handoff.value
 handoff.value=null
 pendingInitial=null
 tenantId.value='';source.value='';recordId.value='';requestId.value='';destination.value='';policy.value='';intent.value='';severity.value='';code.value='';correlation.value=''
 const detail=props.section==='detail'&&saved&&saved.id===detailId.value?saved:null
 const tenant=detail?.tenantId??defaults?.tenantId??''
 const preferred=detail?.source??defaults?.source??''
 from.value=detail?.from??localInput(new Date(Date.now()-86400000))
 to.value=detail?.to??localInput(new Date(Date.now()+60000))
 pendingInitial={tenantId:tenant,source:preferred,autoLoad:!!detail||!!defaults?.autoLoad}
 tenantId.value=tenant
}
onMounted(initialise)
onBeforeUnmount(()=>{pendingInitial=null;generation++})
watch(()=>route.fullPath,()=>{if(import.meta.client)initialise()},{flush:'post'})
</script>

<template>
 <UiSurface as="section" :bordered="false" class="logging-panel gap-step-md" :labelled-by="'logging-title-'+section">
  <h1 class="text-title font-bold wrap-anywhere" :id="'logging-title-'+section">{{ t('logging.'+section) }}</h1>
  <UiNavigation :label="t('logging.navigation')" :items="navigationItems">
   <template #icon="{item}">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="size-5" aria-hidden="true" focusable="false"><path :d="navigationPaths[item.key]"/></svg>
   </template>
  </UiNavigation>
  <UiWorkspace>
   <template #toolbar>
  <form class="logging-fields gap-step-md" @submit.prevent="offset=0;call()">
   <label class="gap-step-2xs">{{ t('logging.tenant') }}<UiInput v-model="tenantId" required maxlength="96" @input="clear" class="mt-0! min-h-[44px]!"/></label>
   <label class="gap-step-2xs">{{ t('logging.source') }}<UiSelectMenu class="min-h-[44px] w-full" v-model="source" :items="sourceOptions" :placeholder="t('logging.chooseSource')" :disabled="sourceLoading||!sourceOptions.length" :aria-label="t('logging.source')" /></label>
   <p v-if="sourceFailed" role="status">{{ t('logging.sourcesUnavailable') }}</p>
   <template v-if="section!=='settings'">
    <label class="gap-step-2xs">{{ t('logging.from') }}<input class="min-h-[44px] w-full px-step-sm py-step-xs rounded-control border border-edge-input-default bg-fill-input-default text-pen-input-default focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-input-focus" v-model="from" required type="datetime-local" @input="clear"></label>
    <label class="gap-step-2xs">{{ t('logging.to') }}<input class="min-h-[44px] w-full px-step-sm py-step-xs rounded-control border border-edge-input-default bg-fill-input-default text-pen-input-default focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-input-focus" v-model="to" required type="datetime-local" @input="clear"></label>
    <label v-if="section==='data'||section==='delivery'" class="gap-step-2xs">{{ t('logging.recordId') }}<UiInput v-model="recordId" maxlength="96" @input="clear" class="mt-0! min-h-[44px]!"/></label>
    <label v-if="section!=='detail'">{{ t('logging.severity') }}<select class="min-h-[44px] w-full px-step-sm py-step-xs rounded-control border border-edge-input-default bg-fill-input-default text-pen-input-default focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-input-focus" v-model="severity"><option value="">{{ t('logging.allSeverities') }}</option><option v-for="level in ['debug','info','warn','error','fatal']" :key="level" :value="level">{{ t('logging.severity.'+level) }}</option></select></label>
    <label v-if="section!=='detail'">{{ t('logging.code') }}<UiInput v-model="code" type="search" maxlength="96" class="mt-0! min-h-[44px]!"/></label>
    <label v-if="section!=='detail'">{{ t('logging.correlation') }}<UiInput v-model="correlation" type="search" maxlength="96" class="mt-0! min-h-[44px]!"/></label>
   </template>
   <UiButton touch-target type="submit" :disabled="busy">{{ t('logging.load') }}</UiButton>
  </form>
   </template>
   <div class="logging-content gap-step-md">
  <p role="status" aria-live="polite" class="text-body wrap-anywhere">{{ busy?t('logging.loading'):notice }}</p>
  <template v-if="result">
   <h2 class="text-heading font-bold wrap-anywhere">{{ t('logging.result') }}</h2>
   <p class="text-body text-pen-muted-default wrap-anywhere">{{ t('logging.outcome.'+outcome) }}</p>
   <dl v-if="health" class="logging-fields logging-health gap-step-md"><UiSurface v-for="key in (['records','delivered','exhausted','uncertain','withoutDelivery','backlogRecords'] as const)" :key="key" as="div" class="min-w-0">
    <dt class="text-caption text-pen-muted-default wrap-anywhere">{{ t('logging.health.'+key) }}</dt><dd class="text-title font-semibold tabular-nums wrap-anywhere">{{ health[key] }}</dd>
   </UiSurface></dl>
   <p v-if="health" class="text-body wrap-anywhere">{{ t('logging.health.coverage') }}: {{ health.coverage }}</p>
   <UiEmptyState v-if="['records','data','detail'].includes(section)&&outcome==='completed'&&!diagnosticRows.length" :title="t('logging.empty')"/>
   <UiTable v-if="['records','data','detail'].includes(section)&&outcome==='completed'&&diagnosticRows.length" :data="diagnosticRows" :columns="recordColumns" :label="t('logging.records')" row-key="id">
    <template #cell="{row,column,text}">
     <template v-if="column.accessorKey==='id'"><NuxtLink v-if="section!=='detail'" class="text-pen-link-default focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-link-focus" :to="'/logging/records/'+encodeURIComponent(row.id)" @click="openDetail(row)">{{ row.id }}</NuxtLink><span v-else>{{ row.id }}</span></template>
     <UiBadge v-else-if="column.accessorKey==='severity'" :tone="severityTone(row.severity)">{{ t('logging.severity.'+row.severity) }}</UiBadge>
     <template v-else>{{ text }}</template>
    </template>
   </UiTable>
   <UiEmptyState v-if="section==='delivery'&&outcome==='completed'&&!deliveryRows.length" :title="t('logging.emptyDelivery')"/>
   <UiTable v-if="section==='delivery'&&outcome==='completed'&&deliveryRows.length" :data="deliveryRows" :columns="deliveryColumns" :label="t('logging.delivery')">
    <template #cell="{row,column,text}"><UiButton touch-target v-if="column.accessorKey==='target'" type="button" variant="quiet" class="wrap-anywhere" :disabled="row.status==='delivered'||row.target==='local'||(row.status==='exhausted'&&(row.attempts===0||row.attempts>=3))" @click="selectDelivery(row)">{{ row.target }}</UiButton><UiBadge v-else-if="column.accessorKey==='status'" :tone="deliveryTone(row.status)">{{ text }}</UiBadge><template v-else>{{ text }}</template></template>
   </UiTable>
   <template v-if="policyView"><p>{{ t('logging.policyRevision') }}: {{ policyView.revision }}</p><UiTable :data="policyView.rules" :columns="policyColumns" :label="t('logging.settings')"/></template>
   <details class="min-w-0"><summary class="min-h-[44px] cursor-pointer py-step-sm font-medium focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-base-focus">{{ t('logging.technicalDetails') }}</summary><pre tabindex="0" class="p-step-md border border-edge-base-default bg-fill-base-default text-pen-base-default focus-visible:outline-focus focus-visible:outline-edge-base-focus">{{ JSON.stringify(result,null,2) }}</pre></details>
   <div v-if="section==='records'||section==='delivery'" class="flex flex-wrap gap-step-sm">
    <UiButton touch-target variant="secondary" :disabled="busy||offset===0" @click="offset=Math.max(0,offset-20);call()">{{ t('logging.previous') }}</UiButton>
    <UiButton touch-target variant="secondary" :disabled="busy||rows.length<20" @click="offset+=20;call()">{{ t('logging.next') }}</UiButton>
   </div>
  </template>
  <fieldset v-if="section==='delivery'" class="logging-fields gap-step-md rounded-panel border border-edge-base-default p-step-md">
   <legend class="px-step-xs text-heading font-semibold wrap-anywhere">{{ t('logging.deliveryRecovery') }}</legend>
   <label class="gap-step-2xs">{{ t('logging.requestId') }}<UiInput v-model="requestId" maxlength="96" class="mt-0! min-h-[44px]!"/></label>
   <label class="gap-step-2xs">{{ t('logging.destination') }}<UiInput v-model="destination" maxlength="96" class="mt-0! min-h-[44px]!"/></label>
   <label class="gap-step-2xs">{{ t('logging.intent') }}<select v-model="intent" class="min-h-[44px] w-full rounded-control px-step-sm py-step-xs border border-edge-input-default bg-fill-input-default text-pen-input-default focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-input-focus"><option value="">{{ t('logging.chooseOperation') }}</option><option value="delivery.retry">{{ t('logging.retryDelivery') }}</option><option value="delivery.reconcile">{{ t('logging.reconcileDelivery') }}</option></select></label>
   <label class="logging-confirm gap-step-xs"><input v-model="confirmed" type="checkbox" class="size-5 shrink-0 focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-base-focus">{{ t('logging.confirm') }}</label>
   <UiButton touch-target type="button" :disabled="busy||!confirmed||!tenantId||!source||!recordId||!requestId||!destination||!['delivery.retry','delivery.reconcile'].includes(intent)" @click="call(intent)">{{ t('logging.executeRecovery') }}</UiButton>
  </fieldset>
  <fieldset class="logging-fields gap-step-md rounded-panel border border-edge-base-default p-step-md" v-if="section==='settings'||section==='data'">
   <legend class="px-step-xs text-heading font-semibold wrap-anywhere">{{ t('logging.protected') }}</legend>
   <label class="gap-step-2xs">{{ t('logging.requestId') }}<UiInput v-model="requestId" maxlength="96" class="mt-0! min-h-[44px]!"/></label>
   <label class="gap-step-2xs">{{ t('logging.intent') }}<select class="min-h-[44px] w-full px-step-sm py-step-xs rounded-control border border-edge-input-default bg-fill-input-default text-pen-input-default focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-input-focus" v-model="intent"><option value="">{{ t('logging.chooseOperation') }}</option><option v-if="section==='settings'" value="policy.change">{{ t('logging.changePolicy') }}</option><template v-else><option v-for="op in ['export','restrict','erase','provider']" :key="op" :value="op">{{ t('logging.'+op) }}</option></template></select></label>
   <label class="logging-confirm gap-step-xs"><input v-model="confirmed" type="checkbox" class="size-5 shrink-0 focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-base-focus">{{ t('logging.confirm') }}</label>
   <template v-if="section==='settings'">
    <label class="logging-wide gap-step-2xs">{{ t('logging.policyJson') }}<textarea class="min-h-[44px] w-full px-step-sm py-step-xs rounded-control border border-edge-input-default bg-fill-input-default text-pen-input-default focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-input-focus" v-model="policy" rows="6" maxlength="16000"/></label>
    <UiButton touch-target :disabled="busy||!confirmed||!requestId||intent!=='policy.change'" @click="call('policy.change')">{{ t('logging.changePolicy') }}</UiButton>
   </template>
   <template v-else>
    <UiButton touch-target :disabled="busy||!confirmed||!requestId||intent!=='export'" @click="call('export')">{{ t('logging.export') }}</UiButton>
    <UiButton touch-target :disabled="busy||!confirmed||!requestId||!recordId||intent!=='restrict'" @click="call('restrict')">{{ t('logging.restrict') }}</UiButton>
    <UiButton touch-target variant="danger" :disabled="busy||!confirmed||!requestId||!recordId||intent!=='erase'" @click="call('erase')">{{ t('logging.erase') }}</UiButton>
    <label class="gap-step-2xs">{{ t('logging.destination') }}<UiInput v-model="destination" maxlength="96" class="mt-0! min-h-[44px]!"/></label>
    <label class="gap-step-2xs">{{ t('logging.action') }}<select class="min-h-[44px] w-full px-step-sm py-step-xs rounded-control border border-edge-input-default bg-fill-input-default text-pen-input-default focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-input-focus" v-model="action"><option value="restrict">{{t('logging.restrict')}}</option><option value="erase">{{t('logging.erase')}}</option><option value="recover">{{t('logging.recover')}}</option></select></label>
    <UiButton touch-target :disabled="busy||!confirmed||!requestId||!recordId||!destination||intent!=='provider'" @click="call('provider')">{{t('logging.provider')}}</UiButton>
   </template>
  </fieldset>
   </div>
  </UiWorkspace>
 </UiSurface>
</template>
<style scoped>
.logging-panel,.logging-content{display:grid;grid-template-columns:minmax(0,1fr);min-width:0;max-width:100%}
.logging-panel > *,.logging-content > *{min-width:0;max-width:100%}
.logging-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr));align-items:end;min-inline-size:0}
.logging-health{align-items:stretch}
.logging-wide{grid-column:1/-1}
.logging-fields > *{min-width:0;max-width:100%}
label{display:grid;grid-template-columns:minmax(0,1fr);min-width:0;max-width:100%;overflow-wrap:anywhere}
.logging-confirm{display:flex;align-items:center;min-height:44px;grid-column:1/-1}
input,textarea,select,button{font:inherit;min-width:0;max-width:100%}
pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:32rem;overflow:auto}
</style>
