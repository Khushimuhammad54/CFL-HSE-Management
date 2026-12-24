
CREATE TABLE departments (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(150) UNIQUE NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE locations (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(150) UNIQUE NOT NULL,
    department_id BIGINT REFERENCES departments(id),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE hse_items (
    id BIGSERIAL PRIMARY KEY,
    item_code VARCHAR(50) UNIQUE,
    item_name VARCHAR(200) NOT NULL,
    category VARCHAR(100) NOT NULL,
    unit VARCHAR(50) NOT NULL,
    description TEXT,
    minimum_stock NUMERIC(12,2) DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE item_registration_requests (
    id BIGSERIAL PRIMARY KEY,
    requested_by VARCHAR(150) NOT NULL,
    item_name VARCHAR(200) NOT NULL,
    category VARCHAR(100) NOT NULL,
    unit VARCHAR(50) NOT NULL,
    description TEXT,
    status VARCHAR(20) DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    approved_by VARCHAR(150),
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE inventory_requests (
    id BIGSERIAL PRIMARY KEY,
    request_number VARCHAR(50) UNIQUE,
    requested_by VARCHAR(150) NOT NULL,
    department_id BIGINT REFERENCES departments(id),
    location_id BIGINT REFERENCES locations(id),
    item_id BIGINT REFERENCES hse_items(id),
    requested_quantity NUMERIC(12,2) NOT NULL CHECK (requested_quantity > 0),
    reason TEXT NOT NULL,
    status VARCHAR(30) DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'PARTIALLY_ISSUED', 'ISSUED')),
    approved_by VARCHAR(150),
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE stock_balances (
    item_id BIGINT PRIMARY KEY REFERENCES hse_items(id),
    total_received NUMERIC(12,2) DEFAULT 0 CHECK (total_received >= 0),
    total_issued NUMERIC(12,2) DEFAULT 0 CHECK (total_issued >= 0),
    available_quantity NUMERIC(12,2) DEFAULT 0 CHECK (available_quantity >= 0),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE stock_transactions (
    id BIGSERIAL PRIMARY KEY,
    item_id BIGINT NOT NULL REFERENCES hse_items(id),
    transaction_type VARCHAR(30) NOT NULL
        CHECK (transaction_type IN ('OPENING', 'RECEIVED', 'ISSUED', 'RETURNED', 'DAMAGED', 'ADJUSTMENT')),
    quantity NUMERIC(12,2) NOT NULL CHECK (quantity > 0),
    reference_number VARCHAR(60),
    location_id BIGINT REFERENCES locations(id),
    reason TEXT,
    performed_by VARCHAR(150) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE stock_issues (
    id BIGSERIAL PRIMARY KEY,
    issue_number VARCHAR(50) UNIQUE NOT NULL,
    request_id BIGINT NOT NULL REFERENCES inventory_requests(id),
    item_id BIGINT NOT NULL REFERENCES hse_items(id),
    issued_quantity NUMERIC(12,2) NOT NULL CHECK (issued_quantity > 0),
    issued_by VARCHAR(150) NOT NULL,
    received_by VARCHAR(150),
    received_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE replacement_requests (
    id BIGSERIAL PRIMARY KEY,
    original_issue_id BIGINT REFERENCES stock_issues(id),
    item_id BIGINT NOT NULL REFERENCES hse_items(id),
    requested_quantity NUMERIC(12,2) NOT NULL CHECK (requested_quantity > 0),
    reason TEXT NOT NULL,
    status VARCHAR(30) DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'ISSUED', 'RECEIVED', 'COMPLETED')),
    requested_by VARCHAR(150) NOT NULL,
    approved_by VARCHAR(150),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_name VARCHAR(150) NOT NULL,
    action VARCHAR(100) NOT NULL,
    table_name VARCHAR(100) NOT NULL,
    record_id BIGINT,
    details JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_inventory_requests_status
ON inventory_requests(status);

CREATE INDEX idx_stock_transactions_item
ON stock_transactions(item_id);

CREATE INDEX idx_stock_transactions_date
ON stock_transactions(created_at);

CREATE INDEX idx_stock_issues_request
ON stock_issues(request_id);
