-- Additive, non-destructive HSE training persistence.
-- Safe to apply more than once. Does not modify or remove existing records.

CREATE TABLE IF NOT EXISTS hse_training_records (
    id BIGSERIAL PRIMARY KEY,
    employee_id BIGINT REFERENCES employees(id) ON DELETE SET NULL,
    employee_name VARCHAR(150) NOT NULL,
    department_id BIGINT REFERENCES departments(id) ON DELETE SET NULL,
    department_name VARCHAR(150) NOT NULL,
    training_title VARCHAR(200) NOT NULL,
    trainer VARCHAR(150) NOT NULL,
    training_date DATE NOT NULL,
    duration VARCHAR(80),
    status VARCHAR(20) NOT NULL
        CHECK (status IN ('Scheduled', 'Completed', 'Absent')),
    created_by VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_hse_training_date
    ON hse_training_records(training_date DESC);

CREATE INDEX IF NOT EXISTS idx_hse_training_department
    ON hse_training_records(department_id);

CREATE INDEX IF NOT EXISTS idx_hse_training_employee
    ON hse_training_records(employee_id);

