-- Additive compatibility migration for the HSE API workflows.
-- Run after schema.sql, employees.sql, and user_management.sql.
-- Safe to re-run; it does not drop, truncate, or overwrite existing records.

ALTER TABLE app_users
    ADD COLUMN IF NOT EXISTS employee_id BIGINT REFERENCES employees(id);

CREATE TABLE IF NOT EXISTS stock_receiving_requests (
    id BIGSERIAL PRIMARY KEY,
    item_id BIGINT NOT NULL REFERENCES hse_items(id),
    quantity NUMERIC(12,2) NOT NULL CHECK (quantity > 0),
    location_id BIGINT NOT NULL REFERENCES locations(id),
    reference_number VARCHAR(150),
    reason TEXT,
    requested_by VARCHAR(150) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    approved_by VARCHAR(150),
    approval_remarks TEXT,
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stock_issuance_requests (
    id BIGSERIAL PRIMARY KEY,
    item_id BIGINT NOT NULL REFERENCES hse_items(id),
    quantity NUMERIC(12,2) NOT NULL CHECK (quantity > 0),
    location_id BIGINT NOT NULL REFERENCES locations(id),
    requested_by VARCHAR(150) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'APPROVED', 'PARTIALLY_APPROVED', 'PARTIALLY_ISSUED', 'REJECTED', 'ISSUED', 'CLOSED')),
    approved_by VARCHAR(150),
    approval_remarks TEXT,
    approved_at TIMESTAMPTZ,
    issued_by VARCHAR(150),
    issued_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reference_number VARCHAR(150),
    reason TEXT,
    approved_quantity NUMERIC(12,2) NOT NULL DEFAULT 0,
    issued_quantity NUMERIC(12,2) NOT NULL DEFAULT 0,
    closed_by VARCHAR(150),
    closed_at TIMESTAMPTZ,
    closing_remarks TEXT,
    CONSTRAINT stock_issuance_quantities_check
        CHECK (approved_quantity >= 0 AND issued_quantity >= 0
            AND issued_quantity <= approved_quantity AND approved_quantity <= quantity)
);

ALTER TABLE stock_transactions
    ADD COLUMN IF NOT EXISTS receiving_request_id BIGINT
    REFERENCES stock_receiving_requests(id);

CREATE INDEX IF NOT EXISTS idx_stock_receiving_status
    ON stock_receiving_requests(status);

CREATE INDEX IF NOT EXISTS idx_stock_receiving_location
    ON stock_receiving_requests(location_id);

CREATE INDEX IF NOT EXISTS idx_stock_issuance_status
    ON stock_issuance_requests(status);

CREATE INDEX IF NOT EXISTS idx_stock_issuance_location
    ON stock_issuance_requests(location_id);

