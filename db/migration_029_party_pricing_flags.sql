ALTER TABLE customers ADD COLUMN IF NOT EXISTS us_tariff_applies BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS requires_supervision BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE customers c
SET us_tariff_applies = TRUE
WHERE c.name ILIKE '%bertram%'
   OR EXISTS (SELECT 1 FROM pricing p WHERE p.customer_id = c.id AND COALESCE(p.us_tariff_pct, 0) <> 0);

UPDATE suppliers s
SET requires_supervision = TRUE
WHERE EXISTS (
    SELECT 1 FROM pricing p
    JOIN items i ON i.id = p.item_id
    WHERE i.supplier_id = s.id
      AND (COALESCE(p.supervision_cost_rate, 0) <> 0 OR COALESCE(p.supervision_fees_rate, 0) <> 0)
);
