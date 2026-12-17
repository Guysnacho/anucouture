-- The shop's mail. This is the durable copy: Resend only keeps mail for 30 days.
-- Attachments and original .eml files live in the private MAIL bucket.
CREATE TABLE emails (
  id            TEXT PRIMARY KEY,
  resend_id     TEXT UNIQUE,                 -- NULL only while an outgoing email is being sent
  direction     TEXT NOT NULL CHECK (direction IN ('in', 'out')),
  mailbox       TEXT NOT NULL,               -- our address: recipient (in) or sender (out)
  thread_id     TEXT NOT NULL,
  message_id    TEXT,                        -- RFC Message-ID, used to thread replies
  refs          TEXT,                        -- RFC References header
  from_address  TEXT NOT NULL,
  from_name     TEXT NOT NULL DEFAULT '',
  to_json       TEXT NOT NULL DEFAULT '[]',
  cc_json       TEXT NOT NULL DEFAULT '[]',
  reply_to_json TEXT NOT NULL DEFAULT '[]',
  subject       TEXT NOT NULL DEFAULT '',
  text_body     TEXT,
  html_body     TEXT,
  truncated     INTEGER NOT NULL DEFAULT 0 CHECK (truncated IN (0, 1)),
  suspicious    INTEGER NOT NULL DEFAULT 0 CHECK (suspicious IN (0, 1)),  -- failed DMARC
  raw_key       TEXT,
  status        TEXT,                        -- delivery status, outgoing only
  read_at       TEXT,
  created_at    TEXT NOT NULL
);
CREATE INDEX idx_emails_list ON emails (direction, mailbox, created_at DESC);
CREATE INDEX idx_emails_thread ON emails (thread_id, created_at);
CREATE INDEX idx_emails_message_id ON emails (message_id);

CREATE TABLE email_attachments (
  id           TEXT PRIMARY KEY,
  email_id     TEXT NOT NULL REFERENCES emails (id) ON DELETE CASCADE,
  filename     TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size         INTEGER NOT NULL,
  content_id   TEXT,                         -- set for inline images
  r2_key       TEXT NOT NULL
);
CREATE INDEX idx_email_attachments_email ON email_attachments (email_id);

-- Deleted here but still held by Resend: never import these again.
CREATE TABLE deleted_emails (resend_id TEXT PRIMARY KEY);

CREATE TABLE dmarc_reports (
  org         TEXT NOT NULL,
  report_id   TEXT NOT NULL,
  email_id    TEXT NOT NULL REFERENCES emails (id) ON DELETE CASCADE,
  report_json TEXT NOT NULL,
  end_ms      INTEGER NOT NULL,
  PRIMARY KEY (org, report_id)
);
