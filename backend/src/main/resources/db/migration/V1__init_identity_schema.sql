CREATE TABLE users (
    id UUID PRIMARY KEY,
    oidc_subject VARCHAR(255) NOT NULL UNIQUE,
    email VARCHAR(320) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_users_status CHECK (status IN ('ACTIVE', 'SUSPENDED', 'DEACTIVATED'))
);

CREATE INDEX idx_users_email ON users (email);
CREATE INDEX idx_users_status ON users (status);

CREATE TABLE roles (
    id UUID PRIMARY KEY,
    name VARCHAR(64) NOT NULL UNIQUE,
    description VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_roles (
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES roles (id) ON DELETE CASCADE,
    assigned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, role_id)
);

CREATE INDEX idx_user_roles_role_id ON user_roles (role_id);

CREATE TABLE organizer_staff (
    id UUID PRIMARY KEY,
    organizer_user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    employee_user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    permissions TEXT NOT NULL DEFAULT '[]',
    created_by UUID NOT NULL REFERENCES users (id),
    updated_by UUID NOT NULL REFERENCES users (id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_organizer_employee UNIQUE (organizer_user_id, employee_user_id),
    CONSTRAINT chk_organizer_staff_status CHECK (status IN ('ACTIVE', 'INACTIVE', 'REVOKED')),
    CONSTRAINT chk_organizer_staff_not_self CHECK (organizer_user_id <> employee_user_id)
);

CREATE INDEX idx_organizer_staff_organizer ON organizer_staff (organizer_user_id, status);
CREATE INDEX idx_organizer_staff_employee ON organizer_staff (employee_user_id, status);

INSERT INTO roles (id, name, description) VALUES
    ('11111111-1111-1111-1111-111111111101', 'CUSTOMER', 'Public customer role'),
    ('11111111-1111-1111-1111-111111111102', 'ORGANIZER', 'Event organizer owner role'),
    ('11111111-1111-1111-1111-111111111103', 'ORGANIZER_EMPLOYEE', 'Organizer staff member role'),
    ('11111111-1111-1111-1111-111111111104', 'ADMIN', 'Platform administrator role');
