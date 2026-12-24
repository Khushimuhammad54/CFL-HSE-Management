
-- ==========================================
-- CFL HSE MANAGEMENT SYSTEM
-- EMPLOYEE MASTER DATABASE
-- ==========================================

CREATE TABLE IF NOT EXISTS employees (
    id BIGSERIAL PRIMARY KEY,

    employee_code VARCHAR(50) UNIQUE NOT NULL,
    full_name VARCHAR(150) NOT NULL,

    cnic VARCHAR(20) UNIQUE,
    mobile VARCHAR(30),

    designation VARCHAR(150) NOT NULL,

    department_id BIGINT REFERENCES departments(id),

    shift VARCHAR(30) NOT NULL DEFAULT 'General'
        CHECK (
            shift IN (
                '1st Shift',
                '2nd Shift',
                'Night Shift',
                'General'
            )
        ),

    joining_date DATE,

    employment_status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
        CHECK (
            employment_status IN ('ACTIVE', 'INACTIVE')
        ),

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_employees_department
ON employees(department_id);

CREATE INDEX IF NOT EXISTS idx_employees_status
ON employees(employment_status);

CREATE INDEX IF NOT EXISTS idx_employees_name
ON employees(full_name);

-- ==========================================
-- END EMPLOYEE MASTER DATABASE
-- ==========================================
