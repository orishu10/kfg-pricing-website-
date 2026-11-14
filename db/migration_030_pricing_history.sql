CREATE TABLE IF NOT EXISTS pricing_history (
    id          SERIAL       PRIMARY KEY,
    pricing_id  VARCHAR(50)  NOT NULL REFERENCES pricing(id) ON DELETE CASCADE,
    changed_by  VARCHAR(100),
    changed_at  TIMESTAMP    NOT NULL DEFAULT NOW(),
    changes     JSONB        NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_pricing_history_pricing ON pricing_history(pricing_id, changed_at DESC);
