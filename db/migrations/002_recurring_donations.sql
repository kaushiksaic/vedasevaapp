-- Monthly auto-pay donations (Razorpay Subscriptions).
-- Safe to run more than once. Run in pgAdmin (Query Tool) on an existing database;
-- db/schema.sql already includes these statements for fresh installs.

BEGIN;

-- ---------------------------------------------------------------------------
-- Razorpay plans, one per (key mode, amount). Plans are fixed-amount, so a plan
-- is created the first time someone picks that monthly amount and reused after.
-- Test-mode and live-mode plans are separate objects in Razorpay.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS razorpay_plans (
  key_mode      TEXT        NOT NULL CHECK (key_mode IN ('test', 'live')),
  amount_paise  BIGINT      NOT NULL CHECK (amount_paise >= 100),
  plan_id       TEXT        NOT NULL UNIQUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (key_mode, amount_paise)
);

-- ---------------------------------------------------------------------------
-- Recurring donations: one row per monthly commitment (Razorpay subscription).
-- Every successful monthly debit is also written to `donations` as a normal
-- paid row linked through recurring_donation_id.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS recurring_donations (
  id                        BIGSERIAL PRIMARY KEY,
  public_id                 UUID        NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  donor_name                TEXT        NOT NULL CHECK (char_length(donor_name) BETWEEN 2 AND 120),
  date_of_birth             DATE,
  city                      TEXT        NOT NULL CHECK (char_length(city) BETWEEN 2 AND 80),
  gothram                   TEXT        CHECK (char_length(gothram) <= 80),
  phone                     TEXT        NOT NULL CHECK (char_length(phone) BETWEEN 10 AND 15),
  email                     TEXT        NOT NULL CHECK (char_length(email) <= 160),
  purpose                   TEXT        NOT NULL CHECK (purpose IN ('veda_seva', 'gou_seva', 'dharma_prachara_seva', 'other_seva')),
  purpose_note              TEXT        CHECK (char_length(purpose_note) <= 200),
  amount_paise              BIGINT      NOT NULL CHECK (amount_paise >= 100),
  currency                  CHAR(3)     NOT NULL DEFAULT 'INR',
  razorpay_plan_id          TEXT,
  razorpay_subscription_id  TEXT        UNIQUE,
  status                    TEXT        NOT NULL DEFAULT 'created'
                            CHECK (status IN ('created', 'authenticated', 'active', 'pending', 'halted',
                                              'paused', 'cancelled', 'completed', 'expired', 'failed')),
  status_event_at           BIGINT,                 -- Razorpay event time (unix s) of the last status applied
  total_count               INTEGER     NOT NULL,
  paid_count                INTEGER     NOT NULL DEFAULT 0,
  payment_method            TEXT,
  failure_reason            TEXT,
  next_charge_at            TIMESTAMPTZ,
  authenticated_at          TIMESTAMPTZ,
  ended_at                  TIMESTAMPTZ,
  last_checked_at           TIMESTAMPTZ,
  client_ip                 TEXT,
  user_agent                TEXT,
  created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS recurring_donations_status_idx ON recurring_donations (status, created_at);

ALTER TABLE donations ADD COLUMN IF NOT EXISTS recurring_donation_id    BIGINT REFERENCES recurring_donations (id);
ALTER TABLE donations ADD COLUMN IF NOT EXISTS razorpay_subscription_id TEXT;
ALTER TABLE donations ADD COLUMN IF NOT EXISTS razorpay_invoice_id      TEXT;

CREATE INDEX IF NOT EXISTS donations_recurring_idx ON donations (recurring_donation_id);

COMMIT;
