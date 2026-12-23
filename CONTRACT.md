# Logging public contract

| Status | Value |
|---|---|
| Contract | 1.0.0-target (proposed) |
| Scope | Producer declarations and diagnostic intake/receipt facet required by Booking and other source owners |
| Implementation, release and acceptance | Not established by this document; no operational compatibility or release is claimed. |

This is an owner-side target contract proposal for review under ADR-0012 and ADR-0021, derived from the approved conceptual design. It is not an alternative production interface or permission bypass. Test substitutes are isolated under DEP-05. No implementation source is required to consume the specified facet. Other owner functions remain governed by the conceptual design; this bounded reconciliation does not claim their complete public specification.

## Install and trusted composition

Target package `@nuxt-layers/logging`; typed framework-independent LoggingService supplied by owner composition, with producer identity and scoped current authority bound per invocation. No direct producer transport, SQL, global singleton or browser trust. Owner supplies declaration registration and approved policy, persistence and delivery bindings; producer supplies versioned diagnostic definition, minimal data and verified source context. No Audit substitution.

```ts
type Instant = string
type Severity = 'debug'|'info'|'warn'|'error'|'fatal'
type PolicyReference = { id: string; revision: string }
type TimeEvidence = { quality: 'verified'|'degraded'|'unknown'; provenance: 'source'|'host'|'external'; sourceRef?: string; qualificationRef?: string }
type ResourceReference = { ownerArtefact: string; resourceType: string; resourceId: string; relation: 'subject'|'related'|'cause' }
type AttributeDefinition = { key: string; kind: 'boolean' } | { key: string; kind: 'number'; min: number; max: number } | { key: string; kind: 'token'; values: readonly string[] }
type DiagnosticDefinition = { source: string; code: string; version: number; category: string; severities: readonly Severity[];
  operations: readonly string[]; attributes: readonly AttributeDefinition[]; classification: string; purpose: string;
  retention: PolicyReference; disclosure: PolicyReference; preservation: PolicyReference }
type DiagnosticInput = { version: 1; eventId: string; code: string; definitionVersion?: number; severity: Severity;
  occurrenceTime: Instant; occurrenceTimeEvidence?: TimeEvidence; context: { operation: string; processId?: string; executionId?: string; actorKind?: string; actorRef?: string };
  references?: readonly ResourceReference[]; correlationId?: string; causationId?: string; traceId?: string; spanId?: string;
  category: string; classification: string; purpose: string; retention: PolicyReference & { expiresAt: Instant };
  disclosure: PolicyReference & { destinationIds: readonly string[] }; preservation: PolicyReference;
  attributes?: Readonly<Record<string,number|boolean|string>> }
type Receipt = { status: 'pending'|'filtered'|'accepted'|'rejected'|'throttled'|'unavailable'|'uncertain';
  durability: 'unconfirmed'|'committed'; eventId: string; recordId?: string; code?: string;
  observedAt?: Instant; acceptedAt?: Instant; handoff: string; retry?: 'no'|'conditional' }
interface LoggingService {
  submit(input: DiagnosticInput): Receipt
  submitBatch(inputs: readonly DiagnosticInput[]): { items: readonly Receipt[]; inputCount: number; observedAt?: Instant }
  submitDurable(input: DiagnosticInput): Promise<Receipt>
  getReceipt(eventId: string): Promise<Receipt>
}
```

Trusted declaration admission is at composition; each code/version immutable, only approved category/severity/operations/attributes and policies admitted; source cannot self-grant retention or disclosure. Validate genuine tenant/group/installation scope, producer, policy and reference permission independently; no arbitrary string attributes except exact enumerated tokens. Default encoded payload 8192 bytes (configured 512–32768), depth 8, ≤32 attributes/16 references/16 destinations; batch default 50, max 100 and ≤1 MiB. No secrets, arbitrary errors, names, raw bodies or stacks. Same source/partition/eventId and immutable payload reconciles; conflicting payload rejected; no duplicate durable record. Submit returns bounded synchronous handoff only, pending not durable. SubmitDurable confirms only owned commit within configured confirmation deadline, not destination delivery. Receipt accepted+committed requires durable evidence and record ID; filtered is explicitly not durable acceptance; lost confirmation uncertain. GetReceipt reauthorises original source and scope; no raw payload. Batch item order matches input, independent outcomes. Logging outage never reverses a Booking commit, substitutes Audit or grants authority. Booking maps warning → warn, adds approved source definition/context, stable event ID and occurrence evidence; arbitrary strings removed; ordinary diagnostic loss only safe health/fallback. Independent verification covers declaration conflicts, misbound actor/tenant, payload rejection, queue saturation, pending versus committed, duplicate and uncertain receipt, filtering and outage. Wider operator and retention surface remains in [Logging conceptual design](https://github.com/nuxt-layers/architecture/blob/de36c73ea30f89d5e925d991cdfc10e8079408be/docs/services/logging/services-record.md).

## Temporal Gateway producer facet

the host binds Logging's producer declaration and submit/submitDurable/getReceipt contract; map warning to warn and critical to fatal, retain info/error. Generate stable eventId per fact, category operational, source temporal-gateway, definition version 1, approved purpose/classification/retention/disclosure/preservation reference and occurrence-time evidence. No qualified occurrence time: only a bounded local degraded diagnostic, or source-authorised host observed time explicitly marked unknown; no fabricated source time. No diagnostic is a custody receipt or authority.
Gateway uses the existing LoggingService signatures unchanged; source binds stable eventId, versioned definitions, scoped context and approved policies before submit; no new producer interface, no unqualified time presented as verified, no change to existing Booking semantics.
