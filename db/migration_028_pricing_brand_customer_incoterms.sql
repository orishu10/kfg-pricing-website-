ALTER TABLE pricing ADD COLUMN IF NOT EXISTS brand VARCHAR(255);
ALTER TABLE pricing ADD COLUMN IF NOT EXISTS incoterms_customer VARCHAR(50);

UPDATE pricing p
SET incoterms_customer = c.incoterms
FROM customers c
WHERE c.id = p.customer_id AND p.incoterms_customer IS NULL;

UPDATE pricing p
SET incoterms_supplier = s.incoterms
FROM items i
JOIN suppliers s ON s.id = i.supplier_id
WHERE i.id = p.item_id AND s.incoterms IS NOT NULL;
