ALTER TABLE weekly_shipments
    ADD COLUMN IF NOT EXISTS customer_payment_terms   VARCHAR(100),
    ADD COLUMN IF NOT EXISTS export_customs_release   BOOLEAN     DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS kfg_po_number            VARCHAR(100),
    ADD COLUMN IF NOT EXISTS storage                  BOOLEAN     DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS pickup_date              DATE,
    ADD COLUMN IF NOT EXISTS freight_payment          VARCHAR(20) DEFAULT 'Prepaid',
    ADD COLUMN IF NOT EXISTS container_value          NUMERIC(14,4),
    ADD COLUMN IF NOT EXISTS container_value_currency VARCHAR(3),
    ADD COLUMN IF NOT EXISTS bl_fee                   NUMERIC(14,4),
    ADD COLUMN IF NOT EXISTS bl_fee_currency          VARCHAR(3),
    ADD COLUMN IF NOT EXISTS warehouse_currency       VARCHAR(3)  DEFAULT 'ILS',
    ADD COLUMN IF NOT EXISTS trucking_currency        VARCHAR(3)  DEFAULT 'ILS',
    ADD COLUMN IF NOT EXISTS extras_currency          VARCHAR(3);

CREATE TABLE IF NOT EXISTS shipment_files (
    id            SERIAL       PRIMARY KEY,
    shipment_id   VARCHAR(50)  NOT NULL REFERENCES weekly_shipments(id) ON DELETE CASCADE,
    document_type VARCHAR(50)  NOT NULL,
    filename      VARCHAR(255) NOT NULL,
    mime_type     VARCHAR(150) NOT NULL,
    size_bytes    INTEGER      NOT NULL,
    content       BYTEA        NOT NULL,
    uploaded_by   VARCHAR(100),
    created_at    TIMESTAMP    DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shipment_files_shipment ON shipment_files(shipment_id, document_type);

INSERT INTO lookup_options (category, value, sort_order)
SELECT 'loading_location', place.value, row_number() OVER (ORDER BY place.value)::int
FROM (
    SELECT DISTINCT trim(loading_place) AS value
    FROM weekly_shipments
    WHERE loading_place IS NOT NULL AND trim(loading_place) <> ''
) AS place
ON CONFLICT (category, value) DO NOTHING;

INSERT INTO lookup_options (category, value, sort_order)
SELECT 'trucking_company', company.value, row_number() OVER (ORDER BY company.value)::int
FROM (
    SELECT DISTINCT trim(trucking_company) AS value
    FROM weekly_shipments
    WHERE trucking_company IS NOT NULL AND trim(trucking_company) <> ''
) AS company
ON CONFLICT (category, value) DO NOTHING;
