-- Run once with the scoped nl_logging_migration identity, not the runtime identity.
BEGIN;
SET LOCAL search_path TO logging, pg_catalog;
CREATE TABLE IF NOT EXISTS schema_version (singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton), version integer NOT NULL);
INSERT INTO schema_version VALUES(true,1) ON CONFLICT DO NOTHING;
DO $$ BEGIN IF (SELECT version FROM schema_version WHERE singleton) <> 1 THEN RAISE EXCEPTION 'Unsupported logging schema'; END IF; END $$;
CREATE TABLE IF NOT EXISTS logging_diagnostics (
 tenant text NOT NULL, source text NOT NULL, record text NOT NULL, receipt bigint NOT NULL,
 payload text NOT NULL CHECK(jsonb_typeof(payload::jsonb)='object'),
 delivery text NOT NULL CHECK(jsonb_typeof(delivery::jsonb)='array'), PRIMARY KEY(tenant,source,record));
CREATE INDEX IF NOT EXISTS logging_diagnostics_expiry ON logging_diagnostics(receipt);
CREATE INDEX IF NOT EXISTS logging_diagnostics_scope_receipt ON logging_diagnostics(tenant,source,receipt,record);
CREATE TABLE IF NOT EXISTS logging_lifecycle (
 tenant text NOT NULL, source text NOT NULL, record text NOT NULL, state text NOT NULL CHECK(state IN ('restricted','erased')),
 retirement_version text NOT NULL, PRIMARY KEY(tenant,source,record));
CREATE TABLE IF NOT EXISTS logging_requests (
 tenant text NOT NULL, source text NOT NULL, request text NOT NULL, fingerprint text NOT NULL CHECK(jsonb_typeof(fingerprint::jsonb)='array'),
 retirement_version text NOT NULL, PRIMARY KEY(tenant,source,request));
CREATE TABLE IF NOT EXISTS logging_delivery_recovery (
 tenant text NOT NULL, source text NOT NULL, request text NOT NULL, record text NOT NULL, destination text NOT NULL,
 mode text NOT NULL CHECK(mode IN ('retry','reconcile')), subject text NOT NULL, approval text NOT NULL,
 state text NOT NULL CHECK(state IN ('pending','delivered','refused','uncertain')), evidence text, stamp text NOT NULL,
 retirement_version text NOT NULL, PRIMARY KEY(tenant,source,request));
CREATE INDEX IF NOT EXISTS logging_recovery_target ON logging_delivery_recovery(tenant,source,record,destination,state);
CREATE TABLE IF NOT EXISTS logging_sink_state (
 tenant text NOT NULL, source text NOT NULL, destination text NOT NULL, state text NOT NULL CHECK(state IN ('ready','degraded')),
 observed_at text NOT NULL, retirement_version text NOT NULL, PRIMARY KEY(tenant,source,destination));
CREATE TABLE IF NOT EXISTS logging_outbox (
 seq bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, id text NOT NULL UNIQUE, payload text NOT NULL CHECK(jsonb_typeof(payload::jsonb)='object'),
 acknowledged integer NOT NULL DEFAULT 0 CHECK(acknowledged IN (0,1)), acknowledged_at bigint);
CREATE INDEX IF NOT EXISTS logging_outbox_pending ON logging_outbox(acknowledged,seq);
CREATE INDEX IF NOT EXISTS logging_outbox_ack ON logging_outbox(acknowledged,acknowledged_at,id);
DO $$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['logging_diagnostics','logging_lifecycle','logging_requests','logging_delivery_recovery','logging_sink_state'] LOOP
  EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',t);
  EXECUTE format('DROP POLICY IF EXISTS logging_runtime ON %I',t);
  EXECUTE format('CREATE POLICY logging_runtime ON %I TO nl_logging_runtime USING (current_setting(''logging.scope'',true)=''owner'' OR (current_setting(''logging.scope'',true)=''tenant'' AND tenant=current_setting(''logging.tenant'',true)))',t);
  EXECUTE format('REVOKE ALL ON %I FROM PUBLIC',t);
  EXECUTE format('GRANT SELECT,INSERT,UPDATE,DELETE ON %I TO nl_logging_runtime',t);
 END LOOP;
END $$;
ALTER TABLE logging_outbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE logging_outbox FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS logging_runtime ON logging_outbox;
CREATE POLICY logging_runtime ON logging_outbox TO nl_logging_runtime USING (current_setting('logging.scope',true)='owner');
REVOKE ALL ON logging_outbox FROM PUBLIC;
GRANT SELECT,INSERT,UPDATE,DELETE ON logging_outbox TO nl_logging_runtime;
GRANT USAGE ON SEQUENCE logging_outbox_seq_seq TO nl_logging_runtime;
GRANT SELECT ON schema_version TO nl_logging_runtime;
COMMIT;
