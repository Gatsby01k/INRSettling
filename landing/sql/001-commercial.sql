BEGIN;
CREATE SCHEMA IF NOT EXISTS commercial;
REVOKE ALL ON SCHEMA commercial FROM PUBLIC;

CREATE TABLE IF NOT EXISTS commercial.opportunity (
  id uuid PRIMARY KEY,
  fingerprint text NOT NULL CHECK (length(fingerprint) = 64),
  payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object'),
  review text NOT NULL CHECK (review IN ('standard', 'enhanced')),
  notice_version text NOT NULL,
  stage text NOT NULL DEFAULT 'new' CHECK (stage IN ('new', 'reviewing', 'qualified', 'accepted', 'active', 'declined')),
  integration text NOT NULL DEFAULT 'unassessed' CHECK (integration IN ('unassessed', 'scoped', 'sandbox', 'ready')),
  introduction text NOT NULL DEFAULT 'none' CHECK (introduction IN ('none', 'considering', 'introduced', 'withdrawn')),
  next_action text NOT NULL DEFAULT 'Review the requested activity and operating entities',
  due_on date,
  evidence text NOT NULL DEFAULT '',
  completed_count integer NOT NULL DEFAULT 0 CHECK (completed_count >= 0),
  revenue_minor bigint NOT NULL DEFAULT 0 CHECK (revenue_minor >= 0),
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS opportunity_queue ON commercial.opportunity(stage, due_on, created_at DESC);
CREATE INDEX IF NOT EXISTS opportunity_expiry ON commercial.opportunity(updated_at) WHERE stage IN ('new', 'declined');

CREATE TABLE IF NOT EXISTS commercial.event (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  opportunity_id uuid NOT NULL REFERENCES commercial.opportunity(id) ON DELETE CASCADE,
  actor text NOT NULL,
  action text NOT NULL,
  changes jsonb NOT NULL DEFAULT '{}'::jsonb,
  recorded_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS event_opportunity ON commercial.event(opportunity_id, id DESC);

CREATE TABLE IF NOT EXISTS commercial.rate_window (
  bucket bigint NOT NULL,
  source_key text NOT NULL,
  count integer NOT NULL CHECK (count > 0),
  PRIMARY KEY (bucket, source_key)
);

CREATE TABLE IF NOT EXISTS commercial.session (
  digest text PRIMARY KEY CHECK (length(digest) = 64),
  actor text NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS session_expiry ON commercial.session(expires_at);
COMMIT;
