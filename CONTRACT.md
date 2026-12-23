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

## Wider approved interface inventory (incomplete target)

The following inventory is transcribed from the approved conceptual design. It identifies the required scope and permissions but does **not** yet define complete TypeScript signatures, wire formats, security bindings, configuration, event envelopes or presentation contributions. It is not sufficient to implement or mock these operations independently. The existing producer facet above remains a proposal; reconcile its definitions and receipts against the current conceptual design before acceptance. No operational compatibility is claimed.

| Typed operation | HTTP method and path | Permission | Input → Output |
|---|---|---|---|
| `submit` | `POST /records` (handoff) | logging:submit | DiagnosticInput → Receipt; synchronous hand-off, never durable confirmation |
| `submitBatch` | `POST /records/batch` | logging:submit | DiagnosticInput[] → BatchReceipt; synchronous local hand-off, each item independent |
| `submitDurable` | `POST /records` (durable) | logging:submit | DiagnosticInput → Receipt; asynchronous bounded commitment/known refusal/uncertainty |
| `getReceipt` | `GET /receipts/:eventId` | logging:submit (own submissions) | Scope, event ID → permitted Receipt or safe unknown outcome |
| `queryRecords` | `GET /records` | logging:read | RecordQuery → Page of LoggingRecord of permitted fields |
| `getRecord` | `GET /records/:id` | logging:read | Scope, record ID → permitted LoggingRecord projection or safe refusal |
| `getSummary` | `GET /summary` | logging:read | RecordQuery without cursor, optional grouping and bucket width → Diagnostic summary |
| `getHealth` | `GET /health` | logging.health:read | Scope, bounded UTC from/to → Health |
| `getSinks` | `GET /sinks` | logging.delivery:read | Scope, optional health filter, page size/cursor → Page of Destination status |
| `checkDestination` | `POST /sinks/:id/check` | logging.delivery:check | Command, destination ID and expected revision → Operation with qualified connection/capability observation, no live diagnostic |
| `queryDelivery` | `GET /delivery` | logging.delivery:read | RecordQuery, optional destination/outcome filter → Page of record/attempt projections |
| `getPolicy` | `GET /policy` | logging.policy:read | Scope → Policy |
| `updatePolicy` | `PUT /policy` | logging.policy:change | Command, approved candidate values and expected effective revision → Operation; request responsible authority and activate only approved revision |
| `retryDelivery` | `POST /delivery/retry` | logging.delivery:retry | Command, record/destination IDs and expected work revision → Operation; known eligible non-delivery only |
| `reconcileDelivery` | `POST /delivery/reconcile` | logging.delivery:reconcile | Command, record/destination IDs and expected work revision → Operation; verify qualified provider evidence, no arbitrary caller attestation |
| `exportRecords` | `POST /exports` | logging:export | Command, RecordQuery without cursor, permitted field selection, format (CSV/JSON/archive), purpose → Operation with export ID when ready |
| `getExport` | `GET /exports/:id` | logging:export | Scope, export ID → permitted Export result and bounded stream; recheck before release |
| `withdrawExport` | `POST /exports/:id/withdraw` | logging.export:withdraw | Command, export ID and expected revision → Operation; stop future release and dispose staging when lawful |
| `importArchive` | `POST /imports` | logging:import | Command, bounded archive stream, purpose, optional approved foreign-scope mapping reference → Operation with import ID |
| `getImport` | `GET /imports/:id` | logging.import:read | Scope, import ID → authorised import status, counts and safe validation results |
| `runRetention` | `POST /retention/run` | logging.retention:run | Command, batch limit/cursor → Operation; current qualified time and preservation, counts and continuation |
| `runRecovery` | `POST /recovery/run` | logging.recovery:run | Command, work kind (intake, delivery, relay, archive, all), batch limit/cursor → Operation with reconciliation counts and continuation |
| `runProtectionMigration` | `POST /protection/run` | logging.protection:rotate | Command, approved profile/key references, expected effective revision, batch limit/cursor → Operation with migration counts and continuation |
| `restrictRecord` | `POST /records/:id/restrict` | logging:restrict | Command, record ID and expected revision → Operation; apply scope-specific restriction |
| `releaseRestriction` | `POST /records/:id/release-restriction` | logging.restriction:release | Command, record ID and expected revision → Operation; restore permitted visibility only when all restrictions released and unexpired |
| `eraseRecord` | `POST /records/:id/erase` | logging:erase | Command, record ID and expected revision → Operation; only confirmed authorised disposal |
| `applyProviderRights` | `POST /records/:id/provider-rights` | logging.provider:rights | Command, record/destination IDs and expected work revision, restriction/erasure/recovery action → Operation; independent local/provider outcomes |
| `queryOperations` | `GET /operations` | logging.operations:read | OperationQuery → Page of permitted Operation projections |
| `getOperation` | `GET /operations/:id` | logging.operations:read | Scope, operation ID → Operation |
| `cancelOperation` | `POST /operations/:id/cancel` | logging.operations:cancel plus underlying command authority | Command, operation ID and expected revision → Operation with qualified cancellation/partial effect |
| `getSources` | `GET /sources` | Applicable declared operation permission for the requested purpose | Requested scope, declared discovery purpose, bounded page size/cursor → Page of sources permitted for that operation |
| `getSourceDefinitions` | `GET /sources/:id/definitions` | logging:read | Scope, source ID, optional version/state, page size/cursor → Page of permitted DiagnosticDefinition |
| `getAccess` | `GET /access` | logging.presentation:read | Scope → authorised screen/action/field visibility, applicable assurance requirements, observation and coverage |

HTTP paths are relative to `/api/logging`; HTTP is optional. HTTP submission defaults to handoff; durable confirmation must be explicitly selected. A pending handoff is not a durable commitment. The transport selector and full request and response encodings remain to be defined before this inventory can serve as a consumer contract.

Scoped reads are authorised before pagination and aggregation. Commands require scoped identity, stable request identity, current permission and applicable policy, preservation, assurance and independent evidence. A repeated identity with different immutable input is a conflict. A missing or inaccessible resource must not disclose its existence. Commands require explicit revision where the design identifies it. Record restriction blocks affected disclosure; expiry and erasure are terminal for payload. Uncertainty must be reconciled without claiming success or blindly retrying.

### Required outcome catalogue

The following source-owned codes and retry guidance are defined by the conceptual design. Retry guidance is advisory; unknown does not permit blind retry. The complete typed error and HTTP mapping remain to be specified.

| Code | Meaning / category | Retry |
|---|---|---|
| `INVALID_DIAGNOSTIC` | Validation: Diagnostic fails its declared schema or bounds. (`invalid`) | no |
| `INVALID_REQUEST` | Validation: Query, command or supporting input fails its schema or bounds. (`invalid`) | no |
| `UNSUPPORTED_VERSION` | Validation: Input or interface version is unsupported. (`invalid`) | no |
| `INVALID_REFERENCE` | Validation: Resource association cannot be validated or permitted. (`invalid`) | no |
| `AUTHENTICATION_REQUIRED` | Access: Required trusted authentication is absent. (`unauthenticated`) | no |
| `ACCESS_DENIED` | Access: Required access decision is negative. (`forbidden`) | no |
| `AUTHORITY_UNAVAILABLE` | Access: Required trusted decision or assertion is unavailable. (`unavailable`) | conditional |
| `RESOURCE_UNAVAILABLE` | Access: Resource is absent or its existence must not be disclosed. (`not_found`) | no |
| `TIME_UNAVAILABLE` | Time: Required instant or trusted time quality cannot be established. (`unavailable`) | conditional |
| `REQUEST_CONFLICT` | Consistency: A scoped event or request ID is reused with different immutable content. (`conflict`) | no |
| `INVALID_CONFIGURATION` | Configuration: Proposed settings fail validation. (`invalid`) | no |
| `CONFIGURATION_CONFLICT` | Configuration: Expected configuration revision differs from current revision. (`conflict`) | conditional |
| `POLICY_UNAVAILABLE` | Configuration: Required applicable policy cannot be resolved. (`unavailable`) | conditional |
| `RATE_LIMIT_EXCEEDED` | Capacity: Applicable submission or operation rate limit reached. (`throttled`) | conditional |
| `CAPACITY_EXCEEDED` | Capacity: Bounded processing or storage capacity is unavailable. (`throttled`) | conditional |
| `PERSISTENCE_UNAVAILABLE` | Persistence: Required persistence provider is unavailable. (`unavailable`) | conditional |
| `PERSISTENCE_FAILED` | Persistence: Persistence failure is established; no successful commit is asserted. (`internal`) | conditional |
| `PERSISTENCE_UNCERTAIN` | Persistence: Commit outcome cannot be established. (`unavailable`) | unknown |
| `DESTINATION_UNAVAILABLE` | Delivery: Configured diagnostic destination is unavailable. (`unavailable`) | conditional |
| `DELIVERY_REFUSED` | Delivery: Destination or applicable policy refuses delivery. (`forbidden`) | no |
| `DELIVERY_EXHAUSTED` | Delivery: Approved delivery retry budget is exhausted. (`unavailable`) | conditional |
| `DELIVERY_UNCERTAIN` | Delivery: Destination effect cannot be established. (`unavailable`) | unknown |
| `INTEGRITY_FAILED` | Integrity: Required integrity or authenticity verification fails. (`internal`) | no |
| `PROTECTION_UNAVAILABLE` | Integrity: Required cryptographic protection cannot be established. (`unavailable`) | conditional |
| `PRESERVATION_REQUIRED` | Lifecycle: Applicable preservation constraint prevents disposal. (`conflict`) | no |
| `RETENTION_BLOCKED` | Lifecycle: Required retention or disposal conditions are not satisfied. (`conflict`) | conditional |
| `LIFECYCLE_CONFLICT` | Lifecycle: Concurrent or incompatible lifecycle change prevents the requested effect. (`conflict`) | conditional |
| `INVALID_ARCHIVE` | Archive: Archive fails structural, safety or validation requirements. (`invalid`) | no |
| `ARCHIVE_INCOMPATIBLE` | Archive: Archive format or version is unsupported. (`invalid`) | no |
| `ARCHIVE_CONFLICT` | Archive: Archive contains conflicting record identities or provenance. (`conflict`) | no |
| `RECOVERY_REQUIRED` | Recovery: An unresolved effect requires reconciliation before further action. (`conflict`) | conditional |
| `RECOVERY_FAILED` | Recovery: Diagnostic processing recovery failed; preserve the established or uncertain outcome. (`internal`) | unknown |
| `OPERATION_UNSUPPORTED` | General: Operation is unsupported by the selected interface or mode. (`invalid`) | no |
| `INVALID_DEFINITION` | Definition absent, retired or invalid for the verified source/code/version. (`invalid`) | no |
| `INVALID_CURSOR` | Cursor expired, malformed or not bound to current authorised query. (`invalid`) | no |
| `INPUT_TOO_LARGE` | Request, payload, archive or declared batch exceeds the relevant byte/count bound. (`invalid`) | no |
| `UNSUPPORTED_MEDIA` | Unsupported input media or encoding. (`invalid`) | no |
| `INSUFFICIENT_ASSURANCE` | Required assurance or authentication recency not established. (`forbidden`) | conditional |
| `APPROVAL_REQUIRED` | Required applicable procedure or approval is missing, stale or unverified. (`forbidden`) | conditional |
| `POLICY_DENIED` | Applicable verified policy refuses the requested processing or disclosure. (`forbidden`) | no |
| `AUDIT_UNAVAILABLE` | Required independent evidence custody or approved pending guarantee unavailable. (`unavailable`) | conditional |
| `REPLAY_INELIGIBLE` | Original event outside eligible horizon or prior disposition cannot safely be established. (`conflict`) | no |
| `DEPENDENCY_INCOMPATIBLE` | Required provider contract, resource or enabled feature is incompatible. (`unavailable`) | conditional |
| `IDENTIFIER_UNAVAILABLE` | Secure owner-ID allocation or canonical validation unavailable; no weak substitute. (`unavailable`) | conditional |
| `DESTINATION_INCOMPATIBLE` | Destination lacks required acknowledgement, protection or rights capability. (`unavailable`) | conditional |
| `EXPORT_UNAVAILABLE` | Export is not ready, withdrawn, expired or cannot lawfully be released. (`not_found`) | conditional |
| `QUEUE_CUSTODY_UNCERTAIN` | Source outbox or transport custody outcome is unresolved. (`unavailable`) | unknown |
| `OPERATION_TIMEOUT` | Bounded operation deadline reached; preserve actual known or uncertain effect. (`unavailable`) | conditional |
| `OPERATION_CANCELLED` | Work cancelled before remaining effects; preserve committed/uncertain effects. (`conflict`) | no |
| `CANCELLATION_CONFLICT` | Operation cannot be cancelled in its current state or revision. (`conflict`) | no |
| `RIGHTS_UNSUPPORTED` | Provider cannot perform the requested rights action; no provider compliance asserted. (`conflict`) | no |
| `QUERY_LIMIT_EXCEEDED` | Query exceeds permitted range, group, scan or time budget. (`invalid`) | conditional |
| `INTERNAL_ERROR` | General: Unexpected internal failure without safe specific classification. (`internal`) | unknown |

## Outstanding contract preparation

- Specify complete concrete types, signatures, bounds, scope binding, lifecycle, HTTP encoding and transport selector for every operation above, plus event relay, scheduled handlers and composition lifecycle.
- Define the exact configuration schema and defaults; public entry points, contribution shapes, screen props/events and resource declarations; archive formats and bounded stream semantics.
- Reconcile every consumed provider interface and supported version with its owner. Authentication's root contract identifies target version 2 while its capability declaration advertises version 1. Audit has stated non-tenant evidence prerequisites. Booking-facing provider facets do not by themselves establish Logging compatibility. Observability, Privacy and Workflow contracts could not be retrieved in this review; confirm publication and use their designs in the interim.
- Reconcile the producer definition and receipt structures with the full current design, including required attributes, approved references, retry vocabulary and initial scope. Preserve compatible producer behaviour; explicitly identify any proposed change requiring migration.
- Complete the machine-readable capability declaration only after provider contract versions and interface names have been reconciled. No package manifest, implementation, release or acceptance is established here.

## Scoped diagnostic ownership

A committed diagnostic is bound to the verified installation and exactly one ownership partition. The following describes the target scope value; trusted context and authorisation decisions remain server-supplied and a selector is never proof of authority.

```ts
type DiagnosticScope =
  | { installationId: string; authorityDomain: 'installation'; scopeKind: 'installation-system'; tenantId?: never; ownerGroupId?: never }
  | { installationId: string; authorityDomain: 'application'; scopeKind: 'tenant'; tenantId: string; ownerGroupId?: never }
  | { installationId: string; authorityDomain: 'application'; scopeKind: 'group' | 'personal-tenant'; tenantId: string; ownerGroupId: string }
  | { installationId: string; authorityDomain: 'application'; scopeKind: 'personal-installation'; tenantId?: never; ownerGroupId: string }
```

Scope is immutable for a committed diagnostic and its dependent work. Queries select one partition; access to descendants or shared scope requires separate decisions for each target. The source selector is bounded and cannot broaden the caller's authority. Source, producer and scope must be independently verified, not inferred from diagnostic content or membership. Source ownership of underlying facts is unchanged.

For stored records, lifecycle revision begins at 1 and advances on each committed lifecycle state change. Active records may become restricted, expired or erased. Restricted records may become active only after all applicable restrictions are explicitly released and retention and disclosure remain valid. Restricted records may expire or be erased subject to preservation authority. Expired and erased payloads must not be reconstructed or restored. Holds are authority overlays. A record is visible as stored only after confirmed commitment; acceptance and destination delivery are separate outcomes.
