
ALTER TABLE hse_items
ADD COLUMN IF NOT EXISTS approved_by VARCHAR(150),
ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS registration_request_id BIGINT
REFERENCES item_registration_requests(id);

ALTER TABLE item_registration_requests
ADD COLUMN IF NOT EXISTS generated_item_id BIGINT
REFERENCES hse_items(id);

CREATE SEQUENCE IF NOT EXISTS hse_item_code_seq START 1;

CREATE OR REPLACE FUNCTION generate_hse_item_code()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.item_code IS NULL OR NEW.item_code = '' THEN
        NEW.item_code :=
            'HSE-' ||
            UPPER(SUBSTRING(NEW.category FROM 1 FOR 3)) ||
            '-' ||
            LPAD(NEXTVAL('hse_item_code_seq')::TEXT, 4, '0');
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_generate_hse_item_code ON hse_items;

CREATE TRIGGER trg_generate_hse_item_code
BEFORE INSERT ON hse_items
FOR EACH ROW
EXECUTE FUNCTION generate_hse_item_code();
