
-- 1. Remove automatic item-code trigger.
-- Item code will now be generated only after approval.

DROP TRIGGER IF EXISTS trg_generate_hse_item_code ON hse_items;
DROP FUNCTION IF EXISTS generate_hse_item_code();


-- 2. Prevent duplicate item names in Item Master.
CREATE UNIQUE INDEX IF NOT EXISTS
idx_hse_items_unique_name
ON hse_items (LOWER(BTRIM(item_name)));


-- 3. Prevent duplicate pending registration requests.
CREATE UNIQUE INDEX IF NOT EXISTS
idx_pending_item_request_unique
ON item_registration_requests (LOWER(BTRIM(item_name)))
WHERE status = 'PENDING';


-- 4. HOD approval function.
CREATE OR REPLACE FUNCTION approve_item_registration(
    p_request_id BIGINT,
    p_approver_name VARCHAR
)
RETURNS BIGINT
LANGUAGE plpgsql
AS $$
DECLARE
    v_request item_registration_requests%ROWTYPE;
    v_item_id BIGINT;
    v_item_code VARCHAR(50);
BEGIN
    SELECT *
    INTO v_request
    FROM item_registration_requests
    WHERE id = p_request_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Registration request not found.';
    END IF;

    IF v_request.status <> 'PENDING' THEN
        RAISE EXCEPTION 'Only pending requests can be approved.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM hse_items
        WHERE LOWER(BTRIM(item_name)) =
              LOWER(BTRIM(v_request.item_name))
    ) THEN
        RAISE EXCEPTION 'This item already exists in Item Master.';
    END IF;

    v_item_code :=
        'HSE-' ||
        UPPER(SUBSTRING(v_request.category FROM 1 FOR 3)) ||
        '-' ||
        LPAD(NEXTVAL('hse_item_code_seq')::TEXT, 4, '0');

    INSERT INTO hse_items (
        item_code,
        item_name,
        category,
        unit,
        description,
        approved_by,
        approved_at,
        registration_request_id
    )
    VALUES (
        v_item_code,
        v_request.item_name,
        v_request.category,
        v_request.unit,
        v_request.description,
        p_approver_name,
        NOW(),
        v_request.id
    )
    RETURNING id INTO v_item_id;

    UPDATE item_registration_requests
    SET
        status = 'APPROVED',
        approved_by = p_approver_name,
        approved_at = NOW(),
        generated_item_id = v_item_id
    WHERE id = p_request_id;

    RETURN v_item_id;
END;
$$;


-- 5. HOD rejection function.
CREATE OR REPLACE FUNCTION reject_item_registration(
    p_request_id BIGINT,
    p_approver_name VARCHAR
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE item_registration_requests
    SET
        status = 'REJECTED',
        approved_by = p_approver_name,
        approved_at = NOW()
    WHERE id = p_request_id
      AND status = 'PENDING';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Pending registration request not found.';
    END IF;
END;
$$;
