# Logging — Service Record

**Summary:** Logging records technical diagnostics and tracks their delivery. It helps authorised users identify faults and assess service health.

## 1. Purpose and ownership (LOG-01, LOG-03)

Logging owns:

- Diagnostic records, submission, processing, destination selection, delivery, lifecycle execution and archive export and import.
- Data schemas, repositories, migrations and transactions.
- Initialisation, readiness, recovery and shutdown.
- Configuration schema, validation and application.
- Public contracts, declarations of required operation permissions and thin integrations with public provider contracts.
- Optional GUI, typed client, interaction logic and state.
- Native user help, stable help context identifiers, interface message catalogues, translations and version-compatible resource contributions.

All interactions use documented public interfaces or declared host-supplied ports. Neither Logging nor another artefact may access the other's private code, database schemas or internal state. Prohibit circular runtime and bootstrap dependencies; reciprocal public cooperation must not create recursive processing or mandatory mutual initialisation. The host supplies trusted resources, providers and application policy, not Logging-specific implementation.

Routine diagnostics must not delay, block or undo otherwise permitted business operations. Mandatory security and Audit controls retain their independent guarantees.

| Responsibility outside the artefact | Owner |
|---|---|
| User and artefact identities, tenant hierarchy and registration | Identity; host composition |
| Trusted caller and producer identity | Authentication |
| Roles, grants, permission policy and resource access decisions | Authorisation |
| Message transport, custody, acknowledgement, redelivery, quarantine and transport recovery | Message Queue |
| Source operation, diagnostic data, associations, minimisation and applicable data-handling policy selection | Contributing artefact |
| Approved settings and policy revisions | Configuration and responsible policy owners |
| Applicable privacy, legal and preservation requirements | Privacy and Legal Compliance |
| Normalised error classification and safe error projection | Error Normalisation |
| Due-time scheduling and scheduled execution dispatch | Scheduler |
| Approval workflows and qualified approval outcomes | Workflow |
| Trusted time, applicable time validation and formatting | Clock |
| Cryptographic protection mechanisms | Cryptographic |
| Accountable evidence and custody | Audit |
| Metric histories, traces and alerts | Observability |
| Derived reports and indexes | Reporting and Search |
| Help discovery, validation, resolution, navigation and presentation | Help |
| Effective locale and approved fallback policy | Host application, using the applicable preference contracts |
| Infrastructure, credentials, deployment and database backup/restoration | Host and Infrastructure |

### Objectives and scope

Give producers a single safe way to record technical events without slowing business operations; give operators the information needed to identify faults, correlate incidents, see diagnostic gaps and recover delivery. Investigators follow authorised source, operation, correlation and time references; administrators manage scoped policy and destination health; data custodians manage retention, export, import and rights. Reporting consumers obtain bounded qualified summaries. Headless local intake, durable confirmation and scoped retrieval are essential; remote intake, queue transport, external delivery and GUI are optional. Logging is not business outcome authority, Audit custody, a trace store, alert engine or general reporting service.

The framework-independent TypeScript service owns the complete diagnostic lifecycle; optional Nuxt presentation is independently consumable. The host selects and binds public providers and resources, not Logging-specific stores, adapters, screens or policies. Apply [Architecture](../../standards/architecture-standard.md), [Engineering](../../standards/engineering-standard.md), [Security](../../standards/security-standard.md), [Privacy](../../standards/privacy-standard.md), [Composition](../../standards/composition-standard.md), [Capability](../../standards/capability-standard.md), [TypeScript Package](../../standards/typescript-package-standard.md) and, when enabled, [Nuxt Layer](../../standards/nuxt-layer-standard.md) and [Presentation](../../standards/presentation-standard.md). The [descriptor](artefact.json) identifies the applicable accepted decisions.

### Applicability and unresolved matters

**Not Applicable — independent business-state ownership, business workflow, commercial entitlement or charging:** Logging owns technical diagnostics; sources and approved policy/approval authorities retain those responsibilities. Applicable policy restrictions and protected approvals still apply.

**Not Applicable — general search index, report engine, independent identity or permission service:** Logging owns scoped queries, summaries and diagnostic health; other artefacts own wider discovery, reporting and IAM.

**Not Applicable — mandatory Nuxt, remote HTTP, broker or external destination:** the minimum headless deployment uses direct typed calls and real persistence. Optional supported modes remain fully specified, not waived.

No unresolved Logging ownership or IAM dependency-direction decision remains. Apply [IAM Integration's directed authority model](../../compositions/iam-integration/compositions-record.md#directed-authority-model). The previously reciprocal Identity/Authentication declaration is corrected at source: Identity consumes pre-established caller and decision evidence at its guarded operation boundary; Authentication and Authorisation use independent Identity source interfaces; Clock diagnostics uses externally established authority. Logging retains its required IAM providers and all current authority controls. Audit defines the required ownership scopes; its current tenant-only implementation contract must be enhanced before affected non-tenant mandatory-evidence operations are enabled. These are implementation/provider acceptance prerequisites, not deferred Logging conceptual design decisions.

<a id="2-diagnostic-lifecycle-log-02-log-05-log-06"></a>

## 2. Functional design and lifecycle (LOG-02, LOG-05, LOG-06)

<a id="design-functional-design"></a>

### Functional design and lifecycle

Keep diagnostic submission, storage and delivery outcomes and times distinct.

| Stage | Required behaviour |
|---|---|
| Diagnostic submission | Offer a bounded non-blocking submission path for routine diagnostics. Validate the source-prepared diagnostic and policy references, consume trusted identity assertions from Authentication and enforce access decisions from Authorisation before accepting diagnostics. Defer expensive checks off the business request path; pending submissions are not accepted records. |
| Persistence | Persist permitted records asynchronously in bounded batches with their applied policy, revision and provenance. Commit before confirming durable storage. Report failure or uncertainty; never substitute memory for durable storage. |
| Delivery | Route only to currently permitted destinations. Isolate bounded asynchronous delivery to the local and optional external destinations; one slow or failed destination must not stall persistence or other destinations. Record attempts, acknowledgements, refusals and uncertain writes. |
| Recovery | Automatically reconcile interrupted and abandoned work during initialisation and normal operation. Retry only when safe, using durable request identity and qualified provider evidence. Recover without duplicating committed effects. |
| Retention | Identify eligible records using applicable retention policy. Obtain current preservation authority before disposal. Execute permitted expiry, restriction or erasure and record the outcome. |
| Archive import | Validate an authorised archive against current scope, integrity, disclosure, retention and preservation requirements. Preserve original provenance and record the import separately. |

#### Producer declarations and admission

Each source contributes immutable, versioned diagnostic definitions through selected public declarations. Logging validates at composition and approved activation. Each definition is identified by source, code and positive integer version; specifies technical meaning, category, severities, operations, approved attributes (name, unit, type, finite range or exact allowed token values, required flag), references/correlation, classification, purpose, policy references and optional safe source message key. Static source explanations are bounded approved text, never record-supplied text. The host declares producer identities, scopes and required definitions; missing, conflicting, retired or incompatible definitions block new intake and qualify coverage. Historical records retain definition version. Compatible definitions require no Logging code change.

Admission precedence is trusted scope and identity; mandatory security, privacy, legal and preservation constraints; valid definition; approved effective policy; source filtering and quota; destination eligibility. No filter, sampling or override weakens Audit or mandatory controls. Explicit policy may suppress eligible low-severity diagnostics; return a filtered receipt and count separately from loss. No sampling by default. Reject arbitrary text, raw errors, headers, trace baggage, personal details and unregistered attributes. Prioritise fatal events within fair allocations, never bypass controls.

A producer uses submit for one item or submitBatch for up to the configured batch limit. Each item has its own immutable event ID and independent receipt in input order. Malformed outer envelopes fail as a whole; valid envelopes return item dispositions, not an atomic commitment. Retry only eligible original identities. Durable submission waits for qualified commitment, never delivery; receipt retrieval grants no general read. Producers own source truth and minimisation; Logging owns admission, processing and qualified coverage.

<a id="design-functional-design-receipt-persistence-and-lifecycle"></a>

#### Receipt, persistence and lifecycle

Cursors bind to the authorised scope and filters. IDs and request IDs are scoped and opaque. Repeat the same event or command ID with the same content to obtain its known outcome; reject conflicting reuse. Pending means bounded hand-off, not diagnostic acceptance or durable storage; accepted means the diagnostic has passed validation and satisfies applicable requirements, with durability confirmed only by commit. Volatile pending work may be lost on interruption; expose this limitation and account for detectable losses and unknown coverage. Uncertain writes remain uncertain until qualified reconciliation. Provide a bounded submission mode and an explicit durable-confirmation mode for callers requiring it; routine business paths use the former and do not wait for remote acknowledgement.

A diagnostic remains pending until validation and applicable authority checks complete. Only confirmed commitment exposes a stored record. Return known refusal or non-commit; reconcile uncertainty using the original identity, never a newly generated event ID. The [data model](#design-data-model) and [operational requirements](#design-operational-requirements) define the evidence and bounds.

Deliver only committed, active records to currently permitted destinations. Persistence is not delivery: even the approved local destination has its own acknowledgement. Refusal is terminal for an attempt; exhaustion ends its retry budget. Reconcile uncertain effects before retrying, and renew a budget only under approved policy. Restriction blocks affected disclosure and delivery; expiry or erasure removes protected payload and associations. Never restore prohibited content from a retry, cache, archive or backup. Retain only lawful evidence and deduplication markers. A provider-rights action applies or reconciles restriction or erasure at a destination; recovery resolves interrupted rights work, not restoration of erased data. Report local and provider effects separately; an unsupported provider right is not confirmed compliance.

#### State transitions and operator intervention

| Object | Permitted transitions and conditions |
|---|---|
| Submission | Pending → filtered, rejected, throttled, unavailable, accepted/unconfirmed or uncertain; accepted/unconfirmed → accepted/committed, unavailable or uncertain. Acceptance means validated admission, not persistence; only confirmed commitment exposes a stored record. Reconcile uncertainty with original identity. Missing receipt does not establish loss/non-commit. |
| Record | Active → restricted, expired or erased; restricted → active only on explicit authorised release of all applicable restrictions with valid retention/disclosure; restricted → expired or erased only with preservation authority. Expired/erased are terminal for payload. Holds are authority overlays, not another record state. |
| Delivery | Eligible → pending attempt → delivered, refused, unavailable, exhausted or uncertain. Delivered means configured qualified acknowledgement, not independent persistence. Retry known eligible non-delivery under policy and stable identity. Reconcile uncertainty to delivered or known non-delivery, or retain uncertainty. Removed/revoked destinations stop new attempts. |
| Operation | Pending → running → completed, refused, blocked, unavailable, failed, cancelled, partially completed or uncertain. Report established effects and counts. Terminal results are immutable; reconcile uncertainty using original identity or initiate an authorised new command for a new effect. |
| Archive | Pending → staging/validating → ready (export), completed/partially completed (import), refused, failed, cancelled, withdrawn, expired or uncertain. Verify global integrity and scope before import commitment; qualified per-record conflicts may produce partial results. Never release withdrawn/expired content. |

Operators may release restrictions, check approved destinations, run bounded recovery or approved protection migration, withdraw exports and cancel cancellable work. Withdrawal is a new protected command against the export revision: stop new release atomically, fence active transfers at the next bounded boundary, withdraw content and dispose staging when lawful; preserve evidence and distinguish already delivered bytes. Protection migration requires approved profile, key authority and scope; retain authorised historical readability, no partial unauthenticated output or arbitrary key operation. Cancel only future/uncommitted work at safe checkpoints; stop further disclosure and attempts, never reverse committed effects or claim cancellation of uncertain external effects. Retention and mandatory evidence obligations continue. Resolve cancellation/completion races against committed state. Recovery reconciles interrupted intake, outbox, lifecycle and delivery using original identities and current authority; return counts and continuation. Destination checks verify approved connection reachability, authentication and supported acknowledgements without arbitrary URLs, test payloads or fabricated delivery.

<a id="design-functional-design-distributed-diagnostic-submission"></a>

#### Distributed diagnostic submission

Logging may consume [Message Queue](../message-queue/services-record.md) through its public contract for asynchronous diagnostic submission in distributed deployments. The Message Queue contract accepts committed source-owned outbox messages. Where this mode is selected, Logging supplies a bounded producer-side diagnostic outbox through its own public integration. After synchronous local hand-off, Logging commits the source-owned diagnostic envelope and recoverable hand-off checkpoint asynchronously to its own scoped durable store; Message Queue consumes committed items through public claim/acknowledgement ports. Logging retains the item until qualified durable transport custody is established, subject to current policy and lawful disposal. Preserve verified producer context, scope, envelope version and original event identity. Protect outbox contents under the same applicable disclosure, retention and cryptographic constraints. Pending volatile hand-off may be lost before outbox commit; an outbox commit or transport custody receipt does not establish destination Logging acceptance or durable diagnostic storage. Report bounded capacity, loss and uncertain outcomes. No producer-written outbox, source business transaction, database wait or network wait is required for routine diagnostic submission. Provision the required durable resources only for the configured queue mode.

Message Queue owns transport custody, routing, acknowledgement, redelivery, retry, quarantine and transport recovery. Logging owns diagnostic validation, acceptance, persistence, deduplication, diagnostic processing recovery and receipt generation. Consume identity assertions from Authentication and enforce decisions supplied by Authorisation through their public contracts. A transport acknowledgement is not a Logging diagnostic receipt. Return the qualified durable diagnostic outcome or terminal disposition required by the Message Queue consumer contract; Message Queue manages the transport acknowledgement and subsequent disposition.

Logging owns its source-side diagnostic outbox and checkpoint, not a second queue. A provider on the active diagnostic processing path may submit its own diagnostics through an independently ready direct or HTTP path only where this cannot depend on the failing provider or re-enter its processing chain. Otherwise report degradation through the independent health path. Cryptographic returns safe outcomes without Logging. Producers remain independent of transport selection; receipt retrieval, durable confirmation, queries and administration require an authorised request/response interface.

<a id="design-functional-design-committed-lifecycle-facts-and-custody"></a>

#### Committed lifecycle facts and custody

Publish only committed Logging-owned lifecycle facts. The [data model](#design-data-model-lifecycle-event) defines the event envelope and the [public interfaces](#design-public-interfaces-lifecycle-events-and-public-relay) define relay operations. Claim, custody, consumer receipt and downstream effect are distinct. Publish only after transaction commitment with a source-owned outbox where reliable delivery is required; no broker dependency for direct use. Retain stable identity and immutable envelope on replay.

Bind claims and checkpoints to authorised scope and consumer identity. Validate current access and disclosure before claim and acknowledgement; preserve recoverability of unconfirmed items. Repeated acknowledgements are idempotent, conflicting or stale tokens are refused, and unknown custody remains unknown pending reconciliation. Message Queue owns transport custody, attempts and redelivery; Logging owns only its committed facts and source-side checkpoints. Neither relay nor transport accesses private stores.

<a id="design-functional-design-scheduled-execution"></a>

#### Scheduled execution

Logging exposes named handlers through ADR-0012's scheduled-work port (`tasks`). The recurrence, overlap, missed-run, cancellation and deadline rules are in §5. Scheduler or a conforming execution provider dispatches approved external registrations; Logging owns eligibility, effects, idempotency and outcomes, not general scheduling.

Handler results use Operation semantics and source-owned evidence. Derive stable work identity from registration, scope, occurrence and affected work. Revalidate authority, delegation, preservation, approval and policy at effect boundaries. Return pending, partial or uncertain where required; no scheduler reads private stores.

<a id="design-functional-design-export-and-archive-import"></a>

#### Export and archive import

Provide native UTF-8 CSV and JSON exports and a versioned portable diagnostic archive without Reporting. Require separate export authority, approved purpose, field-level disclosure, preservation and risk-appropriate durable Audit accountability before release. Export a bounded consistent authorised snapshot with cutoff, scope, filters, selected columns, count, omissions and expiry. CSV uses [RFC 4180](https://www.rfc-editor.org/rfc/rfc4180) quoting, stable header and formula-injection protection; JSON uses [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259) with versioned metadata and records. CSV metadata accompanies the stream in the export result. Recheck authority before each bounded release; stop disclosure on revocation. Delivered bytes cannot be recalled; partial transfer is not completed release.

Import only Logging archive version 1, not analytical CSV/JSON. Use a single versioned UTF-8 JSON envelope with manifest, protected record payload and Cryptographic's versioned signature/encryption envelope; no embedded files, executable content or external references. Authenticate the exact protected payload and manifest before commitment, verify signer, origin and destination scope, and enforce encoded/decoded size, count, depth and processing limits. Require authorised foreign installation, tenant, group, source and resource mapping; never silently remap. Reject unsupported encodings, duplicate keys, integrity failures and incompatible global scope before any commitment. Apply current retention, disclosure, restriction, erasure and preservation to independently eligible records; refuse or hold unknown eligibility. Never reset retention or reactivate disposed content.

Preserve original identities and provenance, record the importing principal and operation separately, distinguish imported records in queries, and deduplicate by original installation, record identity and source event identity. Refuse conflicting duplicates. Imports are not live diagnostic submission and must not trigger ordinary destination delivery. Record qualified outcomes, including partial or refused imports, and independently accountable import evidence. Delete temporary archive material under approved retention and protection rules.

Imported diagnostics may support authorised reporting and Audit assessment but do not become independent Audit evidence or prove source outcomes. Infrastructure owns operational backup and restoration; Logging must establish current restriction, erasure and preservation status before restored or imported records become accessible. If lawful replay or disclosure cannot be established, hold or refuse the affected data, including when historic deduplication or disposal evidence has expired.

<a id="design-functional-design-queries-and-derived-information"></a>

#### Queries and derived information

Logging owns bounded record, delivery, operation, policy, source and health projections and permitted aggregates. Derive results only from authorised records and current policy; filter before paging or aggregation. Return observation time, coverage, omissions and applicable freshness. Search and Reporting consume permitted public projections or committed events and own their own derived indexes and reports. No private-store access, global reporting engine or unrestricted index is supplied. Invalidate restricted or erased content and affected cached/derived results when authority, scope, data or policy changes; unavailable source information must not be reported as zero. See [public interfaces](#design-public-interfaces), [security](#design-security) and [operational requirements](#design-operational-requirements).

#### Investigation, coverage and reporting

Structured queries select one authorised ownership partition as defined in §4, half-open UTC range [from, to), occurrence or receipt time (default occurrence), exact optional source, code, severity, category, operation, correlation, trace/span, typed resource, lifecycle, destination and live/imported filters. Repeated values within a filter are ORed; distinct filters ANDed. Default time descending then scoped record ID descending; time ascending and severity (fatal, error, warn, info, debug) then time descending also supported. Destination filtering needs delivery authority; trace/span and associations need field authority; span requires trace. Cursor binds installation, ownership partition, verified actor/session or producer context, purpose, authority/policy revision, filters, sort and cutoff; expire/refuse changed binding. Filter before reading, paging and aggregating. Correlation never searches an unauthorised partition. Refuse unavailable authority or return only explicitly authorised partial coverage; never disclose inaccessible existence.

Summaries use the same rules: total retained records, severity counts and optional grouping by source, category, code, lifecycle, origin or destination outcome (delivery grant required). Return at most 100 groups; qualify other/omitted counts. Optional UTC buckets of 1 minute, 1 hour or 1 day, at most 366, count records in half-open intervals. Rates divide qualified counts by actual elapsed seconds; unknown or zero-duration intervals yield unknown. Distinct record counts are not inflated by attempts. Include cutoff, units, time basis, coverage and observed source count. Reporting consumes source-owned projections and native exports; it owns reusable reports, schedules and wider analysis. General discovery is off.

Health distinguishes readiness per feature, admitted, committed, filtered, refused, throttled, detectable loss and unknown coverage; report queue utilisation, oldest pending age, commit latency, destination backlog/outcomes, last recovery, effective revision, time quality and interval. Counters are scoped within named observation epochs; resets and missing integrations qualify coverage. Never infer source activity or exact loss from gaps. Keep bounded minute/hour operational summaries under approved retention. Observability consumes approved redacted counts, durations and health, not diagnostic payload; it owns metric/trace histories, alerts and notification. No Logging alert or tracing engine.

Internal caching of safe derived summaries and authorised metadata is optional, off by default; maximum 30 seconds under provider freshness. Bind installation, ownership partition, actor/session or producer context, purpose, source, permitted fields, policy/authority revision and query. Invalidate on relevant commits, scope/session change, revocation and policy/definition changes. Never cache secrets, raw diagnostics, uncertain receipts, destructive authority or holds. Bypass if validity cannot be established; query the owner store within normal limits. No required Caching service or durable cache.

<a id="design-data-model"></a>

### Data model

The logical namespace and owner PostgreSQL schema are both `logging`. Models use PascalCase, fields lower camelCase, envelope/record schema version initially 1. Physical tables, indexes and migrations remain implementation choices. Opaque source IDs/codes are 1–96 ASCII letters/digits, underscore, dot, colon or hyphen, starting alphanumeric; external IDs use owner contracts within this envelope. Allocate record, operation, archive, event and work IDs through UUID Generator's UUIDv4 mode (RFC 9562), avoiding time leakage and requiring no wall clock. Validate Logging-issued IDs through its public validator; enforce uniqueness atomically, at most three collision attempts, never reuse an allocated identity or silently substitute a weaker generator. Source event/request identities remain opaque owner-issued values; retry uses original identity. Order by explicit time/revision, not UUID.

Fields are required unless marked optional, conditional or a bounded list; enums are case-sensitive; counts and versions are safe integers; durations have explicit units; numeric values are finite. UTC instants use Clock's canonical representation, preserve precision and reject ambiguous/leap-second values. Payload bytes are UTF-8; accept plain structured data only, reject unknown properties, duplicate keys, executable/accessor values, cyclic/deep objects and non-finite numbers. Linkable IDs, references, policy, time, integrity and content are protected under §4; no public disclosure by default. Limits are in §5. Source/authority facts are externally owned; Logging owns verified references, captured provenance and its own records/projections.

<a id="design-data-model-diagnostic-input-diagnosticinput"></a>

#### Diagnostic input (DiagnosticInput)

Logging validates this source-owned, transient input against the trusted producer and current policy before accepting it. Required unless marked optional; lists and maps are bounded.

| Field | Type | Required / cardinality | Meaning, authority and constraints |
|---|---|---|---|
| version | integer | Required | Envelope version, initially 1 |
| eventId | opaque ID | Required | Source-generated event identity for safe resubmission |
| code | code | Required | Stable source-owned diagnostic code |
| definitionVersion | positive integer | Optional, default 1 | Immutable source diagnostic definition version; resolve against approved catalogue |
| severity | enum | Required | debug, info, warn, error, fatal |
| occurrenceTime | UTC timestamp | Required | Time of the source event |
| occurrenceTimeEvidence | TimeEvidence | Optional | Source-supplied quality and provenance; not an assertion of Logging-observed time |
| context | object | Required | Required operation code; optional process and execution IDs, actor kind and approved opaque actor reference where policy requires; verify against trusted context |
| references | ResourceReference[] | Optional; 0 or more | Associated resources |
| correlationId | opaque ID | Optional | Links related diagnostics across sources |
| causationId | opaque ID | Optional | Approved opaque cause reference; not an error object |
| traceId | 32 lowercase hexadecimal characters | Optional | Non-zero W3C trace identifier, policy-approved |
| spanId | 16 lowercase hexadecimal characters | Optional with traceId | Non-zero W3C span identifier; no raw trace headers or baggage |
| category | code | Required | Approved technical category |
| classification | code | Required | Approved data classification |
| purpose | code | Required | Approved processing purpose |
| retention | PolicyReference + UTC expiry | Required | Retention policy and requested expiry |
| disclosure | PolicyReference + destination ID[] | Required | Disclosure policy and permitted destinations |
| preservation | PolicyReference | Required | Applicable preservation policy |
| attributes | map of number, boolean or enumerated token | Optional; bounded entries | Approved declared fields, bounded numeric range or exact enumerated token values; never arbitrary strings, nested values or encoded private data |

A ResourceReference contains ownerArtefact, resourceType, resourceId and relation (subject, related or cause). These are opaque owner-issued references, not embedded business data or grants. Validate scope, applicable revision and disclosure against verified source declarations and authoritative policy decisions. By default a reference must belong to the record's ownership partition; an approved cross-group association may be retained only as an explicitly permitted opaque link, with independent authority to resolve or follow it. Cross-tenant references are excluded unless a separately authorised exchange explicitly permits the minimised association. No correlation or reference confers access to the target, its existence or another partition. Do not require a reciprocal call to the originating artefact; reject unverified or disallowed references.

A PolicyReference contains a policy ID and revision. All codes, IDs, lists, maps, dates and numeric values have documented finite limits and validation rules. Reject unknown fields, non-finite numbers, invalid timestamps and unapproved attribute keys.

The producer prepares minimised data and selects approved policies before diagnostic submission. Logging verifies these against trusted producer context and applicable policy. Missing, conflicting or unverified required policy prevents diagnostic acceptance. Metadata cannot widen approved permissions, destinations or retention.

<a id="design-data-model-timestamp-quality-and-provenance"></a>

#### Timestamp quality and provenance

A `TimeEvidence` value contains a quality (`verified`, `degraded` or `unknown`), provenance kind (contributing source, trusted host time source or external provider), opaque source reference when known, and optional permitted qualification evidence reference. A `TimeObservation` contains a canonical UTC instant when available and its TimeEvidence; if no instant is available, quality is unknown and the absence is explicit. Quality describes the particular reading, not the record as a whole. A verified source timestamp requires evidence of source trust, not merely successful Clock validation. Do not store credentials, private provider responses or sensitive infrastructure identifiers in provenance.

Associate each Logging-owned observation with its own time evidence at the point it is obtained: receipt, acceptance, commit, delivery attempt, acknowledgement, lifecycle transition, operation start and completion, import, export and query/health observation. Preserve original source and imported timestamp evidence separately from new observations. Provider-reported event time is distinct from the time Logging observes the provider response. Unknown evidence does not invalidate a syntactically valid occurrence timestamp, but cannot support effects requiring verified time. A required lifecycle instant must be established before confirming a transition that depends on it. Use a missing observation only for qualified pending, unavailable or incomplete results, not as a fabricated committed timestamp. Expose permitted quality and provenance in queries and archives, including explicit omissions. Maintain existing published timestamp representations through compatible extensions where applicable.

<a id="design-data-model-stored-diagnostic-record-loggingrecord"></a>

#### Stored diagnostic record (LoggingRecord)

Logging creates the record from the validated input and trusted context. Original diagnostic content and provenance are immutable after acceptance except for authorised data-protection transformations and disposal. Protect against unauthorised alteration with authenticated integrity protection and verify integrity before use; restrict suspect records and report discrepancies. Record lifecycle transitions separately, retaining only lawful evidence of transformations and disposal.

| Field | Type | Required / cardinality | Meaning, authority and constraints |
|---|---|---|---|
| id | opaque ID | Required | Logging-generated record identity |
| recordVersion | integer | Required | Logging record schema version, initially 1 |
| revision | positive integer | Required, initial 1 | Monotonic mutable lifecycle revision; increment on committed record-state change, enforce expected revision on commands |
| diagnostic | DiagnosticInput | Required while retained; absent after authorised removal | Validated source event, context, associations and submitted policies; never reconstruct disposed payload |
| origin | object | Required | Verified artefact ID, producer principal ID and kind (human, service, delegated, automated, anonymous or unknown only where approved), optional initiating actor/delegation reference and assurance provenance; producer authority always verified |
| scope | DiagnosticScope | Required | Immutable verified installation, authority domain and ownership partition defined in §4; no inference from payload or actor membership |
| receiptTime | TimeObservation | Required | Logging receipt time and its individual quality/provenance |
| acceptanceTime | TimeObservation | Required | Logging diagnostic acceptance time and its individual quality/provenance |
| appliedPolicy | object | Required | Verified policy IDs/revisions, effective purpose, classification, destinations and expiry at submission; definition ID/revision; current restriction/preservation decisions recorded separately |
| persistence | object | Required | Stored state and commit TimeObservation |
| delivery | DeliveryAttempt[] | 0 or more | Destination-specific attempts and outcomes |
| lifecycle | object | Required | active, restricted, expired or erased; effective state TimeObservation, current applicable policy references and preservation outcome |
| lifecycleEvents | opaque ID[] and bounded permitted event projections | 0 or more | References to committed Logging lifecycle facts and safe chronological state-change summaries with TimeObservation, outcome and coverage |
| importProvenance | object | Optional | Archive ID, original installation and record ID, import operation ID, importing principal, import TimeObservation and integrity verification result |

DeliveryAttempt contains destinationId, stable delivery ID, attempt ID and number, work revision, attempt TimeObservation, outcome (pending, delivered, refused, unavailable, exhausted or uncertain), acknowledgement level and optional acknowledgement TimeObservation and safe provider evidence reference. Preserve any separately supplied provider-reported instant and its provenance without treating it as Logging-observed time. Retain bounded history and explicit coverage. Record visibility and policy apply to these projections too.

A durable record has a committed persistence state; an unconfirmed write is not returned as a stored record. Expiry and erasure remove the diagnostic payload and associations as required. Retain only independently permitted lifecycle evidence and minimal deduplication markers. No credential, authentication token or private provider response enters a record.

<a id="design-data-model-common-api-values"></a>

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

<a id="design-data-model-additional-public-projections"></a>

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

<a id="design-data-model-lifecycle-event"></a>

#### Lifecycle event

Publish committed Logging-owned changes only, using a transactional outbox when reliable delivery is required. A lifecycle event contains schema version, stable event ID, source namespace `logging`, event type, trusted scope, permitted resource or operation reference and revision, transition TimeObservation, qualified outcome, applicable policy reference, optional opaque correlation/causation and a minimal approved payload or reference. The event states the committed Logging fact, not the original business outcome, Audit acceptance or transport success.

The initial event namespace is `logging`, envelope schema 1. Each named type uses the common envelope above and the minimal permitted facts below. Publish only on committed transitions, not every read, poll or unchanged retry. Consumers independently authorise retrieval. No diagnostic payload, credentials or Audit evidence.

| Type | Trigger and additional permitted facts |
|---|---|
| logging.policy.activated / logging.policy.rejected / logging.policy.blocked | Effective revision activated or qualified change disposition recorded; policy reference and safe reason. |
| logging.record.restricted / logging.record.restriction-released / logging.record.expired / logging.record.erased | Committed lifecycle transition; previous/new state and disposition reference. |
| logging.integrity.incident | Recorded integrity discrepancy/restriction; safe classification and affected reference. |
| logging.protection.changed | Committed rotation/migration disposition; profile revision and status. |
| logging.export.changed / logging.import.changed | Committed archive state change; operation/archive ID, status, counts and coverage. |
| logging.destination.health-changed | Committed qualified destination health change; destination, previous/new health and observation. |
| logging.delivery.changed | Committed terminal/reconciled delivery transition; record/destination, outcome and attempt reference. |
| logging.operation.changed | Committed cancellation, recovery or other terminal/uncertain disposition not covered above; action and status. |

Publish the most specific event for a transition, not duplicate generic facts. No source business outcome is inferred.

<a id="design-data-model-scheduled-invocation"></a>

#### Scheduled invocation

A handler receives its registered name, registration identity/revision, trusted execution identity and scope, stable occurrence ID, distinct attempt ID, planned and actual execution TimeObservations, deadline, applicable source revision and optional opaque correlation. Use the provider's compatible public invocation shape; exact types and mapping belong in root CONTRACT.md. A trigger or worker acknowledgement is not permission or evidence of Logging completion.

<a id="design-data-model-portable-archive"></a>

#### Portable archive

An archive is versioned UTF-8 JSON with format `logging.archive`, version 1, exact manifest bytes, protected payload and Cryptographic's versioned signature/encryption envelope. Manifest contains archive ID, origin installation, authorised scope, filters, cutoff, record/byte counts, classification, coverage/omissions, export TimeObservation, profile and signer/key reference. Authenticate exact manifest bytes and payload digest under the approved Cryptographic profile; no reserialisation ambiguity or custom crypto. Payload includes original identities, definitions and policy provenance, diagnostics and permitted history. Isolate unverified staged plaintext until complete authentication. Reject incomplete/extra data. Import provenance is separate; incomplete archive cannot claim reconstruction.

<a id="design-data-model-owned-work-and-custody-state"></a>

#### Owned work and custody state

These are logical data requirements, not mandated physical tables. Store only the information necessary to establish each qualified result, and protect it under [security](#design-security).

| Model | Identity and required information | Lifetime and integrity |
|---|---|---|
| Receipt / deduplication evidence | Scoped installation, domain, source and event identity; canonical content identity or safe conflict-detection evidence; receipt/durability state, available record reference, time observations, approved retry disposition | Policy-bounded; identical repeats retrieve known outcomes; conflicting reuse refused. No retained payload beyond lawful need. |
| Delivery work | Scoped record and destination, stable work identity, revision/claim validity, bounded attempt number and deadline, delivery state, approved next eligible action and qualified provider evidence | Persist enough to fence stale workers, recover interrupted work and reconcile uncertainty. Recheck current disclosure before any effect. |
| Lifecycle operation | Scoped operation/request identity, action and target reference, effective expected revision and required approval/policy references, status, time evidence, qualified result/continuation | Idempotent per scoped request; retain permitted operation evidence and conflict detection, not disposed payload. |
| Committed outbox item | Stable scoped event ID, envelope version, source-owned payload or approved reference, commit evidence, applicable policy, qualified custody/checkpoint state | Commit before external claim. Protect against conflicting reuse; retain until proven custody or lawful disposition. Pending local hand-off is a separate volatile state. |
| Relay claim / checkpoint | Registered relay identity and scope, bounded event set, claim request identity, token, validity, checkpoint, qualified custody result | Claims expire without asserting custody; acknowledge idempotently; recover unconfirmed events and reject stale/conflicting claims. |
| Scheduled work | Registered handler/revision, execution identity and scope, occurrence and affected-work identity, attempt ID, deadline, qualified result and permitted evidence | Repeated attempts do not duplicate effects; retain enough for reconciliation and current-authority checks within approved retention. |
| Temporary export/import material | Scoped operation and export/import ID, revision, format/byte and entry limits, purpose, cutoff, manifest, validation/protection/coverage state, expiry, original provenance | Stage safely; release only after fresh access and evidence; withdraw and remove expired/prohibited content. |
| Definition revision | Scoped producer/source, code/version, immutable definition, approved activation revision and effective dates | Activation/retirement changes eligibility, not historic meaning; retain authorised definitions while referenced. |
| Destination binding | Scoped destination ID, type, approved connection/policy references, capabilities, enabled flag, revision and latest health observation | No credentials; changes stop obsolete delivery; retain lawful history. |
| Coverage observation | Scope, source/destination if permitted, observation epoch and interval, counter kind/value or unknown, quality, omissions and observed time | Bounded derived operational summary, not authoritative receipt or business state. |

<a id="design-data-model-logical-relationships-and-storage"></a>

#### Logical relationships and storage

Logging owns records, delivery attempts, receipts and deduplication evidence, lifecycle and operation history, outbox entries, relay claims/checkpoints, scheduled work identity and temporary archive material. Policy snapshots retain references and provenance, not another owner's policy authority. Source diagnostics and provider evidence remain attributable to their origin; resource identifiers refer to authoritative owners. Scope and source are part of each protected identity.

| Relationship | Target model / owner | Cardinality | Integrity and lifecycle rule |
|---|---|---|---|
| Diagnostic receipt to event | DiagnosticInput / verified originating producer | One scoped event to zero or one accepted record | Deduplicate by installation, scope, source and event identity; reject conflicting reuse; preserve unknown outcome after receipt expiry. |
| Stored diagnostic to delivery attempts | DeliveryAttempt / Logging | Zero or more per record and destination | Bound history; exclusive work claims; retain only lawful evidence after disposal. |
| Record to resource and policy references | Source artefact; approved policy authority | Zero or more associations; applicable policy references required | Opaque scoped references; validate before acceptance/disclosure; no shared foreign keys or private joins. |
| Record to lifecycle events and operations | Logging | Zero or more | Commit lifecycle effects and required outbox facts atomically; preserve ordered, revision-bound history; remove payload on lawful disposal. |
| Operation to request | Logging | One scoped request identity per action and immutable input | Repeated identical requests return known outcome; conflicting reuse refused; fence stale workers. |
| Archive to original records | Logging / originating installation | Zero or more permitted records; optional import provenance per record | Original identity and retention remain authoritative; no resurrection or live delivery on import. |
| Outbox to relay custody | Logging; Message Queue owns transport custody | One event to applicable scoped claim/checkpoint history | Recover unconfirmed items, reject stale claims; release only on qualified custody under policy. |
| Task occurrence to attempt | Scheduler or conforming execution provider; Logging owns work effect | One scoped occurrence, zero or more attempts | Stable work identity; repeated attempts do not duplicate effects. |

Use owner-controlled PostgreSQL-compatible persistence. Commit diagnostic records, lifecycle changes and associated committed event facts within their appropriate atomic boundaries. Never confirm an unknown commit. Logging owns its schema and reconciliation; other owners' data remains behind public interfaces. Apply [operational requirements](#design-operational-requirements) and [security](#design-security) to concurrency, migrations, recovery, retention and protection. Derived projections and transient work do not acquire source authority. No published database read interface is required: bounded, scoped service queries and authorised projections satisfy the intended consumers without exposing private storage.

<a id="design-operational-requirements"></a>

### Operational requirements

<a id="design-operational-requirements-capacity-and-workload-isolation"></a>

#### Capacity and workload isolation

Apply finite limits to payloads, batch size/age, hand-off, concurrent work, storage, connections, retries, deadlines and shutdown. Partition admission, queues, retry, storage reservations, provider work and query/export budgets by installation and authorised ownership scope, with hierarchical tenant/group/source/producer quotas and fair allocation. Scope-specific limits cannot enlarge installation ceilings; a noisy source, account or tenant cannot monopolise capacity reserved for others, including recovery. Independent concurrent sessions and workers bind immutable request/work scope, actor/producer and purpose; never use mutable global current-tenant state. Identical authorised scoped retries reconcile; conflicting reuse cannot expose or change another request, and equal identities in distinct partitions are independent. Apply expected revision and atomic fencing to concurrent state changes; return conflict or qualified uncertainty, never last-writer privilege escalation. No lock or deduplication key shared across independent partitions except bounded installation-level resource coordination. On saturation refuse/throttle within bounds without silent loss. Report scoped loss and health independently; do not recursively submit through a failed diagnostic chain.

Bound persistence batches, query cost, page sizes and execution time. Reserve ingestion capacity independently of queries, summaries, archive work, retention and delivery; large exports and imports must not starve interactive access or ingestion.

Support horizontal scaling with scoped uniqueness, idempotency, exclusive work claims and atomic revision-checked state transitions. Fence stale workers; prevent competing delivery attempts for the same record and destination, and conflicting restriction, preservation, retention and erasure operations. Revalidate current preservation authority at disposal; coordinate concurrent changes or block disposal where a safe decision cannot be established. Reconcile uncertain external effects before retry. Preserve committed records and lifecycle state across restart; handle reordered events without promising exactly-once distributed delivery.

#### Concrete operating envelope

Accept only while admission, memory, storage, worker, deadline and policy budgets permit. At saturation return explicit refusal/throttling within the local hand-off deadline; never block the producer, create unbounded work or prioritise outside fair allocations. No remote, disk, policy resolution or worker wait in synchronous hand-off. Process work in bounded batches; stop admission during incompatible migration/shutdown. Report detectable loss and unknown coverage independently of the failed store. Preserve committed work across restart; volatile pending hand-off has no guaranteed RPO.

For reference acceptance use at least 2 vCPU and 4 GiB RAM for Logging and a separately provisioned PostgreSQL 18 provider with at least 2 vCPU, 4 GiB RAM and adequate durable space. Sustain 100 eligible events/s for 15 minutes (four equally active tenants/sources, 1 KiB average and 8 KiB maximum inputs); burst 500/s for 10 seconds with normal concurrent draining. Require p95 local hand-off ≤1 ms and p99 ≤5 ms; p95 durable confirmation ≤2 seconds; p95 bounded first-page/summary query ≤1 second over at least 1 million representative records (100-row page, authorised 24-hour range, two concurrent query users). Every observed input has a qualified receipt; every committed event appears once in authorised retrieval or lawful disposition. No silent loss. During a 30-second store outage and one stalled destination prove bounded hand-off, no indefinite waits, independent healthy sink processing and committed-work recovery. Recover a 5,000-item committed backlog within five minutes after provider recovery without starving live intake. Default shutdown deadline 10 seconds; durable confirmation 5 seconds. Scale by scoped replicas and approved measured resource budgets, not weaker guarantees.

<a id="design-operational-requirements-initialisation-readiness-recovery-and-shutdown"></a>

#### Initialisation, readiness, recovery and shutdown

Logging validates configuration and dependency readiness, constructs its services and stores, manages schema migrations and recovery, registers its public task handlers and shuts down its own services. The host binds infrastructure and execution providers without duplicating these responsibilities.

All upgrades must remain backwards compatible with earlier published consumer contracts and supported persisted records, queues and archives. Preserve operation signatures, meanings, permissions and error semantics; add compatible extensions and explicit version negotiation. Use resumable, non-destructive schema migrations compatible with mixed-version deployment and safe rollback or recovery. Validate compatibility before activation, reject unknown unsupported versions safely and retain authorised historical decoding and verification. Security or legal requirements override unsafe legacy behaviour; any unavoidable incompatibility requires a separate accepted architectural decision, never a silent breaking change.

Validate required settings, provider contracts and resources before admitting affected operations; initialise in dependency order and report actual readiness by scope and selected mode. Recover committed records, pending operations, durable outboxes, attempts and checkpoints using stable identities and qualified evidence. Do not report a successful restart until required migrations and reconciliation permit safe operation. Stop admission of new work, drain within approved bounds, preserve recoverable committed work and release owned resources; report pending loss and uncertain effects explicitly. Never silently substitute fixtures or ephemeral storage for operational persistence.

<a id="design-operational-requirements-deployment-performance-and-resilience"></a>

#### Deployment, performance and resilience

| Operational concern | Requirement / limit | Failure and recovery behaviour |
|---|---|---|
| Routine submission | Bounded synchronous hand-off; no network, storage, policy or destination wait on business path | Reject/backpressure safely, qualify pending loss; business operations continue under independent mandatory controls. |
| Durable submission | Documented finite confirmation deadline, never wait for delivery | Return actual committed, refused or uncertain result and scoped receipt; reconcile before retry. |
| Persistence and workloads | Finite storage, batches, concurrency, query cost, quotas and connection budgets; protect ingestion from other work | Qualified failure/uncertainty, no in-memory substitution; recover committed state. |
| Delivery and outbox | Bounded per-destination work, attempts, timeouts and recoverable custody | Isolate sinks, fence workers, reconcile uncertain effect, preserve distinct transport and diagnostic outcomes. |
| Performance acceptance | Establish deployment-specific sustained/burst rates, latency, business request impact, query latency, backlog recovery, resource budgets and permitted loss before acceptance | Measure saturation, degradation, loss/coverage and safe recovery against real providers; do not claim unsupported throughput. |
| Backup and restoration | Host/Infrastructure owns provider backup and restore; Logging verifies recovered owned invariants and applicable retention/protection | Block affected operations on incompatible/unsafe restored state; reconcile outbox and current authority before activation. |
| Operational observation | Independent bounded health, scoped loss/throttling/backlog/freshness/coverage; optional safe Observability signals | Emergency health does not recursively call Logging or failing dependency; explicitly report unknown coverage. |

Apply approved deployment capacity and recovery objectives, including restoration/retention constraints and RPO/RTO where applicable; report measured evidence at G3/G4. PostgreSQL-compatible minimum deployment runs in one process; scale replicas and workers only with conforming scoped durable resources and safe claim fencing. Bound synchronous execution with monotonic budgets distinct from qualified Clock time semantics in [composition](#design-composition).

## 3. Public interfaces (LOG-04, LOG-08)

<a id="design-public-interfaces"></a>

### Public interfaces

Provide one typed, framework-independent service contract for trusted server consumers, with transport-independent diagnostic semantics, scope, permissions and outcomes.

| Consumer location | Preferred interface |
|---|---|
| Co-located artefacts | Direct typed service invocation through the supplied public service; no internal HTTP round trip |
| Distributed artefacts | Optional Message Queue diagnostic submission through its public contract for committed source-owned outbox messages; authenticated HTTP for remote calls requiring request/response |
| Browser GUI and authorised external consumers | Protected HTTP API |

The composition root selects a conforming transport adapter without changes to source diagnostic logic. All transports converge on the same diagnostic submission and policy rules. The default co-located deployment requires no message broker, remote Logging service or HTTP listener for diagnostic submission.

Expose a framework-independent TypeScript `LoggingService` through composition. Logging supplies a caller-bound service or trusted per-call context binding; source artefacts receive the interface, not the implementation. Bind producer identity to verified server context, never caller-supplied diagnostic fields. Bind changing user and resource scope per invocation; a shared service instance must not capture another caller's authority.

`submit(input: DiagnosticInput): Receipt` performs bounded synchronous local hand-off, even when a remote transport is selected. Bind already established trusted producer context and reject unsafe or oversized input before retaining it; defer policy resolution, expensive validation, persistence and network work. Reject unavailable capacity safely. A pending receipt describes the actual hand-off guarantee, not acceptance. Logging owns local hand-off and shutdown; Message Queue owns transport retry and recovery.

`submitBatch(inputs: DiagnosticInput[]): BatchReceipt` is synchronous bounded hand-off using the same validation and capacity budget as submit. `submitDurable(input: DiagnosticInput): Promise<Receipt>` waits up to the configured confirmation deadline, never for destination delivery. Other application operations return promises of their declared outputs (export content may stream). Return typed safe refusals/errors with the qualified source outcome; no provider exception escapes routine producers. A command returns a qualified Operation once its identity is known, including pending work; subsequent status is obtained by getOperation. Queries have no mutation other than required independent evidence and bounded observation.

The combined table defines every application operation, relative HTTP path under `/api/logging`, permission and input/result contract. The [data model](#design-data-model), [security](#design-security), [error catalogue](#design-error-catalogue) and [HTTP API](#design-http-api) define shared constraints. Root CONTRACT.md publishes exact compatible exports and provider signatures. `getAccess` is presentation-only; all other application operations are headless.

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

Only the verified originating producer may retrieve a receipt within its authorised scope; no general read. Bind receipt to installation, scope, source, producer and event ID. Expired/lost receipt means qualified unknown, not proof of rejection. Use the replay and eligibility rules in §2. Reject unsafe replays rather than generating a new event identity.

Ready exports have a scoped, time-limited export ID. Retrieval requires fresh export, disclosure and preservation decisions and the release checks in [Export and archive import](#design-functional-design-export-and-archive-import). Expired or withdrawn content is unavailable.

Queries use stable pagination and return only authorised fields, counts and references. For cross-source queries, obtain applicable scoped decisions from Authorisation before accessing records or computing aggregates. Source discovery requires the grant for its declared purpose (for example logging:read, logging.health:read or logging.delivery:read), with Authorisation deciding source visibility for that purpose. Filter before pagination; do not expose a source, count, diagnostic or broader permission merely because discovery is permitted. Record queries use documented deterministic ordering with stable tie-breakers; supported sort options must be bounded and bind to the cursor. Lifecycle history is a bounded authorised record projection. Operation history and status require both the operation-read grant and authority over the underlying operation or its permitted result; filter before pagination and disclosure. Commands return completed, pending, refused, blocked, unavailable or uncertain outcomes as appropriate. Provider completion requires evidence. Return the stable versioned codes and retry dispositions in the [error catalogue](#design-error-catalogue), preserving their meaning across supported adapters and versions. Missing and inaccessible resources must not reveal confidential existence.

<a id="design-public-interfaces-lifecycle-events-and-public-relay"></a>

#### Lifecycle events and public relay

Claim, acknowledge and reconcile through the compatible Message Queue public port where composed. A consumer validates version, scope, producer identity and disclosure before accepting; identical duplicate IDs reconcile, conflicts refuse. There is no global ordering guarantee: order by record/operation revision, ignore stale effects, reconcile gaps against authorised current state. Redeliver committed facts with original IDs and bounded retry under transport ownership.

| Operation | Permission | Input | Output and meaning |
|---|---|---|---|
| Claim committed events | logging.events:relay | Authorised scope, registered relay identity, bounded batch limit, recoverable checkpoint and claim request ID | Bounded committed event envelopes, scoped claim token, checkpoint, claim validity and qualified coverage/status; a claim is not custody transfer. |
| Acknowledge event custody | logging.events:relay | Scope, relay identity, claim token, event IDs, qualified durable custody evidence and request ID | Per-event confirmed, refused or uncertain checkpoint outcome; release only items with proven custody under the applicable contract. |
| Reconcile relay claim | logging.events:relay | Scope, relay identity, event or claim reference and permitted custody evidence | Qualified known or uncertain custody/checkpoint state and safe next action; no duplicate confirmed effects. |

See [functional design](#design-functional-design-committed-lifecycle-facts-and-custody) for custody semantics and [data model](#design-data-model-lifecycle-event) for event content.

<a id="design-public-interfaces-scheduled-operations"></a>

#### Scheduled operations

| Handler purpose | Required permission | Bounded input and result |
|---|---|---|
| Retention processing | logging.retention:run | Approved scope and batch/cursor limits; return qualified Operation, counts and continuation where permitted. |
| Delivery retry and reconciliation | logging.delivery:retry or logging.delivery:reconcile, respectively | Approved destination/record scope and batch limits; return per-work qualified outcomes and remaining work, preserving uncertainty until reconciled. |
| Diagnostic processing recovery | logging.recovery:run | Approved scope and batch limits; return recovered, pending, refused or uncertain work counts and continuation. Revalidate original operation authority before protected effects. |
| Temporary archive cleanup | logging.retention:run | Approved scope, expiry and batch limits; return qualified disposal outcomes and continuation, subject to current preservation constraints. |
| Cryptographic rotation and migration | logging.protection:rotate | Approved scope, protection profile, key references, revision and batch limits; return qualified migration outcomes, remaining work and evidence references. Key custody and approval remain with their owners. |

Named handlers use the invocation model in [data model](#design-data-model-scheduled-invocation) and the execution rules in [functional design](#design-functional-design-scheduled-execution). Exact registration names and signatures belong in the public contract; stable handler identities must not change incompatibly.

<a id="design-public-interfaces-public-contributions-and-supporting-interfaces"></a>

#### Public contributions and supporting interfaces

Expose the versioned error definitions and safe message references ([error catalogue](#design-error-catalogue)); approved configuration schema and validation; required permission declarations; scoped readiness, recovery and shutdown interfaces; and the workspace, six screens, navigation and native resource declarations in [composition](#design-composition). The root public contract defines exact entry points, contribution schema/version, required context and absence behaviour. Consumers use only public contracts. All operations, including provider integration and administrative commands, preserve qualified outcomes, current permissions and version compatibility. No private storage, arbitrary provider access or undocumented administrative route is public.

<a id="design-http-api"></a>

### HTTP API

<a id="design-http-api-transport-mappings"></a>

#### Transport mappings

Paths are relative to `/api/logging`. The [typed operations](#design-public-interfaces) define inputs, outputs and permissions; [security](#design-security) and the [error catalogue](#design-error-catalogue) govern every mapping. GET requests use validated path and query inputs; commands use bounded validated bodies and stable request identity; archive upload and download use bounded streams. The server supplies trusted caller context.

See the combined [typed operation and HTTP mapping](#design-public-interfaces). Every listed mapping uses the same operation contract; relay and scheduled handlers are trusted server ports only.

HTTP returns 200 for successful reads, completed operations, filtered receipts and known committed diagnostics; 202 for qualified pending work or admitted/unconfirmed storage only. A valid batch returns ordered per-item receipts (202 if any pending/unconfirmed, otherwise 200); malformed outer batch fails normally. Use 400 invalid input, 401 missing authentication, 403 denied action/insufficient assurance, 404 absent/concealed resource, 409 identity/revision conflict or blocked command, 413 excess size, 415 unsupported media, 429 throttling, 503 unavailable dependency or unresolved commitment. Preserve qualified outcome; unknown commit/provider effect is never confirmed success.

The host may disable the HTTP API and separately enable remote service diagnostic submission (off by default). Remote HTTP requires verified producer identity and scope, including trustworthy delegated context where applicable. Browser sessions cannot assert producer identity; any browser diagnostic submission uses a protected, rate-limited host producer.

HTTP single-record submission selects handoff (default) or durable mode; batch submission is handoff only. Network and authentication latency are outside local synchronous guarantees. Reject incompatible versions, malformed/oversized input and unsupported media before effects. Apply anti-forgery, session controls, encoding, rate/size limits and server authorisation. No direct API, typed call, relay or scheduler may bypass required policy, procedure, assurance or independent evidence. Logging owns [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) responses and status mapping using only Error Normalisation's approved public projection and safe source-owned facts.

<a id="design-error-catalogue"></a>

### Error catalogue

Logging owns its error meanings, observed operational outcomes and recovery decisions. Consume the public contract of [Error Normalisation](../../libraries/error-normalisation/stateless-library-record.md) (`@nuxt-layers/error-normalisation`) for pure classification, validation and sanitised public and technical error projections. Do not implement a competing normaliser or let normalisation determine commitment, access, retry or recovery.

The catalogue conforms to Error Normalisation schema 1: source `logging`, revision `1`, each definition has `inputCode` and stable `code` equal to the exact listed token, `category`, `messageKey`, `retry` and optional `severity`/`field`. All tokens meet the published 1–96 character grammar; fewer than 256 definitions. Default severity is warning for invalid/unauthenticated/forbidden/conflict/not_found/throttled, error for unavailable/internal, critical for integrity/protection compromise; severity is distinct from record severity and changes only in a versioned definition. Supply actual outcome in context, not the catalogue.

Every code below has the stable key `logging.error.<CODE>` (exact case), no default parameter, and an approved projection only. Define bounded typed correction or field parameters separately where needed; never include provider text. See [internationalisation](#design-internationalisation). Retry guidance is advisory and the outcome is the actual observed result.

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

Retry vocabulary is `yes`, `no`, `conditional`, `unknown`. Conditional advice requires fresh authority, correction, safe idempotency and qualified evidence; unknown never authorises blind retry. Normalisation outcome is `rejected`, `failed`, `cancelled`, `timed_out`, `uncertain`, `unknown`, `not_committed` or `committed`, mapped from actual source facts; an uncertain write remains uncertain even at timeout. Pending/filtered and successful receipts are not errors. Default public projection generic; explicit approved code/field and separate diagnostic disclosure only. Never infer commitment from a code.

Supply the explicitly selected input code, immutable source-owned catalogue (schema version, source and mapping revision), known outcome facts and separate public/diagnostic disclosure choices to Error Normalisation. Do not supply raw errors for interpretation; Logging's provider integrations select codes using approved mappings. Logging error families are explanatory groupings, not additional normalised categories. Use only the library's published categories and optional severity vocabulary (info, warning, error, critical), distinct from diagnostic record severity. Approve message parameters, field/correction references, correlation and cause independently as required by the library; correlation and cause never enter the public view. Preserve another artefact's original source namespace and code where safely disclosed; do not redefine its error catalogue. Use a Logging-owned code only for Logging's own qualified outcome, with a permitted cause reference where appropriate. Public and technical projections must remain distinct; never expose raw provider text, credentials, stack traces or protected resource existence by default. Map missing or inaccessible resources to indistinguishable safe public outcomes where required. Expected diagnostic statuses and successful acknowledgements are not themselves errors.

Logging owns HTTP Problem Details and status mapping, using the library's public projection under [HTTP API](#design-http-api). Normalisation is bounded and deterministic; unrecognised or invalid mappings return the generic safe projection without recursion. Preserve error meanings, keys, disclosure and retry semantics across adapters and versions. Error Normalisation owns no Logging state.

## 4. Roles, permissions and data protection

<a id="design-security"></a>

### Security and permissions

Apply the [Security](../../standards/security-standard.md), [Privacy](../../standards/privacy-standard.md) and [Identity and Access](../../standards/identity-and-access-standard.md) standards.

<a id="design-security-roles-and-permissions"></a>

#### Roles and permissions

Logging declares the following stable source-owned permissions in the public Authorisation contract's `<resource>:<action>` syntax; register each name, purpose as description, risk and explicit view/change effect with versioned Logging definitions. Scope is a resource/context input, never part of the name. The earlier dotted conceptual permission labels are superseded by these compatible contract names; they are not additional grants. Logging declares them to Authorisation's permission catalogue and enforces the decisions it receives. Identity owns principal registration and standing; Authentication verifies caller and producer identity; Authorisation owns permission policy, roles, grants and access decisions. Logging does not implement authentication, role management, permission evaluation or independent access decisions. Installation alone grants no permission.

| Permission | Risk / effect | Purpose / action | Resource and scope | Authority / constraints |
|---|---|---|---|---|
| `logging:submit` | medium / change | Submit and read own receipt | Verified registered source and permitted scope | Trusted producer; no general read |
| `logging:read` | high / view | Query/read diagnostics and permitted summaries | Authorised scope, source, record and field | Read only; independent decisions for protected projections |
| `logging.health:read` | medium / view | Read diagnostic health | Permitted operational scope | No implied record read |
| `logging.delivery:read` | high / view | Read destinations and attempts | Permitted destination, source and record scope | No delivery mutation |
| `logging.delivery:check` | high / change | Check approved destination | Permitted destination and revision | Current authority; no arbitrary endpoint or live data |
| `logging.policy:read` | high / view | Read effective policy | Permitted settings scope and fields | No secrets or policy change |
| `logging.policy:change` | critical / change | Request approved policy change | Permitted settings and expected revision | Current approval/assurance and approved policy owner |
| `logging.delivery:retry` | high / change | Retry delivery | Permitted record and destination | Eligible known effect, no blind retry |
| `logging.delivery:reconcile` | high / change | Reconcile delivery | Permitted record and destination | Qualified evidence, current authority |
| `logging:export` | high / change | Request and retrieve export | Permitted scope, purpose, fields and export | Independent disclosure, preservation and Audit gate |
| `logging.export:withdraw` | high / change | Withdraw pending or ready export | Permitted export/revision; issuer or explicit delegated control | No further release; preserve evidence and holds |
| `logging:import` | high / change | Import archive | Permitted destination scope and archive | Verified authority, integrity and required approval/evidence |
| `logging.import:read` | high / view | Read import status | Permitted import and result | No general diagnostic access |
| `logging.retention:run` | high / change | Run retention or temporary archive cleanup | Approved scoped batch | Current preservation decision and qualified time |
| `logging.restriction:release` | high / change | Release restriction | Scoped record and revision | All applicable restrictions released, current approval and unexpired retention |
| `logging:restrict` | high / change | Restrict record | Permitted record and scope | Current policy, required approval and preservation |
| `logging:erase` | critical / change | Erase record | Permitted record and scope | Current preservation, required approval and evidence |
| `logging.provider:rights` | high / change | Request provider rights action | Permitted record/destination | Qualified provider evidence and current authority |
| `logging.operations:cancel` | high / change | Cancel eligible work | Underlying operation, revision and scope | Separate underlying command authority; no reversal of committed work |
| `logging.operations:read` | high / view | Read operation status/history | Underlying authorised operation/result | No broader grant from status |
| `logging.presentation:read` | medium / view | Access Logging workspace | Permitted workspace context | No diagnostic access without operation grants |
| `logging.events:relay` | high / change | Claim, acknowledge and reconcile events | Registered relay and permitted scope | Current disclosure and qualified custody evidence |
| `logging.recovery:run` | high / change | Run diagnostic recovery | Authorised operator or registered execution identity and approved scope | Least privilege, original authority revalidated |
| `logging.protection:rotate` | high / change | Run protection migration | Approved key/profile references, revision and scope | No arbitrary key operations; key custody and approvals remain external |

Recovery and protection permissions do not grant general diagnostic access, arbitrary key operations or bypass underlying requirements. Source discovery requires the underlying operation grant, not a new permission.

| Role profile | Permissions needed |
|---|---|
| Contributing artefact | logging:submit for its registered source, permitted scope and own submission receipts |
| Diagnostic consumer (human or service) | logging:read; logging.health:read and logging.delivery:read only as needed |
| Workspace user | logging.presentation:read plus the permissions for each visible operation |
| Delivery operator (human or service) | logging.delivery:read, logging.delivery:check, logging.delivery:retry and/or logging.delivery:reconcile as assigned |
| Policy operator | logging.policy:read and logging.policy:change |
| Data management operator (human or service) | Individual grants for logging:export, logging.export:withdraw, logging:import, logging.import:read, logging.retention:run, logging.recovery:run, logging:restrict, logging.restriction:release, logging:erase, logging.provider:rights and logging.operations:cancel plus underlying authority |
| Operation-status consumer | logging.operations:read plus authority to view the underlying operation/result; logging.operations:cancel plus underlying command authority for eligible cancellation |
| Lifecycle relay service | logging.events:relay for permitted lifecycle events |
| Scheduled execution service | Applicable task-specific grants in [Public interfaces](#design-public-interfaces-scheduled-operations), limited to its registered scope and work |

These profiles guide IAM composition, not fixed roles or automatic grants. A service principal needs no human session or GUI grant. Scheduled/background work uses registered least-privilege execution identities or verified delegation bound to initiator, executing service, purpose, scope, action, expiry and applicable approval. No implicit administrator or fabricated human assurance. For human protected reads require valid authenticated standing and policy-selected assurance, at least AAL2 for privileged administration. Human policy changes, exports/imports/withdrawal, restriction/release, erasure, provider rights, protection changes and cancellation of protected commands require AAL2, phishing-resistant authentication and recency ≤300 seconds at initiation or renewed approval; use stricter applicable policy. Privileged destination checks, retry, reconciliation and manual recovery require AAL2 and recency ≤900 seconds, phishing resistance for platform administrators. A bearer/service credential cannot satisfy human step-up or a critical permission's phishing-resistant floor. Critical direct policy change and arbitrary erasure require the qualifying human; machine retention and approved work execution use separate scoped high-risk permissions and independently verified policy/procedure/evidence. No worker can self-authorise an arbitrary critical command. A bearer/service credential cannot satisfy human step-up; an automated task must have explicitly approved machine execution authority, current policy and any required human procedural completion bound to scope/effect, never manufactured human assurance. Enforce the same requirements through all entry points. Revocation or expired approval stops further effects.

At every submission, query, command, protected page, relay and task boundary, obtain authoritative decisions for trusted actor, action, resource and context. Bind active tenant/group to verified host context and Identity standing, never an untrusted selector; cross-tenant queries require separately authorised explicit descendant scopes and no cross-installation access. Check scope before lookup and resource/field authority before disclosure or change. Revalidate standing, revocation, delegation, current procedure, policy and required evidence before protected effects, including retries, cancellation, restoration and release. Provider-bounded decision caching must respect freshness and revocation. Missing or uncertain authority fails closed. No workspace, role, administrator label or API route alone grants data access.

Apply [ADR-0017](../../decisions/ADR-0017-tenant-hierarchy-and-accountable-digital-control.md) and the [Installation Architecture](../../architecture/installation-architecture.md). Explicit descendant read grants permit only their named scopes and fields; no implicit upward, sibling, parent, platform or cross-tenant access. A principal with separate roles in other tenants selects each authorised context independently. Neither group membership, group/tenant parentage, legal ownership, payment, creator attribution nor an installation role confers diagnostic access.

#### Operating contexts and ownership

Each operational installation has its own Logging service, store, work, credentials, keys, destinations, policy and recovery boundary. Shared non-operational environments use the governing isolated-resource exception only. Logging owns diagnostic custody and processing; the originating source supplies the verified context of the activity or resource, not necessarily that of its initiating actor. Identity owns principal, personal group, tenant, group, membership and hierarchy facts; Authorisation decides access. Logging stores only necessary opaque scope, provenance and policy references, never directories, membership copies, organisation profiles or a parallel grant model.

| Context | Required ownership and treatment |
|---|---|
| Installation operations (Domain 2) | installation-system; authorityDomain installation; no tenantId or ownerGroupId. Installation-wide service/bootstrap/technical observations only; no tenant records in this partition. Use separately authorised installation administration. |
| Public or guest application activity (Domain 3) | Use the verified owning resource's tenant/group partition, or installation-system for genuinely installation-wide activity, with an approved public-source classification and application-origin provenance. No tenantId or ownerGroupId; only installation-scoped diagnostic authority applies. A tenant-owned public resource remains tenant-owned. A registered trusted service records the observation; anonymous/guest is actor provenance, not a producer credential. No account or synthetic guest membership is required. Explicitly label public-source/guest provenance in the approved definition and context; no guest credential or public read. No public diagnostic query, receipt lookup, record content, counts or workspace. |
| Personal activity (Domain 3) | personal-tenant or personal-installation; authorityDomain application; ownerGroupId required and verified as the principal's Identity-owned personal group. tenantId required for the former, absent for the latter only when IAM explicitly establishes an installation-governed personal context. No implicit installation-wide visibility. Account holder may read or exercise rights only with explicit applicable Logging authority; no personal logbook or general self-service UI is required. |
| Organisational/group activity (Domain 3) | group; authorityDomain application; tenantId and ownerGroupId required; verify the group belongs to the selected tenant. Use the authoritative resource-owning group or the approved responsible organisational context for service diagnostics. Organisation is a domain relationship, not another Logging scope or duplicate Identity group. Creator, employee, contractor and membership changes do not transfer ownership. |
| Tenant-wide activity (Domain 3) | tenant; authorityDomain application; tenantId required, ownerGroupId absent. Resolve tenant-level decisions against the authoritative tenant/root governance context without treating its groups as implicitly accessible; use only for genuinely tenant-wide activity, not a shortcut to a group's records. Separate group partitions remain protected even from tenant administrators. |

The stored authorityDomain identifies the authority governing the resource, not the initiating actor's administrative role or source activity. Retain approved source/actor provenance separately. Domain 1 is independent: Infrastructure owns its logs, operator access and emergency recovery. Logging may receive approved minimised provider observations through a registered scoped workload under installation-system authority, never unrestricted infrastructure logs or infrastructure control. Technical authority alone grants no Logging API or tenant access; separately authorised Domain 2 or 3 contexts are necessary. Emergency health exposes only bounded non-identifying operational facts to the approved operator resource, never record disclosure or an IAM bypass.

Every owned or derived object (receipt, operation, work item, lifecycle event, destination attempt, staging object, archive, cache entry, relay and checkpoint) retains the complete verified partition and applicable disclosure binding. Enforce owner-schema isolation and transaction-scoped row access with runtime identities that cannot own tables, bypass row security or alter schemas; scope all reads, writes and uniqueness/reference constraints. No cross-owner private keys or cross-partition references that bypass authority. Protect provider bindings, staging, keys and backup/restore under matching installation and permitted ownership scope; a shared destination must independently validate each partition and project only its allowed fields. Maintenance, bulk processing and restored state must not widen access or cross installation boundaries. Scope and grants are verified from current public authority, not duplicate membership state.

Scope resolution is mandatory for every new diagnostic: verify the installation binding, trusted source and producer, source-declared ownership and current applicable authority. The typed intake binds the verified scope in its trusted server-side producer context, and HTTP/queue adapters convey it through authenticated public envelopes; DiagnosticInput cannot assert authority. A shared service acting on many tenants resolves one partition per event; a multi-context action emits separate minimised diagnostics only for independently authorised partitions, never duplicates a protected payload into a platform bucket. No default tenant, root group or personal group is inferred. If the source cannot establish a permissible partition, refuse durable admission; report qualified coverage failure via the independent emergency path. Actor identity or absence is separate from the verified producer and resource ownership.

**Access and sharing.** A person's multiple memberships, accounts or independently authorised tenant roles do not merge contexts. Bind each request and receipt to its verified actor/producer, installation, selected partition, purpose and action. Scope switches, session changes, revocation or expiry invalidate dependent cursor, cached projection, pending release and UI state. For organisational collaboration, use current explicit IAM grants for the exact record/partition and permitted fields; no copy, automatic parent access, ownership transfer or Logging-owned ACL. Cross-tenant administration under a parent/installation role may inspect only explicitly granted descendant partitions and never combine them into a broader unqualified dataset. Independent access to another tenant uses a fresh context. An installation-scoped getHealth may expose approved non-identifying service readiness, configured capacity and aggregate utilisation to installation operators. Tenant diagnostic counts, source coverage and other activity-derived measures are excluded by default; disclose aggregate contributions only under separately approved purpose and disclosure rules that prevent identification, small-group and differencing inference. Do not provide tenant rankings or breakdowns through installation health. This grants no access to contributing partitions. Access to detailed diagnostics, delivery state, operation history, policy and exports requires independent applicable grants. A correlation, trace ID, receipt or shared link is not an access token.

**Lifecycle and concurrent authority.** Account suspension, membership termination, tenant/group reparenting, closure, recovery or transfer changes current eligibility through the responsible IAM contracts, not historical ownership. Keep original partition and creator provenance only while lawful; never move records to a new owner, ancestor or platform scope by implication. Revoked creators cannot read or veto authorised organisational export. Restricted recovery or disputed authority blocks affected reads, release and changes; retain required records under current preservation policy, and allow only independently authorised continuity or recovery work. Tenant/group closure triggers governed expiry, restriction, erasure, export or migration only on verified policy and authority; no automatic cascade or indefinite retention. If historical owner identifiers are retired, retain the minimal opaque references where lawful and obtain current authorised recovery/disposal decisions without fabricating memberships. Personal account closure and personal-data rights apply to the relevant personal records and linkable actor facts in organisational records, not wholesale deletion of other owners' diagnostics. Legitimate exports/imports across installations require explicit independently authorised archive transfer, mappings and provenance; no shared databases, live sessions, credentials, privilege inheritance or federation dependency.

<a id="design-security-data-protection"></a>

#### Data protection

- Never log credentials, secrets, session tokens, private keys or payment instruments. Exclude raw requests, responses, documents, free text, private policy data and personal identifiers by default.
- Allow linkable opaque identifiers only where necessary, lawful and expressly governed; treat them as personal data where applicable. Do not include personal details, secrets or query text containing them in event or diagnostic payloads. Numeric and boolean attributes must not encode forbidden data.
- Validate source-prepared diagnostics against Logging's schema and allowlists. Apply contract-defined sanitisation, safe encoding, anti-forgery controls, payload and rate limits. Reject unsafe input; treat failed redaction as a restricted incident.
- Retain the diagnostic submission policy references, revisions and provenance. Apply subsequent authoritative policy changes and current preservation decisions, including legal holds, data-region constraints and backup expiry. Block disposal if preservation authority is unknown. Distinguish local deletion or restriction from confirmed provider action.
- Apply [Security Standard §8](../../standards/security-standard.md#8-secrets-and-cryptography) and the cryptographic agility principles in [ADR-0020](../../decisions/ADR-0020-cryptographic-agility-and-long-term-security.md). Use the public contract of [Cryptographic](../../libraries/cryptographic/stateless-library-record.md) (`@nuxt-layers/cryptographic`) for application-level encryption, integrity, signatures and key-envelope operations. Protect confidential diagnostics, staging, exports, backups and remote transport in transit and at rest according to classification. Use reviewed authenticated encryption (AES-256-GCM initial profile), safe nonce management, envelope encryption and scoped keys. Adopt standardised lattice-based post-quantum protection from initial release: ML-KEM (FIPS 203) for applicable key establishment or recipient key encapsulation and ML-DSA (FIPS 204) for archive authenticity and applicable long-lived signatures; use reviewed hybrid profiles where appropriate. Do not invent protocols, silently downgrade or claim post-quantum protection for unsupported transports. Block operations requiring unavailable mandatory protection. Perform cryptographic processing outside routine business request paths.
- Logging owns protection purpose, key references and data lifecycle; trusted key providers own key custody and cryptographic key operations within their declared boundary. Version algorithms, envelopes and key identifiers. Support controlled rotation, rewrapping or re-encryption, historical verification, revocation and compromise recovery without exposing key material. Preserve authorised historical readability and legal holds; retire keys only when permitted and recovery dependencies are resolved. Do not retain data or keys beyond lawful requirements.
- Settings must not weaken mandatory security or legal rules ([ADR-0018](../../decisions/ADR-0018-policy-governance-and-commercial-entitlements.md)).

<a id="design-security-accountable-evidence-and-operational-protection"></a>

#### Accountable evidence and operational protection

Apply Security Standard §9, [OWASP ASVS 5.0](https://owasp.org/projects/ASVS) Level 2 and applicable Level 3 controls for privileged administration, protected data and cryptographic operations. Apply UK GDPR data minimisation, purpose/storage limitation and security of processing where applicable, including UK [data protection by design and default](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/accountability-and-governance/guide-to-accountability-and-governance/data-protection-by-design-and-by-default/) and applicable equivalent jurisdictional requirements. Do not impose a universal statutory retention period. Privacy and Legal Compliance supply applicable constraints; Logging enforces them, including regional restrictions, preservation and rights. No general legal or consent engine.

**Logging-owned diagnostic definitions.** Use source `logging`, definition version 1, the DiagnosticInput envelope and approved policy. These codes describe Logging's own technical observations; the original source retains its own code vocabulary. Use the named severity and only safe bounded numeric/boolean counts, durations, flags and opaque correlation/operation/destination references as declared. Batch repetitive observations within bounded intervals; emit transitions once per change or retry exhaustion, not one diagnostic for each normal admission. No payload, raw exception, query text, token, credential, personal details or unrestricted session data.

| Code | Severity | Trigger and allowed context |
|---|---|---|
| logging.intake.filtered | debug | Policy filtering observed; aggregate count and rule reference. |
| logging.intake.refused | warn | Known validation, authority or policy refusal; safe reason code and count. |
| logging.intake.throttled | warn | Rate/queue/storage threshold refusal; count and utilisation. |
| logging.intake.loss | error | Detectable pending loss or degraded/unknown coverage; count if known, observation epoch. |
| logging.persistence.unavailable | error | Required store unavailable or known write failure; safe code, count and elapsed time. |
| logging.persistence.uncertain | error | Unknown commit; bounded count and safe operation reference. |
| logging.delivery.degraded | warn | Destination unavailable, circuit opened or retry eligible; destination reference, counts. |
| logging.delivery.exhausted | error | Retry budget exhausted or refusal; qualified outcome and attempt count. |
| logging.delivery.uncertain | error | External effect unknown; destination/attempt reference. |
| logging.recovery.completed | info | Bounded recovery pass outcome; recovered, remaining and uncertain counts. |
| logging.recovery.failed | error | Recovery or migration incomplete/failed; safe classification and count. |
| logging.policy.activation | info | Approved configuration revision activated; revision and affected feature reference. |
| logging.policy.rejected | warn | Invalid, stale, denied or incompatible revision; safe code only. |
| logging.authority.unavailable | error | Mandatory authority, time or evidence provider unavailable; affected feature and count. |
| logging.integrity.failed | fatal | Confirmed integrity/protection compromise or restricted unsafe records; safe incident reference, no sensitive evidence. |
| logging.archive.failed | error | Archive validation, release, import or staging failure; safe outcome/counts. |
| logging.lifecycle.blocked | warn | Retention, preservation or rights cannot proceed; safe reason and count. |
| logging.lifecycle.changed | info | Qualified startup, readiness, shutdown, recovery or protection transition; feature/status/count. |

Logging's own diagnostic processing failures never submit recursively through the failing chain. The independent emergency path emits the same minimised code and qualified bounded counts via an approved local operator-visible resource requiring neither persistence nor the failing provider. Use declared numeric/boolean or exact enumerated safe reason values and approved opaque context references. Guard the whole chain, coalesce repeated incidents, bound memory/output, expose loss and unknown coverage. Persist safe Logging-owned diagnostics through an independently ready path only when it cannot re-enter the fault. Emergency output is neither durable Logging storage nor Audit custody. Observability receives approved redacted health/counts/durations separately. [W3C Trace Context](https://www.w3.org/TR/trace-context/) IDs are optional opaque links, not authority, tracing history or raw headers.

**Audit definitions.** Logging owns the following version-1 evidence definitions and source facts; Audit owns receipt, custody, integrity and lifecycle. Use the Audit public definition and assertion contract: source logging, type from table, positive version, approved policyRevision, purpose, sensitivity, retentionClass, family, captureTier, allowedOutcomes and allowedActors; each assertion carries stable sourceEventId, type/version, opaque targetType/targetId, actual outcome, occurrenceTime, observationTime, optional approved correlation and applicable source sequence. Identity, scope, actor kind, assurance and producer standing are independently verified via Audit's public producer context. Evidence follows the affected ownership partition using Audit's current conceptual Scope contract: installation-system, tenant, group, personal-tenant or personal-installation, with independently verified accountable authority. Bind the same installationId, authorityDomain, scopeKind, tenantId and ownerGroupId where applicable. The published implementation contract currently requires tenantId; this does not implement the full conceptual scope model. Never invent a tenant, redirect evidence into an unrelated stream or weaken mandatory custody. Before enabling affected mandatory-evidence operations require a conforming public Audit contract for that scope; otherwise refuse or hold as required. For the current Audit transport, explicitly truncate fractional precision beyond milliseconds using Clock's temporal semantics, retain the original higher-precision Logging observation and identify the interchange limitation; never invent a timestamp. No arbitrary payload or metadata. Definitions use the following minimum capture tiers and families; policy may strengthen them.

| Audit type | Family / minimum tier | Trigger / target |
|---|---|---|
| logging.access.denied | 2 authorisation / controlled | Security-relevant denied protected access/command; requested opaque resource reference only where safe. |
| logging.diagnostics.read | 7 data access / controlled | Risk-policy-required privileged diagnostic, definition, policy, operation or delivery reads, including actual disclosure/denial; target scoped resource/query purpose reference. |
| logging.policy.change | 4 administration / critical | Approved/rejected effective policy, producer, routing or configuration change; policy revision/operation reference. |
| logging.destination.check | 12 external integration / controlled | Protected destination check; destination and qualified outcome. |
| logging.delivery.control | 13 operations / controlled | Manual retry/reconciliation, destination rights recovery; delivery work reference. |
| logging.export.release | 7 data access / critical | Export approval, release attempt and actual qualified release/withdrawal; export reference. |
| logging.archive.import | 8 data lifecycle / critical | Import initiation, approval and qualified committed/partial/refused result; import reference. |
| logging.record.restrict | 9 privacy / critical | Restriction or release of restriction; record and operation reference. |
| logging.record.erase | 9 privacy / critical | Erasure authorisation and actual qualified disposal; record reference. |
| logging.retention.run | 8 data lifecycle / controlled | Eligible retention pass and qualified outcome; operation reference. |
| logging.provider.rights | 9 privacy / critical | Provider restriction/erasure request and qualified external effect; operation reference. |
| logging.operation.cancel | 13 operations / controlled | Cancellation request and actual disposition; original operation reference. |
| logging.recovery.run | 13 operations / controlled | Protected recovery pass, including interrupted effects; operation reference. |
| logging.protection.change | 4 administration / critical | Key/profile migration, activation or refusal; approved profile/operation reference. |
| logging.integrity.incident | 11 threats / critical | Integrity compromise, unsafe restoration, security incident or restriction; incident reference. |

Allowed Audit outcomes are the published vocabulary: attempted, denied, authorised, committed, failed, compensated, reversed, cancelled, unconfirmed, pending. Select only applicable actual outcomes: committed means confirmed Logging effect; unconfirmed for uncertainty, pending for unfinished work, denied for refusal, cancelled only for stopped work; never record reversal/compensation absent that actual effect. Allowed actor kinds are the verified public Audit contract's human, service, delegated, automated and explicitly policy-permitted anonymous/unknown (for denied/incident events only). For protected effect or release capture a separately identifiable authorised/intended assertion before execution. Critical destructive, disclosure or protection effects require confirmed independent receipt before the affected effect; other mandatory evidence may use an explicitly approved durable pending/hold guarantee under risk policy. No missing mandatory evidence grants authority. Record terminal result under a distinct stable assertion ID, linked by approved correlation; where local effect is durable, commit its required source-owned evidence outbox atomically with it, then reconcile custody through public Audit intake. Remote uncertainty remains unconfirmed until qualified evidence. Capture actual denied attempts under policy even when refusal does not require an effect. If Audit is unavailable, refuse/hold required effects, preserve lawful recoverable pending evidence where permitted, expose qualified coverage failure independently. Never treat a diagnostic receipt, transport receipt or approved procedure as Audit custody or source execution. Avoid Audit-of-Audit recursion; Audit queries use Audit public contract and separate authority, not Logging permissions.

Keep the applicable threat model, storage register and verification with the implementation. Protect server-only provider bindings and all diagnostic information, help metadata and evidence projections. Infrastructure owns provider backup/restore; Logging validates recovered invariants, privacy/retention/holds, scope, key compatibility, integrity, replay eligibility and current authority before affected readiness.


## 5. Dependencies and composition

<a id="design-composition"></a>

### Composition and dependencies

Declare dependencies by operating mode under [ADR-0012](../../decisions/ADR-0012-trivial-composition.md). Mandatory contracts may be fulfilled by conforming host-supplied providers; they do not imply direct package imports. Conditional contracts are mandatory for the affected operation or enabled feature. In the conceptual descriptor, optional means the core can operate without that provider; it does not waive mandatory policy, evidence, protection or presentation requirements for affected operations. Host applications with presentation must compose Theme Manager under ADR-0009.

| Dependency or authority | Required public contract and purpose | Applicability | Unavailable behaviour |
|---|---|---|---|
| Identity | Verified principal, producer registration and scope standing | Mandatory | Refuse diagnostic acceptance and protected access |
| Authentication | Trusted caller and producer assertions | Mandatory | Refuse unauthenticated operations |
| Authorisation | Scoped access decisions and current delegation | Mandatory | Fail closed |
| Clock | Current time, temporal validation, arithmetic/comparison and formatting/conversion; see Clock consumption below | Mandatory for core temporal operations; formatting applies to presentation and interchange | Report unavailable or degraded time-source quality; refuse effects requiring verified time or missing required timestamps |
| Infrastructure | Scoped PostgreSQL-compatible pool, bounded approved local destination and trusted key-provider operations | Mandatory | Block affected operations; report persistence or protection failure |
| Cryptographic | Application-level authenticated encryption, signatures and key envelopes | Mandatory direct library dependency | Block operations requiring unavailable protection |
| UUID Generator | UUIDv4 generation and validation of Logging-owned opaque IDs | Mandatory direct library dependency | Refuse affected allocation/validation; no weak or time-based substitute |
| Error Normalisation | Pure validation, classification and safe public/technical error projections | Mandatory direct library dependency for Logging error handling | Return bounded safe unclassified outcome on normalisation failure; no recursive processing |
| Privacy | Approved processing, disclosure and retention constraints | Mandatory where applicable | Refuse processing or disclosure without verified applicable authority |
| Legal Compliance | Applicable legal constraints and preservation decisions | Mandatory where applicable | Block affected processing or disposal if authority is uncertain |
| Audit | Independent accountable evidence submission and qualified receipt | Mandatory for independently accountable operations | Block protected effect or release where required evidence is unavailable |
| Configuration | Approved effective settings, revisions and change requests | Optional provider | Use approved host-supplied settings through the same contract; refuse unauthorised changes |
| Message Queue | Committed source-owned outbox transport, qualified custody and consumer acknowledgement | Optional distributed diagnostic submission | Direct or configured HTTP diagnostic submission remains available; report queue failure without silent transport downgrade |
| Scheduler | Registration and invocation of public task handlers | Optional execution provider | Scheduled processing unavailable unless another conforming execution provider is configured; bounded local processing and startup recovery remain available |
| Workflow | Qualified approval outcomes for applicable protected operations | Optional orchestration provider | Use conforming approval authority; block operations requiring missing approval; no Logging-owned approval engine |
| Observability | Safe operational telemetry signal submission | Optional | Retain independent health reporting |
| Integrations | Approved managed external connection and provider operation, reconciliation/rights where supported | Required for managed external delivery | Disable affected destination; retain qualified local records/backlog; no credential or vendor workaround |
| External destinations | Approved destination delivery, acknowledgement and reconciliation | Optional per destination | Isolate failure and report delivery outcome |
| UI Library | Public components and interaction primitives | Mandatory when GUI enabled | GUI unavailable; headless service unaffected |
| Theme Manager | Effective theme and semantic tokens | Mandatory when GUI enabled | GUI unavailable; headless service unaffected |
| Help resource consumer (host-composed; not a Logging dependency) | Logging contributes native help and context keys through generic UI slots and public resources; the host independently composes Help | Optional host presentation | Without composed Help, markers are inert and controls are absent; all Logging operations and screens remain usable |

The initial durable resource is application PostgreSQL 18, using independently allocated Logging migration, runtime and diagnostic identities under the [Infrastructure design](../../infrastructure/infrastructure/infrastructure-record.md) and [public infrastructure contract](https://github.com/nuxt-layers/infrastructure/blob/master/CONTRACT.md). The host supplies only scoped connections and qualified time evidence; Logging owns schemas, migrations and runtime access. Durable records, receipts and checkpoints require recoverable storage, never UNLOGGED or ephemeral state. The approved bounded local sink and trusted key custody are distinct host-supplied resource contracts, not assumed capabilities of PostgreSQL or the Desktop catalogue. Require explicit compatible providers before affected readiness; no unrestricted console, management-plane credentials or implicit key material. The minimum deployment runs in one process; other replicas or workers use conforming scoped resources without changing producer semantics.

Reporting, Search and authorised Audit consumers use permitted public queries, exports or committed facts; none is a core dependency. Producers own diagnostic codes and coverage. Sources use Error Normalisation for their own safe projections where applicable; Logging validates the diagnostic contract and owns its own failure meanings. Scheduler owns due-time dispatch, Workflow owns approval outcomes, Privacy and Legal Compliance supply constraints, and Cryptographic implements protection mechanisms. Logging applies these public contracts, never their internal logic. General discovery is not enabled for specialist diagnostic records; any approved discovery contribution must carry scoped source identity, revision, permitted fields, rights, freshness and withdrawal rules under [Information](../../architecture/information.md).

#### Destination interoperability

The initial local destination is a scoped bounded operator-visible UTF-8 JSON-lines stream via a Logging-owned adapter to the approved deployment writer. Each record contains only the authorised projection, with escaped control characters; no raw exception, private payload or secret. The deployment supplies the writer resource and protects access, retention and platform capture. Acknowledgement proves only documented hand-off, not durable provider storage. A missing/stalled writer degrades delivery without undoing stored diagnostics; no unrestricted console fallback. The emergency writer is a separate bounded path.

Managed external delivery uses Integrations' approved provider-operation contract, not arbitrary URLs, raw credentials, SDKs or reusable host-written adapters. Initial portable profile: authenticated HTTPS, UTF-8 JSON diagnostic projection, stable record/delivery ID, envelope version 1. Integrations owns connection, remote authentication, transport, mapping, provider capability, acknowledgement and technical reconciliation; Logging owns eligibility, routing, work and qualified outcome. Host supplies approved connection/destination references; Integrations verifies grant, region, endpoint and permitted operation. No downgrade, unapproved redirect/egress, URL probing or unverified callback. External destinations off by default. Additional formats require compatible approved adapters with equivalent declared semantics; unauthenticated syslog/UDP, arbitrary log files and ungoverned telemetry exports are outside scope.

The public destination binding declares version, scoped destination ID, type, schema, confidentiality, retention/region constraints, acknowledgement level (local hand-off, remote receipt, durable provider receipt), idempotency, reconciliation and rights capabilities. Trusted operations: deliver (immutable scoped record projection, stable delivery ID, attempt ID, deadline and approved context → acknowledgement at named level, known refusal/unavailable or uncertain with safe evidence/time); reconcile (same stable ID/context → known acknowledgement/non-delivery or uncertain); check (approved destination/deadline → qualified reachability/authentication/capability, no live record); applyRights (stable rights request, record/delivery reference, restriction/erasure and deadline → qualified completed/refused/unsupported/uncertain effect). Local writer's unsupported rights/reconciliation are explicit. If policy requires enforceable rights or durable acknowledgement, incapable sinks are ineligible. Provider-reported and Logging-observed times remain distinct. Timeout after dispatch is uncertain unless evidence establishes non-delivery; no blind retransmission to a non-idempotent provider. A check never proves delivery.

Normal ingestion needs no Integrations, Observability, Reporting, Search, Caching, Help or Publisher. External credential management stays with Integrations. Internal bounded derived caching needs no shared cache; future selected shared caching requires declared and accepted public contract. No general sync, tracing, alert or report engine.

<a id="design-composition-clock-consumption"></a>

#### Clock consumption

Logging consumes Clock's public contracts for the following temporal requirements.

| Requirement | Use of Clock | Purpose |
|---|---|---|
| Diagnostic occurrence time | Validate and interpret the supplied canonical instant. | Preserve the contributing artefact's event time without treating validation as proof of authenticity. |
| Diagnostic receipt and lifecycle times | Obtain current UTC instants from the configured trusted server time source through Clock. | Record receipt, persistence, delivery attempts and acknowledgements, lifecycle transitions and archive operations at their respective boundaries. |
| Retention and preservation | Validate and compare applicable expiry instants against qualified current time; use temporal arithmetic where required. | Determine whether the approved retention threshold has been reached; execute disposal only with current applicable authority. |
| Queries and operational durations | Validate range boundaries, compare instants and calculate differences using Clock. | Provide consistent time-range filtering, ordering, backlog age and elapsed diagnostic durations with declared precision and coverage. |
| Presentation and interchange | Use Clock's conversion, formatting and serialisation contracts with explicit effective locale, time zone and interchange format. | Preserve canonical UTC storage while presenting understandable local times and interoperable timestamps. |

The host supplies Clock's reading and independent Infrastructure assurance, not assurance inferred from Clock success. Verified time requires selected environment's authenticated evidence, correct installation/policy revision, validUntil not elapsed, synchronised/trusted status and configured age/error limits. Desktop uses the public UTC-assurance schema/resource; map qualified evidence without exposing host identity or raw status. Evaluate applicable absolute offset plus uncertainty. Stale, degraded, holdover or unknown evidence cannot authorise replay, expiry, destructive effects or required assurance. Degraded readings are only for permitted observations/presentation, never silently substitute system/browser time. Preserve source time separately and individual observation quality/provenance.

Reject malformed, ambiguous or unsupported temporal inputs with qualified safe outcomes. If trusted current time is degraded, retain explicitly qualified readings only where the applicable operation permits them. If a reading is unavailable, do not fabricate a timestamp: report the missing observation and its coverage, and block any transition whose required timestamp cannot be established. Refuse time-dependent protected effects (including expiry and disposal) when verified time is required but unavailable. Routine submission remains bounded and non-blocking; report affected processing, pending work or loss truthfully. Do not substitute local wall-clock arithmetic for Clock's temporal semantics; runtime monotonic measurement of execution budgets and timeouts remains distinct from calendar/UTC interpretation. If presentation conversion fails, identify the limitation and use an explicitly labelled canonical UTC representation only where valid; never silently guess a time zone.

<a id="design-composition-host-configuration-and-initialisation"></a>

#### Host configuration and initialisation

The host installs and selects `@nuxt-layers/logging`, enables the required interfaces, supplies trusted bindings and approved settings, and invokes its documented public composition entry point. Consumers then use the public interfaces.

Apply [ADR-0012 §1](../../decisions/ADR-0012-trivial-composition.md#1-a-composition-budget): one public composition call, at most 50 lines of complete Logging-specific wiring. Ordinary public-interface consumption is excluded; reusable integration logic is not.

The root `CONTRACT.md` specifies configuration property names, types, defaults, ranges, scopes, override precedence and restart requirements, provider bindings, composition signature, transport selection, receipt and durability guarantees, capacity limits and a complete working minimal integration example.

Maintain one authoritative, versioned implementation definition for each public schema, operation, permission, configuration setting and error code, aligned with this conceptual design and governing standards. Derive TypeScript types, runtime validation, permission registration, transport mappings, machine-readable API documentation and the corresponding parts of `CONTRACT.md` from those definitions wherever practical; verify consistency where generation is impractical. Publish consumer-facing definitions through public package exports and compatible interface documentation. Documentation must explain semantics, limits and composition without duplicating independently maintained normative definitions.

Keep the core independent of Nuxt and Vue; apply [ADR-0009](../../decisions/ADR-0009-headless-capability-layers.md) and [ADR-0019](../../decisions/ADR-0019-framework-independent-software-architecture.md).

<a id="design-composition-declarative-composition-and-dependency-direction"></a>

#### Declarative composition and dependency direction

Apply [Composition Standard](../../standards/composition-standard.md#declarative-artefact-composition) and [ADR-0012 §2b](../../decisions/ADR-0012-trivial-composition.md#2b-declarative-composition). Publish documented versioned metadata for the explicitly selected package instance. Direct composition remains supported; reusable tooling validates declarations, binds trusted approved providers, and invokes the public entry point once per documented scope/instance. The host selects operating modes, resources, provider identities, settings and enabled contributions. Missing required, incompatible or ambiguous bindings fail affected readiness; optional absence follows the table. Do not scan unselected packages, install dependencies dynamically, expose protected declarations or create a runtime relay/service locator.

| Dependency or contribution | Public contract / resource | Required or optional / applicability | Inputs, outputs and behaviour when unavailable or failing |
|---|---|---|---|
| Logging service | Typed service and declared ports | Mandatory core | Bind scoped providers, validate before activation, direct public operations; no consumer-written store or relay. |
| Configuration and infrastructure | Published configuration and infrastructure requirements | Mandatory applicable resources; optional Configuration provider | Host selects approved settings and supplies verified PostgreSQL pool, destination and key-provider ports; Logging owns schema and validation. |
| Permission and error declarations | Source-owned permission IDs and versioned error catalogue | Mandatory applicable definitions | Register through Authorisation and expose errors to Error Normalisation; no implied grant. |
| Help and messages | Versioned native resource contributions and generic UI context markers | Applicable resource sets independent of GUI; optional Help consumer | Host aggregates selected resources using shared contribution envelope, no per-resource registration or reverse dependency. |
| Presentation and navigation | Public Vue components, routes, navigation/access projection | Optional enabled GUI; effective UI and theme required | Host mounts enabled contributions, checks collisions and current visibility; no automatic privileged exposure. |
| Events and tasks | Scoped committed-event relay and named handlers | Applicable selected transport/execution modes | Explicit approved subscriptions and registrations; no implicit authority. |
| Lifecycle | Public composition, readiness, recovery and shutdown | Mandatory core | Owner manages migration and recovery; host orders bindings and shutdown; qualified readiness, no assumed success. |

The host composes Logging's independent diagnostic service before binding Help's optional diagnostics, when both are selected. Logging screens publish stable context keys through generic UI markers/slots; Help installs its own provider and owns the global and local controls. Logging does not import, invoke, initialise or require Help. Resource contribution and host assembly are information exchange, not a reverse contract edge. Without Help the marker is inert. This applies equally to default routes and embedded components. See [Help composition](../../presentation/help/presentation-record.md#design-composition-dependency-direction-and-cycle-prevention). The only optional service dependency in this pair is Help's diagnostic submission to Logging. Do not route Logging failures through Help.

Core direct mode needs Identity, Authentication, Authorisation, Clock, Cryptographic, UUID Generator, Error Normalisation and scoped persistence, local destination and key custody. Conditional policy/evidence/execution providers apply to affected functions. Queue adds Message Queue and durable hand-off resources; HTTP adds protected adapter; GUI adds UI and effective theme. Managed external delivery adds Integrations' provider-operation contract. Help is independently composed. Under [ADR-0016](../../decisions/ADR-0016-controlled-layer-specialisation-and-composition.md) and [FAC-10](../../architecture/artefact-discovery.md#fac-10--conceptual-dependency-evidence-and-validation), reject circular functional requirements, package/inheritance edges, bootstrap or blocking chains, using the directed IAM authority model referenced in §1. Independently ready non-recursive paths never waive authority or evidence.

<a id="design-configuration"></a>

### Configuration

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

Operational settings are managed in Settings; locked values and provider references are read-only or lead to the responsible authorised host/Configuration surface. See §2 for measurable reference workload and §7 for acceptance; do not represent these targets as operational evidence.


## 6. Presentation, help and internationalisation (LOG-07)

<a id="design-presentation"></a>

### Presentation

<a id="design-presentation-embeddable-presentation"></a>

#### Embeddable presentation

Under [ADR-0009](../../decisions/ADR-0009-headless-capability-layers.md), publish the complete Logging workspace and each of its six screens as independently consumable public Vue components through the optional Nuxt presentation entry point. A host may render the workspace, render a single screen in an existing page or panel, or use the supplied default routes. Default pages compose the same public screen components; do not maintain a second implementation. Allow default page registration to be disabled independently of component availability, and disable the entire presentation part independently of the headless service and explicitly enabled API.

Once Logging is composed, ordinary component invocation must be sufficient to render a functioning screen. Logging owns its typed client, data loading, enforcement of supplied access decisions, screen state, validation, commands, navigation intent, error handling and cleanup. The host supplies its existing authenticated context, permitted scope, effective theme and locale through documented composition inputs; screen inputs select context but never confer authority. Use documented component inputs and emitted navigation or selection events, with configurable destination resolution, so embedded screens do not assume the default route hierarchy or take over the host router, layout, global navigation, theme or application shell. Resolve cross-screen navigation within the host's configured placement; when a destination is not available, omit or disable its link without disabling unrelated functions. Preserve accessibility, focus, container reflow and equivalent authorised functionality when embedded; support independent instances without leaking state or authority between scopes, and cancel instance-owned work on removal. No iframe, separate application, consumer-written Logging wrapper, store or API adapter is required.

Document public component entry points, inputs, emitted events, context and navigation configuration, page registration, disabling and minimal workspace and single-screen composition examples in root `CONTRACT.md`. Ordinary component invocation is consumption, not composition, under ADR-0012; required host wiring still counts towards the 50-line ceiling.

<a id="design-presentation-common-workspace-behaviour"></a>

#### Common workspace behaviour

Design intuitive, visually appealing and readily understandable screens: purpose, information hierarchy, available actions and navigation must be visually evident without reliance on colour or icons alone. Use a responsive operational workspace with consistent icon-led, labelled section navigation, clear headings, semantic status indicators, grouped filters and controls, and accessible record views. Prioritise task completion, legibility, discoverability and predictable interactions across devices and input methods; avoid unnecessary complexity. Use UI Library components and Theme Manager's semantic tokens under the [Presentation Standard](../../standards/presentation-standard.md), including conformance to the governing published WCAG Level AA baseline (currently WCAG 2.2), keyboard and touch operation, assistive technology, localised messages and formatting, light/dark modes and container-aware reflow. Review the published standard at release; adopt successor requirements through the governing Presentation Standard, never treat a working draft as a conformance standard. Preserve equivalent authorised functionality at desktop, tablet and mobile widths. The host controls route placement, navigation and branding and may disable the workspace without disabling the core.

All data and commands use the public [HTTP mappings](#design-http-api) through Logging's typed client. getAccess projects Authorisation decisions using verified Identity and Authentication context. Host selects the active context; Logging presents the authorised current scope label, never an unrestricted tenant/group directory. Navigation, routes, panels, fields and controls are permission-addressable. On account/session, tenant/group or authority change, cancel obsolete requests and subscriptions, clear records, filters, cursors, charts, pending downloads, cached results and command forms before loading the new scope; reject late responses from the previous context. Independently embedded instances and concurrent tabs retain isolated interaction state, never share protected browser storage or cached responses. Direct navigation and APIs remain server-authorised; no workspace grant implies record access. Open first permitted screen if Overview unavailable; refuse access if none.

Each screen presents its permitted scope, observation time, coverage and freshness where applicable. Use bounded server-side queries, stable cursor pagination, debounced filters and bounded refresh; cancel superseded requests and do not fetch hidden data. Preserve permitted filter context on navigation without putting sensitive data in URLs. Distinguish loading, empty, partial, stale, restricted, unavailable, degraded and unknown results; never present missing data as zero or success. Show actionable localised errors and retry only where safe.

Protected commands show target scope, purpose, consequences, applicable preservation constraints, required assurance and approval before submission. Use explicit confirmation for consequential changes, stable request identity and revision checks. Show pending, completed, refused, blocked, unavailable and uncertain outcomes; track authorised results with bounded refresh and allow safe reconciliation rather than blind resubmission. Recheck access before displaying results or downloading data.

<a id="design-presentation-screen-definitions"></a>

#### Screen definitions

These are default protected routes. All six screens require `logging.presentation:read` and the listed operation grants. Partial grants expose only permitted panels and actions. Each screen uses its corresponding stable [help context](#design-help-context-and-topic-coverage) and [message family](#design-internationalisation-message-coverage), equally in embedded mode.

<a id="design-presentation-overview--adminlogging"></a>

##### Overview — `/admin/logging`

| Aspect | Requirement |
|---|---|
| Purpose | Assess operational diagnostic health and identify issues requiring investigation. |
| Presentation | Scoped totals, severity distribution, time buckets/grouping, recent errors/fatal diagnostics, filtered/refused/loss counts, queue utilisation, backlog, latency, destination health and qualified coverage. Accessible chart/table, distinct readiness states and observation epoch. |
| Interaction and behaviour | Select permitted source, time range/basis, supported group/bucket; refresh or bounded visible refresh, drill down to explorer/delivery with authorised filters. Disable unavailable links. Show unknown counts and partial coverage explicitly. |
| Public operations | `getSources`, `getSummary`, `queryRecords`, `getHealth`, `getSinks`. |
| Permissions | `logging:read` for diagnostic totals and recent records; `logging.health:read` for health; `logging.delivery:read` for destination information. Source discovery uses the applicable panel's permission and purpose. |

<a id="design-presentation-diagnostic-explorer--adminloggingrecords"></a>

##### Diagnostic explorer — `/admin/logging/records`

| Aspect | Requirement |
|---|---|
| Purpose | Find and compare relevant diagnostic records within authorised scope. |
| Presentation | Paginated records with permitted occurrence/receipt time, severity, source, code and definition meaning, category, operation, origin and qualified lifecycle/delivery state. Responsive table, sortable supported columns, scoped filter controls and active filter summary. |
| Interaction and behaviour | Exact filters for source, code, operation, reference, correlation, trace/span, lifecycle, destination, severity, category and origin; select time basis/range and supported stable sorting. Cursor navigation, clear/reset filters, preserve permitted context. Inspect source definitions, open record detail and follow authorised related records. |
| Public operations | `getSources`, `getSourceDefinitions`, `queryRecords`, `getRecord`. |
| Permissions | `logging:read`; delivery and policy details require their corresponding read permissions where applicable. |

<a id="design-presentation-record-detail--adminloggingrecordsid"></a>

##### Record detail — `/admin/logging/records/:id`

| Aspect | Requirement |
|---|---|
| Purpose | Understand a diagnostic's origin, meaning, handling and qualified outcome. |
| Presentation | Permitted structured fields, source definition/version, producer and initiating actor provenance where authorised, resource/correlation/trace references, occurrence/receipt/commit times and quality, policy references, persistence, attempts, lifecycle and import provenance. Label histories, gaps, transformations and restriction state. |
| Interaction and behaviour | Return to the preserved explorer context, navigate to related permitted records, inspect destination and policy projections, and open applicable data-management or delivery actions with the record selected. Restricted or erased content is not reconstructed. |
| Public operations | `getRecord`, `getSourceDefinitions`, `queryRecords`, `queryDelivery`, `getPolicy`; lifecycle history through the permitted record projection. |
| Permissions | `logging:read`; `logging.delivery:read` and `logging.policy:read` for protected delivery and policy projections; relevant command grants for linked actions. |

<a id="design-presentation-delivery-and-destinations--adminloggingdelivery"></a>

##### Delivery and destinations — `/admin/logging/delivery`

| Aspect | Requirement |
|---|---|
| Purpose | Diagnose destination failures and manage safe delivery recovery. |
| Presentation | Permitted destination status, backlog, attempts, acknowledgement evidence, failure and uncertainty codes, retry eligibility and observation coverage. Distinguish stored diagnostics from delivered diagnostics. |
| Interaction and behaviour | Filter by destination, source, time and outcome; inspect attempts and record links. Check approved destination, retry known eligible non-delivery or reconcile uncertainty, with revision, confirmation, assurance and current policy. Track qualified operation state and cancel eligible future work. Never imply successful delivery from acceptance or check. |
| Public operations | `getSinks`, `queryDelivery`, `getHealth` where authorised, `getRecord`, `checkDestination`, `retryDelivery`, `reconcileDelivery`, `getOperation`, `cancelOperation`. |
| Permissions | `logging.delivery:read`; `logging.health:read` for health, `logging:read` for record links; `logging.delivery:check`, `logging.delivery:retry`, `logging.delivery:reconcile` for commands; `logging.operations:read` and underlying authority for status, `logging.operations:cancel` plus underlying authority for cancellation. |

<a id="design-presentation-settings--adminloggingsettings"></a>

##### Settings — `/admin/logging/settings`

| Aspect | Requirement |
|---|---|
| Purpose | Understand and request authorised changes to effective Logging settings. |
| Presentation | The named [configuration settings](#design-configuration), permitted effective/inherited values, scope, authority, revision, constraints and activation status. Distinguish read-only settings, dynamic changes and restart/migration requirements. Never display secrets or private key material. |
| Interaction and behaviour | Select scope, inspect effective/inherited values and constraints, edit eligible values with typed controls and validation, review expected revision and approval. Show policy-owner disposition and activation/restart; retain valid effective revision until activation. For approved protection change show migration progress, run bounded authorised migration or cancel remaining work. Host-owned settings are read-only or link to the authorised surface. |
| Public operations | `getPolicy`, `updatePolicy`, `getOperation`, `runProtectionMigration`, `cancelOperation` where eligible. |
| Permissions | `logging.policy:read`; `logging.policy:change` for changes; `logging.protection:rotate` for approved migration; `logging.operations:read` and underlying authority for status, `logging.operations:cancel` plus underlying authority for cancellation. |

<a id="design-presentation-data-management--adminloggingdata-management"></a>

##### Data management — `/admin/logging/data-management`

| Aspect | Requirement |
|---|---|
| Purpose | Perform governed data portability and lifecycle operations. |
| Presentation | Permitted export criteria and formats, archive selection and validation results, import counts and provenance, retention and preservation status, restriction and erasure outcomes, provider-rights actions and scoped operation history. |
| Interaction and behaviour | Select scope, fields, query and purpose; request export, track readiness, retrieve before expiry or withdraw future release. Upload archive with approved mapping/approval; show validation, counts and refusals. Inspect preservation/revision before restriction, release, erasure or provider rights. Run bounded retention/recovery, monitor progress and cancel eligible work. No committed effect is reversed. |
| Public operations | `queryRecords`, `getRecord`, `getPolicy`, `exportRecords`, `getExport`, `withdrawExport`, `importArchive`, `getImport`, `runRetention`, `runRecovery`, `restrictRecord`, `releaseRestriction`, `eraseRecord`, `applyProviderRights`, `queryOperations`, `getOperation`, `cancelOperation`. |
| Permissions | At least one applicable data-management permission; expose each operation only with its [public operation grant](#design-public-interfaces). `logging:read` and `logging.policy:read` govern record and policy projections. `logging.operations:read` and underlying authority govern operation history and status. |

<a id="design-presentation-contextual-presentation-and-host-placement"></a>

#### Contextual presentation and host placement

Publish the same stable context identifiers on default and embedded screens through public UI markers/slots. The host independently composes Help's single global top-right toolbar entry and optional local context controls. Logging neither invokes Help nor maintains its viewer or context resolver. Without Help, omit the controls; all labels, corrections and Logging workflows remain usable. Apply [help](#design-help) and [internationalisation](#design-internationalisation) independently of optional GUI enablement.

<a id="design-help"></a>

### Native help

Apply [ADR-0011](../../decisions/ADR-0011-content-rich-text-help-and-internationalisation.md), the [Presentation Standard](../../standards/presentation-standard.md) and [Composition Standard](../../standards/composition-standard.md#public-resource-contributions). Native resources belong to Logging, ship with compatible releases and are discovered from explicitly composed packages through the public contribution envelope. Root CONTRACT.md documents resource entry points, schemas, namespaces, compatibility, context/message identifiers and minimal composition. No consumer-written copying, individual registration or resource database. Headless processing does not load presentation or translation machinery. Developer and maintainer documentation remains in root `docs/`, not live help.

Maintain native user help, metadata and variants in root `help/`. Supply operational, administrative and investigator guidance for screens, fields, actions, states, errors and workflows; stable `logging.*` context IDs independent of routes/language. Explain prerequisites, permission/assurance, coverage limits, safe recovery and irreversible effects. Supply en-GB initially with compatible approved translations, identical identities and visibility. Source code meanings belong to producers. Developer/maintainer documentation remains in `docs/`; root CONTRACT.md alone enables installation, resource/port binding, definition contribution, all operations/permissions/errors, schema/configuration, modes, failure/limits, migration, producer and consumer examples, optional embedding. Logging maintains these with each release, not host or Help.

[Help](../../presentation/help/presentation-record.md) alone supplies discovery, validation, resolution, navigation and presentation. Logging provides content and stable context references via neutral UI markers; the host independently composes Help's controls. No Logging dependency on Help, no help engine, viewer, renderer, help index, help search, mapping registry or independent help preferences. Default and embedded screens expose identical keys. Help resolves compatible content under host locale/fallback and current server access; public client bundles and metadata must not expose restricted help. Without Help omit unavailable affordances and preserve Logging functionality. Native help does not require Publisher; independently managed supplementary publications are outside Logging's scope.

<a id="design-help-context-and-topic-coverage"></a>

#### Context and topic coverage

All topics use `en-GB` and compatible approved variants, with corresponding screen, field or action access and safe contribution rules.

| Context / topic | Required coverage |
|---|---|
| `logging.overview` | Severity versus health, scoped grouping and buckets, filtered/refused/loss, latency, backlog, qualified coverage and drill-down |
| `logging.explorer` | Structured filters, definitions, time basis, sort/pagination, correlation/trace, origin and incomplete results |
| `logging.record` | Source and provider provenance, time evidence, persistence, lifecycle, correlation, protected fields and related records |
| `logging.delivery` | Destination status and check, acknowledgements, backlog, uncertainty, retry/reconciliation and cancellation |
| `logging.settings` | Named settings, defaults/limits, scope/precedence, authority, revision conflict, activation/restart and approved protection migration |
| `logging.data-management` | Export/import/withdrawal, approved mapping, retention/holds, restriction/release, erasure, provider rights, recovery, cancellation and operation history |

Every complex field, action, state, error and workflow needing assistance has a stable subordinate `logging.*` context reference and associated topic. Apply screen/field/action visibility, compatible release range and approved metadata; publish task instructions, prerequisites, limitations, qualified outcomes and safe corrective actions. Essential instructions and error correction remain visible without Help. Publicly distributed resources contain only publicly releasable material; protect restricted topics and their metadata through approved private distribution or protected server delivery. No duplicate Help engine or runtime translation dependency.

<a id="design-internationalisation"></a>

### Internationalisation

Maintain root `i18n/` with version-compatible namespaced interface message catalogues and translations. Apply the common contribution requirements in [composition](#design-composition-declarative-composition-and-dependency-direction) and ADR-0011; the host assembles messages from selected resources. All Logging-owned human-readable interface wording must resolve through its namespaced message catalogue rather than be hard-coded in Vue templates, presentation logic or domain logic. Publish a complete initial `en-GB` catalogue and allow additional BCP 47 language variants without changing component or domain logic. Shared UI primitives retain ownership of their own wording. Keep stable domain codes, identifiers and source diagnostic facts distinct from display text; localise approved labels and message references, not the underlying values. Include navigation, headings, descriptions, field labels, hints, placeholders, tooltips, filters, table headings, chart labels, actions, confirmations, validation, errors, corrections, empty/loading/partial/stale/unavailable states, status and severity labels, accessible names, instructions and assistive-technology announcements. Map all Logging error definitions to stable message keys and approved parameters and correction references where applicable. Do not construct translated sentences by concatenating fragments or expose raw provider error text.

Use effective host BCP 47 locale and deterministic fallback (exact locale, approved parent, en-GB). Clock formats time with explicit effective zone and unambiguous UTC option; locale-aware numbers, units, pluralisation, sorting, direction and accessible wording. No currencies/business localisation. Source facts, codes, opaque references, stored timestamps, archives and machine interfaces never translate or reformat authoritative values; display authorised source message keys where contributed, otherwise code and qualified unavailable meaning. Content translations belong to source; Localisation may assist authorised review, never runtime dependency. Validate keys, parameters and overrides; reject collisions. Support text expansion/right-to-left independently of Help/Publisher.

<a id="design-internationalisation-message-coverage"></a>

#### Message coverage

All families use approved, bounded named typed parameters, validated before resolution; provide `en-GB`, compatible variants, accessible formatting and deterministic fallback. Error keys permit only independently approved correction or field references, never raw data.

| Message key / key family | Usage and coverage |
|---|---|
| `logging.error.<CODE>` | Every exact stable source code in [error catalogue](#design-error-catalogue) |
| `logging.common.*` | Shared workspace navigation, controls, status, severity, validation, empty/loading/partial/stale/unknown states and assistive announcements |
| `logging.overview.*` | Navigation/title, summary/grouping/buckets, charts/tables, time/source filters, coverage/health/latency, refresh and drill-down |
| `logging.explorer.*` | Navigation/title, definition meaning, filters, trace/correlation, sorting, pagination, links and qualified results |
| `logging.record.*` | Title, detail groups, field labels, time quality, lifecycle and delivery history, restricted/erased states and related-record actions |
| `logging.delivery.*` | Destination/attempt labels, check/retry/reconcile/cancel actions, confirmations and qualified outcomes |
| `logging.settings.*` | Navigation/title, configuration groups, field labels and hints, constraints, validation, revision and activation labels, change review and confirmation |
| `logging.data-management.*` | Export/import/withdrawal/mapping, progress/counts, retention, restriction/release, erasure, rights, recovery/cancellation, warnings and outcomes |

Define actual stable keys and parameter contracts in the published resource definition; key families require complete verifiable coverage, not dynamic string concatenation. Native help language variants are separately governed by [help](#design-help). Shared UI owns its own messages. The source owns wording, translations and adoption; Localisation may assist without becoming a runtime requirement.

## 7. Acceptance criteria

These conditions apply under the [development protocol](../../../CONTRIBUTING.md#four-acceptance-gates).

<a id="design-acceptance-criteria"></a>

### Acceptance criteria

Apply the [four acceptance gates](../../../CONTRIBUTING.md#four-acceptance-gates). G1 assesses CDC-01–38 across the complete specification set. G2 requires complete code and prepared verification, not executed test claims. G3 precedes reference or operational integration; G4 establishes acceptance of the actual selected host.

<a id="design-acceptance-criteria-g2--implementation-completion"></a>

#### G2 — Implementation completion

| Scope | Acceptance condition |
|---|---|
| §§1–3 | Complete all 33 application operations, relay and task handlers, owned logical models, migrations, lifecycle effects, 53 error definitions, producer/diagnostic/Audit/event declarations and transport mappings. No placeholder, competing normaliser or invented provider. |
| §§4–5 | Complete scoped IAM, evidence, procedure, protection, configuration, resource requirements, health, provider bindings, readiness and recovery. Publish canonical schemas/definitions, storage register, actual dependencies, public declarations and independently sufficient root CONTRACT.md; no private access or reusable host logic. |
| §6 | Implement workspace and six public screens when presentation selected; native help, complete en-GB messages, compatible contribution, permissions, embedding and default routes. |
| Verification preparation | Trace requirements to implementation and reproducible independent-consumer, contract, real-provider, failure, security, workload and presentation checks. G2 is completion, not executed acceptance evidence. |

<a id="design-acceptance-criteria-g3--independent-artefact-acceptance"></a>

#### G3 — Independent artefact acceptance

| Outcome | Acceptance condition |
|---|---|
| Real intake (§2, §3) | Actual source operations, including background producers, contribute definitions and submit minimised diagnostics. Refuse missing/retired definitions, malformed/oversized values, forged source, association or scope, policy/assurance denial; batch order and item outcomes preserved, filtering distinct from loss. Demonstrate bounded synchronous hand-off, explicit durable confirmation and producer-only receipt recovery. |
| Persistence, identity and replay (§2) | Real PostgreSQL 18, scoped owner identities and schema, secure UUIDv4 allocation/collision and validation; committed state survives restart. Identical identity/content yields known outcome, conflicting reuse refused. Expired receipt, restored state, disposed record and unknown eligibility cannot cause reacceptance; no ephemeral durable substitute. Prove safe concurrent replicas, fencing, atomic committed outbox and qualified uncertain writes. |
| Investigation and reporting (§2, §3) | Structured filters, sort/tie-break, time basis, cursor binding/expiry, permitted source/definition discovery, correlation, groups and UTC buckets produce exact authorised counts on known data; no double-counted attempts, unknown as zero, protected-field inference or stale cached disclosure. Compare derived summaries and exports to authorised projections; verify invalidation, omitted coverage and cache failure. |
| Delivery and external interoperability (§2, §5) | Local JSON-lines hand-off distinct from storage. Managed external HTTPS via approved Integrations contract when selected: capability check, scoped projection, stable delivery ID, acknowledgement level, failure/circuit/retry/exhaustion and unknown effects; stalled sink cannot stall others. Reject unapproved endpoints and unsupported rights/acknowledgement; no blind retry or false provider compliance. |
| Temporal and capacity (§2, §5) | Verify source versus individual lifecycle/provider observations, Clock operations, infrastructure evidence validity/age/error, replay/future skew, time correction, loss of qualified time and blocked protected effects. Meet §2 reference workload (100/s for 15 min, 500/s burst, one million retained records, p95/p99 and backlog recovery limits); prove bounded queue/bytes, fair shares, resource limits, 30-second outage and shutdown. Report observed loss/coverage and actual measurements. |
| Mode equivalence (§3, §5) | Direct headless minimum needs no HTTP, broker, Nuxt or Vue. Verify HTTP and optional source-owned queue outbox and transport custody/recovery where enabled; broker receipt is not diagnostic commitment. No consumer transport logic or recursive diagnostics. Absent/incompatible required providers refuse affected operations. |
| Multi-account, multi-tenant operation (§2, §4–6) | Use two separate installations; two tenants with parent/child relationship, separate sibling groups, a personal group, public tenant resource, guest activity and installation-only diagnostic producer. Exercise one principal with multiple memberships and separate roles, concurrent sessions and independent service producers. Verify every stored scope and provenance, separate policy inheritance, denied forged/default scope, creator departure, suspension, membership revocation, reparenting and tenant recovery/closure. No implicit ownership transfer, upward/sibling/platform access, public read, cross-installation storage or identifier-based inference. Explicit scoped sharing/descendant reads disclose only permitted fields; independent authorised export is not vetoed by a former creator. Exercise identical IDs in separate partitions, racing commands, session/scope switches and late responses, concurrent query limits, noisy-tenant isolation and lawful closure/retention/restore; no disclosure, interference or stale privilege. |
| Authority and privacy (§4) | Verify tenant/group/source/record/field isolation, explicit descendant-only grants, revocation, service vs human standing and delegated scope, AAL2/phishing resistance/recency, procedures and risk-tier evidence. Denied typed, HTTP, task and relay calls cannot bypass controls. Exercise hostile input, minimisation, retention/region, confidentiality, integrity, key compromise/rotation and restore; no secret, raw exception, protected existence or undisclosed personal data in public output. |
| Accountable evidence and self-diagnostics (§4) | Actual protected reads, decisions, changes, export/import, lifecycle, recovery, destination and protection operations emit applicable versioned Audit assertions with distinct intended/terminal identity and qualified custody/outcome. Missing required custody blocks affected effect/release; durable pending is only approved, recoverable and qualified. Exercise every Logging-owned diagnostic and committed event type with correct trigger, bounded attributes and scope; during store/dependency failure use independent emergency observations without recursion or fabricated Audit. |
| Lifecycle and archives (§2–4) | Exercise restriction/release, hold versus disposal, erasure, rights, retention, protection migration, recovery and cancellation races. Demonstrate partial/uncertain effects, not reversal of committed work. CSV/JSON and signed/protected archive round-trip, cutoff, provenance, approved mapping, staging and limits; reject tampering, cross-scope, conflicting duplicates and resurrection. Withdrawal/revocation during export stops further release; verify staging disposal and no imported live delivery. |
| Configuration, scheduling and evolution (§2, §5) | Validate each named setting's type/range/default, required policy, scope, precedence, revision and activation; failed/stale changes cannot replace authorised state. Demonstrate named tasks, recurrence, missed/overlapping executions, deadline/checkpoints, cancellation, recovery, authority and idempotent occurrences. Compatible upgrades, mixed-version supported records/archives, non-destructive migrations and recovery retain guarantees. |
| Contract and composition (§3, §5) | Each operation, error, permission, schema, resource and supporting port functional and semantically consistent with published contract; exercise each result family and applicable transport mapping. Verify Error Normalisation, safe RFC 9457 response and no raw provider text; 202 is not durable commitment. Independent consumer uses root CONTRACT.md alone; one composition call, ≤50 lines of complete Logging-specific wiring, no private-store access or reusable host logic. |
| Presentation and resources (§6) | Complete authorised journeys across six screens: overview investigation, explorer/detail and definitions, delivery check/recovery, settings/protection, archive/rights/cancellation. Validate loading/empty/partial/stale/unknown, safe validation, confirmation, progress, filters and navigation. Default and individually embedded components preserve equivalent functionality, focus, isolation, cleanup and permissions; disabled presentation leaves headless service unchanged. Verify WCAG 2.2 AA with automated and manual evaluation and owner visual/usability acceptance. Native context/help and complete en-GB/approved variants, parameter/fallback, responsive light/dark/RTL, no restricted resource leakage or Help/Localisation/Publisher dependency. |

Use actual conforming operational providers and an independent consumer before integration. Test-only fixtures cannot prove operational acceptance.

<a id="design-acceptance-criteria-g4--integrated-application-acceptance"></a>

#### G4 — Integrated application acceptance

| Outcome | Acceptance condition |
|---|---|
| Accepted composition | G3 accepted first; identify exact accepted host/dependency revisions and real resources. Select Logging once through public declarations, validate selected graph, lifecycle, bindings, collisions and resource registration; measure ADR-0012 budget. |
| Installation and scope isolation | Verify actual selected host resolves public/guest, personal, organisational, tenant and installation contexts from authoritative source and IAM facts. Show separate installations, independently scoped provider resources and protected Domain 2/3 access; Domain 1 emergency recovery remains independent and reveals no diagnostic record. Exercise active context changes, revocation, explicit delegation and closure against real integrated providers. |
| Real end-to-end use | Exercise actual contributing artefacts, including protected/background operations, from intake through qualified persistence, investigation and authorised reporting/export; independent Audit custody, Observability and transport facts remain distinct. Verify IAM, time, policy, optional queue/scheduler/Integrations and provider failures without recursive or bypass paths. |
| Host operation | Demonstrate selected default/embedded workflows, host navigation, scope/session changes/revocation, theme, Help contribution and localisation, disabled modes, real restart/recovery, saturation, concurrency and compatible upgrades. Record actual coverage, measurements and exact revisions. |

Production readiness and release are separate. Record gate evidence and justified Not Applicable dispositions in the owning PR or acceptance record.

### Content Security producer composition

Content Security registers the exact version-1 diagnostic codes from its design through Logging's public DiagnosticDefinition/DiagnosticInput/LoggingService submission and receipt contract. Bind the actual scoped producer identity and current approved retention/disclosure/preservation references at composition; no consumer-supplied unverified authority. Use info for job-started/job-finished, warn for job-retried/job-expired/capacity-limited/coverage-incomplete/provider-timeout/delivery-delayed/stale-evidence, error for dependency-failed/persistence-failed/reconciliation-failed/disposition-uncertain/unexpected-failure, fatal for integrity-violation/detector-compromised/unauthorised-disclosure. Map source warning to warn and critical to fatal; do not change source error severity. Only registered operation and enumerated state/error tokens and bounded durationMs/count attributes; scope and correlation use existing validated context/opaque reference fields, detector version only if admitted as a declared bounded token. No raw material, digest, filename, URL, provider text or identity inference. Pending/filtered never prove committed custody; unknown receipt reconciles by eventId; unavailable sink signals degraded non-recursive diagnostics and never undoes committed content evidence or replaces Audit.
