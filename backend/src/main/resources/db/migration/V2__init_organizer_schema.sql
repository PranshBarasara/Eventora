CREATE TABLE organizers (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
    organization_name VARCHAR(200) NOT NULL,
    organization_type VARCHAR(64) NOT NULL,
    contact_person VARCHAR(150) NOT NULL,
    email VARCHAR(320) NOT NULL,
    phone VARCHAR(40) NOT NULL,
    address VARCHAR(300) NOT NULL,
    city VARCHAR(120) NOT NULL,
    state VARCHAR(120) NOT NULL,
    country VARCHAR(120) NOT NULL,
    postal_code VARCHAR(32) NOT NULL,
    website VARCHAR(500),
    description TEXT,
    logo_object_key VARCHAR(500),
    logo_content_type VARCHAR(120),
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    rejection_reason VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_organizers_type CHECK (organization_type IN ('INDIVIDUAL', 'REGISTERED_COMPANY', 'NON_PROFIT', 'EDUCATIONAL_INSTITUTION', 'GOVERNMENT', 'OTHER')),
    CONSTRAINT chk_organizers_status CHECK (status IN ('PENDING', 'ACTIVE', 'REJECTED', 'SUSPENDED'))
);

CREATE INDEX idx_organizers_status ON organizers (status);
CREATE INDEX idx_organizers_email ON organizers (email);

CREATE TABLE organizer_documents (
    id UUID PRIMARY KEY,
    organizer_id UUID NOT NULL REFERENCES organizers (id) ON DELETE CASCADE,
    category VARCHAR(64) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    content_type VARCHAR(120) NOT NULL,
    file_size BIGINT NOT NULL,
    storage_bucket VARCHAR(120) NOT NULL,
    object_key VARCHAR(500) NOT NULL UNIQUE,
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING_REVIEW',
    review_notes VARCHAR(500),
    uploaded_by UUID NOT NULL REFERENCES users (id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_org_docs_category CHECK (category IN ('BUSINESS_REGISTRATION', 'AUTHORIZED_REPRESENTATIVE_PROOF', 'TAX_CERTIFICATE', 'OTHER')),
    CONSTRAINT chk_org_docs_status CHECK (status IN ('PENDING_REVIEW', 'APPROVED', 'REJECTED'))
);

CREATE INDEX idx_organizer_documents_organizer ON organizer_documents (organizer_id, created_at);

ALTER TABLE organizer_staff ADD COLUMN invitation_sent_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE organizer_staff ADD COLUMN invitation_count INTEGER NOT NULL DEFAULT 0;
