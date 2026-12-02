-- Ecaakit Resolvo database schema (PostgreSQL / Neon).
-- Safe to run repeatedly: every object is created only if it does not exist.

CREATE TABLE IF NOT EXISTS agents (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash text NOT NULL,
  full_name     text NOT NULL,
  role          text NOT NULL DEFAULT 'Agent'  CHECK (role IN ('Agent', 'Supervisor', 'Admin')),
  status        text NOT NULL DEFAULT 'online' CHECK (status IN ('online', 'away')),
  shift         text NOT NULL DEFAULT 'Day'    CHECK (shift IN ('Day', 'Evening', 'Night')),
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS customers (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name      text NOT NULL,
  email          text NOT NULL,
  phone          text NOT NULL,
  masked_account text NOT NULL,
  date_of_birth  date NOT NULL,
  card_last4     char(4) NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tickets (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_ref        text NOT NULL UNIQUE,
  customer_id       uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  assigned_agent_id uuid REFERENCES agents(id) ON DELETE SET NULL,
  subject           text NOT NULL,
  category          text NOT NULL CHECK (category IN ('Cards', 'Transfers', 'Loans', 'Fraud', 'Account', 'Online Banking')),
  channel           text NOT NULL CHECK (channel IN ('email', 'chat', 'phone', 'whatsapp')),
  status            text NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Pending', 'Resolved', 'Escalated')),
  priority          text NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
  is_verified       boolean NOT NULL DEFAULT false,
  created_at        timestamptz NOT NULL DEFAULT now(),
  first_response_at timestamptz,
  resolved_at       timestamptz
);

-- sender_type 'system' records timeline events (verification passed, card blocked, assigned…).
CREATE TABLE IF NOT EXISTS messages (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id      uuid NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  sender_type    text NOT NULL CHECK (sender_type IN ('customer', 'agent', 'system')),
  agent_id       uuid REFERENCES agents(id) ON DELETE SET NULL,
  body           text NOT NULL,
  is_ai_assisted boolean NOT NULL DEFAULT false,
  seen           boolean NOT NULL DEFAULT false,
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS internal_notes (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id  uuid NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  agent_id   uuid REFERENCES agents(id) ON DELETE SET NULL,
  body       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS verification_logs (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id  uuid NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  agent_id   uuid REFERENCES agents(id) ON DELETE SET NULL,
  check_type text NOT NULL CHECK (check_type IN ('dob', 'card_last4', 'otp')),
  passed     boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS articles (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title       text NOT NULL UNIQUE,
  category    text NOT NULL CHECK (category IN ('Cards', 'Transfers', 'Loans', 'Fraud', 'Account', 'Online Banking')),
  body        text NOT NULL,
  views       integer NOT NULL DEFAULT 0,
  helpful_yes integer NOT NULL DEFAULT 0,
  helpful_no  integer NOT NULL DEFAULT 0
);

-- category NULL = general reply usable on any ticket.
CREATE TABLE IF NOT EXISTS quick_replies (
  id       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title    text NOT NULL UNIQUE,
  category text CHECK (category IN ('Cards', 'Transfers', 'Loans', 'Fraud', 'Account', 'Online Banking')),
  body     text NOT NULL
);

CREATE TABLE IF NOT EXISTS feedback (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id  uuid NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  rating     smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment    text,
  sentiment  text NOT NULL CHECK (sentiment IN ('positive', 'neutral', 'negative')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- action stays NULL until the agent inserts, edits or discards the suggestion.
CREATE TABLE IF NOT EXISTS ai_suggestions (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id       uuid NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  agent_id        uuid REFERENCES agents(id) ON DELETE SET NULL,
  tone            text NOT NULL DEFAULT 'empathetic',
  suggestion_text text NOT NULL,
  action          text CHECK (action IN ('inserted', 'edited', 'discarded')),
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS tickets_status_idx         ON tickets (status);
CREATE INDEX IF NOT EXISTS tickets_category_idx       ON tickets (category);
CREATE INDEX IF NOT EXISTS tickets_priority_idx       ON tickets (priority);
CREATE INDEX IF NOT EXISTS tickets_customer_idx       ON tickets (customer_id);
CREATE INDEX IF NOT EXISTS tickets_agent_idx          ON tickets (assigned_agent_id);
CREATE INDEX IF NOT EXISTS tickets_created_idx        ON tickets (created_at DESC);
CREATE INDEX IF NOT EXISTS tickets_resolved_idx       ON tickets (resolved_at) WHERE resolved_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS messages_ticket_idx        ON messages (ticket_id, created_at);
CREATE INDEX IF NOT EXISTS messages_agent_idx         ON messages (agent_id) WHERE agent_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS notes_ticket_idx           ON internal_notes (ticket_id, created_at);
CREATE INDEX IF NOT EXISTS verification_ticket_idx    ON verification_logs (ticket_id, created_at);
CREATE INDEX IF NOT EXISTS articles_category_idx      ON articles (category);
CREATE INDEX IF NOT EXISTS feedback_ticket_idx        ON feedback (ticket_id);
CREATE INDEX IF NOT EXISTS feedback_created_idx       ON feedback (created_at DESC);
CREATE INDEX IF NOT EXISTS ai_suggestions_ticket_idx  ON ai_suggestions (ticket_id);
CREATE INDEX IF NOT EXISTS ai_suggestions_agent_idx   ON ai_suggestions (agent_id);
