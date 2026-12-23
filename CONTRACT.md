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
- Define machine-readable configuration contribution and binding shapes; public entry points, contribution shapes, screen props/events and resource declarations; archive formats and bounded stream semantics.
- Reconcile every consumed provider interface and supported version with its owner. Authentication's root contract describes target version 2; its capability declaration deliberately describes the implemented version 1 until version 2 is implemented and accepted. Reconcile the version 2 assertion interface before selecting it for Logging composition. Audit has stated non-tenant evidence prerequisites. Booking-facing provider facets do not by themselves establish Logging compatibility. Observability, Privacy and Workflow contracts could not be retrieved in this review; confirm publication and use their designs in the interim.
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

## Approved configuration requirements

Logging owns versioned definitions, validation and activation; Configuration owns approved values, effective revisions, distribution and change governance when composed. Otherwise the host supplies approved immutable values through the same contract. updatePolicy submits change requests to the responsible authority, not a second registry. Use Configuration platform (installation), tenant and group scopes; source-specific rules are entries within scoped settings. No account or guest override of diagnostic admission, retention, protection, delivery, quotas or authority; personal presentation preferences remain host-owned and isolated by account. Locked deployment settings set resource/security ceilings. Within the verified ownership partition apply platform → tenant (where present) → authorised group lineage overrides, then approved source/category/destination rules select the most restrictive applicable policy. No inheritance from a separate parent tenant, unrelated group, other account or actor's currently selected membership. Personal scope uses only applicable verified personal-group policy. Deny, preservation and mandatory requirements take precedence. Ambiguous rules fail closed. Settings are server-visible except separately authorised presentation metadata; inherited values expose only permitted effective facts, not other owners' settings, identities or credentials.

All keys below begin with `logging.`; slash-separated names denote distinct keys. Numeric values are positive safe integers unless zero explicitly allowed; units and inclusive bounds are normative (MiB/GiB binary bytes). Defaults require approved effective policy/resources, never legal permission. R = required supplied value; D = dynamic approved activation; S = restart or controlled migration. Lists have unique IDs, reject unknown properties. P = platform/installation, T = tenant, G = group; narrower values cannot expand capacity/disclosure. Configuration declarations use owner logging, version 1, applicable scopes, server visibility and sensitivity/risk; bindings and secret references remain server-only.

| Key | Type, default and allowed range | Scope / activation |
|---|---|---|
| intake.sources | R approved source IDs, producer standing, scope and required definition revisions; 1–1024 sources, up to 256 definitions/source/version active | P/T/G D |
| intake.rules | R approved finite source/category/classification/purpose/retention/disclosure/preservation rule set; ≤256 rules/scope; explicit allow only | P/T/G D |
| intake.minimumSeverity | enum debug/info/warn/error/fatal; debug, no filtering by default | P/T/G D |
| intake.payloadBytes | 8192; 512–32768 bytes, depth ≤8, ≤32 attributes, ≤16 references, ≤16 destination IDs per record | P S |
| intake.batchItems | 50; 1–100; outer envelope ≤payloadBytes × batchItems + 4096 bytes, ≤1 MiB | P D |
| intake.ratePerSecond | 500 installation, 150 per tenant and source, 150 per owning group and 150 per registered producer within its partition; each 1–5000, narrower shares ≤ applicable parent ceiling; one second burst allowance; no per-guest state | P/T/G D |
| intake.pendingItems / pendingBytes | 4096 (64–65536); 32 MiB (1–256 MiB), whichever reached first | P S |
| intake.replaySeconds / futureSkewSeconds | 604800 (60–2592000); 300 (0–900), qualified UTC; source may supply a shorter eligible period | P/T/G D |
| intake.confirmationMs | 5000; 100–30000 ms | P D |
| persistence.capacityBytes | 16 GiB default only with allocated capacity; 1 GiB–1 TiB; warn at 80%, refuse new intake at 95% of budget including owned history/work/staging; preserve required maintenance reserve | P S |
| persistence.batchItems / flushMs | 100 (1–500); 100 ms (10–1000) | P D |
| persistence.connections | 8; 2–64; reserve at least half for intake/recovery, never exceed pool allocation | P S |
| delivery.destinations | R approved destination entries (1–16 including local): id, type, connection/policy refs, supported ack/rights/check capabilities, enabled flag, allowed source/classification/purpose rules; external disabled unless approved | P/T/G D |
| delivery.concurrency | 2 per destination, total 8; 1–8 per destination and total 1–32; reserve independent healthy-sink capacity | P S |
| delivery.timeoutMs / attempts | 5000 (100–30000); 5 attempts (1–10), including initial | P/T/G D |
| delivery.retryBaseSeconds / retryMaxSeconds | 1 (1–60); 60 (1–600), maximum ≥base; bounded exponential delay with jitter ≤max, stop on exhaustion/uncertain outcome | P/T/G D |
| delivery.circuitFailures / circuitOpenSeconds | 5 (1–20) consecutive known failures; 30 (1–600), bounded single authorised probe after interval | P D |
| retention.rules | R approved expiry, preservation and disclosure policy references per scope/category/classification; default maximum eligible age 30 days, longer ≤365 days only explicitly approved; holds override expiry, not access | P/T/G D |
| retention.batchItems / intervalSeconds | 100 (1–500); 300 (60–3600) | P D |
| retention.receiptSeconds | 691200 (60–2678400), at least replaySeconds + futureSkewSeconds when lawful; if shorter required, refuse affected replay ranges | P/T/G D |
| retention.operationSeconds / healthSeconds | 2592000 (60–31536000); 604800 (60–2592000); maximum subject to approved retention | P/T/G D |
| query.pageItems / maxPageItems | 100 (1–500); 500 (1–500), default ≤maximum | P D |
| query.concurrentPerPrincipal / concurrentPerPartition | 2 (1–8); 4 (1–32); shared installation connection/worker limits also apply; count outstanding query/export jobs across the principal's concurrent sessions within the partition | P/T/G D |
| query.rangeSeconds / timeoutMs / cursorSeconds | 2678400 (60–2678400); 2000 (100–10000); 300 (10–900) | P D |
| query.groupLimit / bucketLimit | 100 (1–100); 366 (1–366) | P D |
| query.cacheSeconds | 0 (0–30), only permitted derived results | P D |
| archive.formats | enum set CSV, JSON, archive; all enabled within approved disclosure policy, import archive only | P/T/G D |
| archive.maxRecords / maxBytes / maxEncodedBytes | 10000 (1–100000); 64 MiB (1–256 MiB); 128 MiB (2–512 MiB); encoded ≥decoded, depth ≤16 | P D |
| archive.ttlSeconds / deadlineSeconds | 3600 (60–86400); 300 (30–1800); no staging beyond current lawful expiry | P/T/G D |
| archive.protection | R approved format/protection profile, permitted signer and recipient key references, authorised mapping/disclosure policy | P/T/G D |
| presentation.enabled / httpEnabled / defaultPages | false / false / true when GUI enabled; boolean; GUI requires HTTP and theme/UI; embedding remains independent of pages | P S |
| presentation.paths | six distinct protected absolute host-relative routes, defaults in §6, no credentials or query strings | P S |
| presentation.refreshSeconds | 10 (5–60), stop when hidden/unauthorised; no unlimited polling | P D |
| presentation.messages | approved namespaced key overrides, default en-GB catalogue, parameter contract unchanged | P D |
| operations.mode | enum direct/http/queue; direct; explicit remote intake enable false by default; no silent downgrade | P S |
| operations.workers / workBatchItems | 4 (1–32); 100 (1–500) | P S/D respectively |
| operations.outboxItems / outboxBytes | 10000 (100–100000); 64 MiB (1–512 MiB); required only selected queue/reliable relay mode, stop at either bound | P S |
| operations.recoverySeconds / deadlineSeconds / shutdownMs | 30 (5–300); 60 (5–300); 10000 (1000–60000) | P D |
| operations.externalScheduler | false; explicit boolean binding, approved task scope and recurrence | P S |
| protection.profile / keyReferences | R approved Cryptographic profiles and scoped key references; no key contents | P/T/G S |
| protection.rotationCheckSeconds | 86400 (3600–604800); schedule eligibility check, never rotate without approved revision | P D |
| time.evidenceMaxAgeSeconds / maxErrorMs | 120 (10–300); 1000 (10–1000), also respect provider validUntil and stricter policy | P/T/G D |
| intake.pendingAgeSeconds | 30 (1–300); on expiry return qualified unavailable/loss/uncertainty, not false rejection of committed work | P D |

Source registration contains source ID, trusted producer binding reference, permitted scopes, required definition versions and activation revision. Intake/retention rules contain ruleId, bounded source/category/classification/purpose selectors, allow/refuse, applicable severity/filter limit, approved policy ID/revision, expiry ceiling in seconds, allowed destinations and reference/attribute restrictions. Retention rules also identify permitted residual metadata and receipt/operation/health lifetimes; holds remain independent current authority. Match explicit selectors only; missing required policy refuses admission. Destination entries select validated binding/capability declarations, never manufacture grants, acknowledgement, region or rights support. Archive policy declares permitted fields/formats, purpose, signer/recipient references and eligible approved scope mapping. Configuration cannot grant disclosure or waive procedure.

Publish effective values, origin, constraints, revision, activation state and editability in getPolicy. Validate all values and cross-field relationships (budgets, scopes, available providers, key compatibility, bounds, expiry and required evidence) before activation. Apply D changes atomically to future work; revalidate queued work at effect boundary, and apply S only after compatible controlled restart/migration. Keep previous valid revision only while current and authorised; otherwise refuse affected operations. The host supplies resource allocations, not Logging-specific reusable code. No actual secrets, unsafe default tenant, ephemeral persistence or fabricated time.

<a id="design-configuration-defaults-types-and-validation"></a>

#### Replay, scheduling and limits

The replay horizon is measured from immutable source occurrence against qualified current time. Refuse new/repeated submissions outside approved horizon or beyond future skew, except read-only receipt reconciliation. Keep lawful scoped conflict evidence throughout eligibility; if disposal/recovery prevents proving eligibility, close the affected source/time range until reconciled. Never recreate disposed records. If trusted time is unavailable, local hand-off remains bounded; defer admission only up to pendingAgeSeconds, then report qualified refusal/loss or uncertainty. Cursor expiry/authority revision changes require fresh query. Backwards time correction cannot extend an expired grant, cursor or replay eligibility; forward step alone cannot authorise irreversible disposal.

The scheduler registers bounded named handlers for retention and temporary archive cleanup every retention.intervalSeconds, diagnostic/relay recovery every operations.recoverySeconds, eligible delivery retries at the policy-calculated due time and protection eligibility checks every protection.rotationCheckSeconds. A host without Scheduler uses the documented bounded local processing and recovery service for minimum mode, not a general scheduler; external scheduled registrations require a conforming provider. Coalesce missed recurring sweeps into one bounded catch-up, never replay every missed tick. No overlap for the same scope/work identity; defer or report an already-running occurrence. Pass a monotonic deadline, checkpoint unfinished work and resume with the original identity. Disable registration or cancel future work without cancelling mandatory preservation/evidence; reconcile interrupted effects before retry. Protection migration starts only with an approved profile/revision. All manual and scheduled operations use the same authority and lifecycle rules.

Operational settings are managed in Settings; locked values and provider references are read-only or lead to the responsible authorised host/Configuration surface. Do not represent these targets as operational evidence.

## Temporal Gateway producer facet

the host binds Logging's producer declaration and submit/submitDurable/getReceipt contract; map warning to warn and critical to fatal, retain info/error. Generate stable eventId per fact, category operational, source temporal-gateway, definition version 1, approved purpose/classification/retention/disclosure/preservation reference and occurrence-time evidence. No qualified occurrence time: only a bounded local degraded diagnostic, or source-authorised host observed time explicitly marked unknown; no fabricated source time. No diagnostic is a custody receipt or authority.
Gateway uses the existing LoggingService signatures unchanged; source binds stable eventId, versioned definitions, scoped context and approved policies before submit; no new producer interface, no unqualified time presented as verified, no change to existing Booking semantics.

## Supplemental target behaviour

The following approved design details extend the inventory above. They do not complete the TypeScript signatures or provider bindings; this contract remains incomplete pending the outstanding work listed above.

#### State transitions and operator intervention

| Object | Permitted transitions and conditions |
|---|---|
| Submission | Pending → filtered, rejected, throttled, unavailable, accepted/unconfirmed or uncertain; accepted/unconfirmed → accepted/committed, unavailable or uncertain. Acceptance means validated admission, not persistence; only confirmed commitment exposes a stored record. Reconcile uncertainty with original identity. Missing receipt does not establish loss/non-commit. |
| Record | Active → restricted, expired or erased; restricted → active only on explicit authorised release of all applicable restrictions with valid retention/disclosure; restricted → expired or erased only with preservation authority. Expired/erased are terminal for payload. Holds are authority overlays, not another record state. |
| Delivery | Eligible → pending attempt → delivered, refused, unavailable, exhausted or uncertain. Delivered means configured qualified acknowledgement, not independent persistence. Retry known eligible non-delivery under policy and stable identity. Reconcile uncertainty to delivered or known non-delivery, or retain uncertainty. Removed/revoked destinations stop new attempts. |
| Operation | Pending → running → completed, refused, blocked, unavailable, failed, cancelled, partially completed or uncertain. Report established effects and counts. Terminal results are immutable; reconcile uncertainty using original identity or initiate an authorised new command for a new effect. |
| Archive | Pending → staging/validating → ready (export), completed/partially completed (import), refused, failed, cancelled, withdrawn, expired or uncertain. Verify global integrity and scope before import commitment; qualified per-record conflicts may produce partial results. Never release withdrawn/expired content. |

Operators may release restrictions, check approved destinations, run bounded recovery or approved protection migration, withdraw exports and cancel cancellable work. Withdrawal is a new protected command against the export revision: stop new release atomically, fence active transfers at the next bounded boundary, withdraw content and dispose staging when lawful; preserve evidence and distinguish already delivered bytes. Protection migration requires approved profile, key authority and scope; retain authorised historical readability, no partial unauthenticated output or arbitrary key operation. Cancel only future/uncommitted work at safe checkpoints; stop further disclosure and attempts, never reverse committed effects or claim cancellation of uncertain external effects. Retention and mandatory evidence obligations continue. Resolve cancellation/completion races against committed state. Recovery reconciles interrupted intake, outbox, lifecycle and delivery using original identities and current authority; return counts and continuation. Destination checks verify approved connection reachability, authentication and supported acknowledgements without arbitrary URLs, test payloads or fabricated delivery.



#### Common API values

| Value | Required contents |
|---|---|
| DiagnosticScope | Required installationId, authorityDomain (installation/application), scopeKind (installation-system, tenant, group, personal-tenant or personal-installation); tenantId required for tenant/group/personal-tenant and absent otherwise; ownerGroupId required for group/personal-tenant/personal-installation and absent otherwise. installation-system uses installation authority; other kinds use application authority. Server-resolved and immutable for committed diagnostics and dependent work; same scope semantics as Audit, without a shared persistence or runtime dependency. |
| Scope | Exact requested DiagnosticScope and optional bounded source selector. Queries select one partition; explicit descendant or shared-scope authority is evaluated separately for each target partition, never a wildcard. No source selector means only sources permitted in that partition. Request selectors are not claims of authority. Submission binds the verified originating source. |
| RecordQuery | Scope, UTC from/to; optional time basis, supported filters, sort, page size and cursor as defined in investigation/coverage rules |
| Page | Permitted items, next cursor or end, snapshot cutoff, observation TimeObservation, coverage and omissions |
| Receipt | Status (pending, filtered, accepted, rejected, throttled, unavailable, uncertain), durability (unconfirmed or committed), safe code if applicable, eventId and record ID when known; available receipt/acceptance observations, selected hand-off guarantee and qualified retry guidance. Committed requires durable evidence; filtered is not failure or accepted record. |
| BatchReceipt | Bounded ordered Receipt list, input count and observation; no atomicity across items. |
| Command | Request ID, scope, action-specific immutable inputs, purpose/reason code for protected changes, expected revision for mutable targets and independent approval reference where required; trusted caller separately bound |
| Operation | Operation ID, request ID, scope, action, immutable target, revision, state from lifecycle table, safe code, initiation/start/last observation/completion times as available, permitted result/evidence reference, progress counts (total if known, processed, completed, refused, uncertain), cancellable flag and next cursor where applicable; import adds duplicates; retention adds held/disposed counts |
| OperationQuery | Scope, bounded UTC from/to, page size and optional cursor, action and status filters |
| Policy | Permitted effective and inherited configuration values, approved rules, policy references, revisions, limits, provenance, authority, editability and activation requirements/status |
| Health | Scope, interval and observation epoch, per-feature readiness, qualified counts, loss, backlog age and utilisation, latency, sink health, last recovery, effective revision, time evidence and coverage per investigation/coverage rules |

Cursors bind the authorised request as specified in the investigation rules. The event uniqueness key is the complete DiagnosticScope, originating source and eventId; a receipt additionally binds the originating verified producer principal. Separate partitions may reuse source event IDs without collision or cross-disclosure. A different producer claiming an existing scoped event cannot obtain its receipt or replace it. Identical authorised retries reconcile; conflicting reuse is refused. Command request identity binds partition, action and requestId, with immutable initiator and input verified on retry; an independently authorised operator may inspect or reconcile existing work through its proper operation controls, not impersonate the initiator. Replay eligibility and lawful deduplication evidence must prevent reacceptance of committed/disposed events after receipt expiry. Where prior disposition cannot be established, refuse replay. Do not extend retention solely to preserve receipts.


#### Additional public projections

The named values below are Logging-owned bounded results, not additional authoritative domain records. Every projection is filtered by current operation, resource and field authority, with observation time and coverage or omissions where relevant.

| Model | Required information |
|---|---|
| Diagnostic summary | Scope and filter binding, count/time basis, permitted totals, grouping and optional time buckets, observation TimeObservation, cutoff, coverage and omissions; unknown counts remain unknown. |
| Destination status | Scoped destination ID, approved type/connection reference and capabilities, activation revision, health (ready, degraded, unavailable, unknown, disabled), pending/backlog and latest check/attempt/acknowledgement evidence where permitted, observation and coverage; no credentials. |
| Source discovery item | Verified source ID permitted for declared purpose, eligible definition revisions and qualified coverage state where permitted; no unrelated identity attributes/grants. |
| DiagnosticDefinition | Source, code, version, category, permitted severities, operations, attribute definitions, reference/correlation fields, classification/purpose/policy constraints, optional source message reference, effective revision and active/retired state; immutable semantics. |
| Presentation access | Workspace scope, permitted screens, fields and actions, applicable assurance requirements, observation TimeObservation; no authority independent of the current server decision. |
| Export result | Export ID/revision, scoped authorised format, content or bounded stream, selected fields, filters, cutoff, count, limits, observation, coverage and expiry; content available only while authorised. |
| Import status | Scoped import ID, operation reference, accepted/duplicate/refused/uncertain counts, safe validation results and original provenance where permitted. |



#### Scheduled operations

| Handler purpose | Required permission | Bounded input and result |
|---|---|---|
| Retention processing | logging.retention:run | Approved scope and batch/cursor limits; return qualified Operation, counts and continuation where permitted. |
| Delivery retry and reconciliation | logging.delivery:retry or logging.delivery:reconcile, respectively | Approved destination/record scope and batch limits; return per-work qualified outcomes and remaining work, preserving uncertainty until reconciled. |
| Diagnostic processing recovery | logging.recovery:run | Approved scope and batch limits; return recovered, pending, refused or uncertain work counts and continuation. Revalidate original operation authority before protected effects. |
| Temporary archive cleanup | logging.retention:run | Approved scope, expiry and batch limits; return qualified disposal outcomes and continuation, subject to current preservation constraints. |
| Cryptographic rotation and migration | logging.protection:rotate | Approved scope, protection profile, key references, revision and batch limits; return qualified migration outcomes, remaining work and evidence references. Key custody and approval remain with their owners. |

Named handlers use the invocation model in [data model](#design-data-model-scheduled-invocation) and the execution rules in [functional design](#design-functional-design-scheduled-execution). Exact registration names and signatures belong in the public contract; stable handler identities must not change incompatibly.


