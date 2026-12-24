
-- ==========================================
-- CFL HSE MANAGEMENT SYSTEM
-- USER MANAGEMENT AND ROLE DATABASE
-- ==========================================


-- 1. CREATE SYSTEM ROLES

CREATE TABLE IF NOT EXISTS user_roles (
    id BIGSERIAL PRIMARY KEY,
    role_name VARCHAR(50) UNIQUE NOT NULL
);

INSERT INTO user_roles (role_name)
VALUES
    ('ADMIN'),
    ('HOD'),
    ('HSE_TEAM')
ON CONFLICT (role_name) DO NOTHING;


-- 2. CREATE APPLICATION USERS

CREATE TABLE IF NOT EXISTS app_users (
    id BIGSERIAL PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    username VARCHAR(100) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role_id BIGINT NOT NULL REFERENCES user_roles(id),
    department_id BIGINT REFERENCES departments(id),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. DEPARTMENT-WISE HOD ASSIGNMENT
-- One HOD per department

CREATE TABLE IF NOT EXISTS department_hods (
    department_id BIGINT PRIMARY KEY
        REFERENCES departments(id),

    user_id BIGINT UNIQUE NOT NULL
        REFERENCES app_users(id),

    assigned_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. USER LOGIN SECURITY SUPPORT

CREATE TABLE IF NOT EXISTS user_login_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES app_users(id),
    login_status VARCHAR(20) NOT NULL
        CHECK (login_status IN ('SUCCESS', 'FAILED')),
    login_time TIMESTAMPTZ DEFAULT NOW()
);


-- 6. USER ACTIVITY HISTORY

CREATE TABLE IF NOT EXISTS user_activity_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES app_users(id),
    activity VARCHAR(200) NOT NULL,
    details JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);


-- 7. INDEXES

CREATE INDEX IF NOT EXISTS
idx_app_users_role
ON app_users(role_id);

CREATE INDEX IF NOT EXISTS
idx_app_users_department
ON app_users(department_id);

CREATE INDEX IF NOT EXISTS
idx_user_login_logs_user
ON user_login_logs(user_id);

CREATE INDEX IF NOT EXISTS
idx_user_activity_logs_user
ON user_activity_logs(user_id);


-- ==========================================
-- END OF USER MANAGEMENT DATABASE
-- ==========================================
