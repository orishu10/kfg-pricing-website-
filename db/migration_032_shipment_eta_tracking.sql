ALTER TABLE weekly_shipments
    ADD COLUMN IF NOT EXISTS new_eta_plan       DATE,
    ADD COLUMN IF NOT EXISTS eta_checked_at     TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS eta_check_status   VARCHAR(20),
    ADD COLUMN IF NOT EXISTS eta_check_message  VARCHAR(500);

CREATE TABLE IF NOT EXISTS shipment_eta_changes (
    id           SERIAL       PRIMARY KEY,
    shipment_id  VARCHAR(50)  NOT NULL REFERENCES weekly_shipments(id) ON DELETE CASCADE,
    previous_eta DATE,
    new_eta      DATE         NOT NULL,
    source       VARCHAR(50)  NOT NULL,
    detected_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shipment_eta_changes_shipment
    ON shipment_eta_changes(shipment_id, detected_at DESC);

CREATE TABLE IF NOT EXISTS eta_tracking_runs (
    run_date    DATE         PRIMARY KEY,
    started_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    finished_at TIMESTAMPTZ,
    checked     INTEGER      NOT NULL DEFAULT 0,
    changed     INTEGER      NOT NULL DEFAULT 0,
    failed      INTEGER      NOT NULL DEFAULT 0
);

CREATE OR REPLACE FUNCTION update_weekly_shipments_updated_at_column()
RETURNS TRIGGER AS $$
DECLARE
    tracking_columns TEXT[] := ARRAY['new_eta_plan', 'eta_checked_at', 'eta_check_status', 'eta_check_message', 'updated_at'];
BEGIN
    IF (to_jsonb(NEW) - tracking_columns) = (to_jsonb(OLD) - tracking_columns) THEN
        RETURN NEW;
    END IF;
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_weekly_shipments_updated_at ON weekly_shipments;
CREATE TRIGGER update_weekly_shipments_updated_at
    BEFORE UPDATE ON weekly_shipments
    FOR EACH ROW EXECUTE FUNCTION update_weekly_shipments_updated_at_column();
