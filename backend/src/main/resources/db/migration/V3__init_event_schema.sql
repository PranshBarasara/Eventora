CREATE TABLE event_categories (
    id UUID PRIMARY KEY,
    code VARCHAR(64) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL UNIQUE,
    description VARCHAR(300),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE event_types (
    id UUID PRIMARY KEY,
    code VARCHAR(64) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL UNIQUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE events (
    id UUID PRIMARY KEY,
    organizer_id UUID NOT NULL REFERENCES organizers (id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES event_categories (id),
    event_type_id UUID NOT NULL REFERENCES event_types (id),
    custom_event_type_label VARCHAR(120),
    title VARCHAR(200) NOT NULL,
    slug VARCHAR(240) NOT NULL UNIQUE,
    description TEXT NOT NULL,
    language VARCHAR(64) NOT NULL DEFAULT 'English',
    tags TEXT NOT NULL DEFAULT '[]',
    start_at TIMESTAMP WITH TIME ZONE NOT NULL,
    end_at TIMESTAMP WITH TIME ZONE NOT NULL,
    timezone VARCHAR(64) NOT NULL,
    venue_name VARCHAR(200) NOT NULL,
    address VARCHAR(300) NOT NULL,
    city VARCHAR(120) NOT NULL,
    state VARCHAR(120) NOT NULL,
    country VARCHAR(120) NOT NULL,
    latitude DECIMAL(9, 6),
    longitude DECIMAL(9, 6),
    seating_mode VARCHAR(32) NOT NULL DEFAULT 'GENERAL_ADMISSION',
    initial_ticket_setup TEXT,
    registration_requirements TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_events_dates CHECK (end_at > start_at),
    CONSTRAINT chk_events_seating_mode CHECK (seating_mode IN ('GENERAL_ADMISSION', 'RESERVED_SEATING', 'HYBRID')),
    CONSTRAINT chk_events_status CHECK (status IN ('DRAFT', 'PENDING_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 'PUBLISHED', 'REJECTED', 'SUSPENDED', 'CANCELLED', 'COMPLETED'))
);

CREATE INDEX idx_events_organizer ON events (organizer_id, status);
CREATE INDEX idx_events_status_start ON events (status, start_at);
CREATE INDEX idx_events_category ON events (category_id);
CREATE INDEX idx_events_event_type ON events (event_type_id);
CREATE INDEX idx_events_city ON events (city);

CREATE TABLE event_media (
    id UUID PRIMARY KEY,
    event_id UUID NOT NULL REFERENCES events (id) ON DELETE CASCADE,
    media_type VARCHAR(32) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    content_type VARCHAR(120) NOT NULL,
    file_size BIGINT NOT NULL,
    storage_bucket VARCHAR(120) NOT NULL,
    object_key VARCHAR(500) NOT NULL UNIQUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_event_media_type CHECK (media_type IN ('POSTER', 'COVER', 'GALLERY'))
);

CREATE INDEX idx_event_media_event ON event_media (event_id, media_type, sort_order);

CREATE TABLE event_documents (
    id UUID PRIMARY KEY,
    event_id UUID NOT NULL REFERENCES events (id) ON DELETE CASCADE,
    document_type VARCHAR(64) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    content_type VARCHAR(120) NOT NULL,
    file_size BIGINT NOT NULL,
    storage_bucket VARCHAR(120) NOT NULL,
    object_key VARCHAR(500) NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_event_documents_event ON event_documents (event_id, created_at);

INSERT INTO event_categories (id, code, name, description, active) VALUES
    ('22222222-2222-2222-2222-222222222201', 'TECHNOLOGY', 'Technology', 'Tech conferences, hackathons, and developer meetups', TRUE),
    ('22222222-2222-2222-2222-222222222202', 'MUSIC', 'Music', 'Concerts, live music shows, and music festivals', TRUE),
    ('22222222-2222-2222-2222-222222222203', 'SPORTS', 'Sports', 'Tournaments, matches, marathons, and athletic events', TRUE),
    ('22222222-2222-2222-2222-222222222204', 'EDUCATION', 'Education', 'Seminars, lectures, bootcamps, and academic events', TRUE),
    ('22222222-2222-2222-2222-222222222205', 'BUSINESS', 'Business', 'Business summits, networking, and corporate forums', TRUE),
    ('22222222-2222-2222-2222-222222222206', 'CULTURAL', 'Cultural', 'Cultural programs, heritage showcases, and performances', TRUE),
    ('22222222-2222-2222-2222-222222222207', 'WORKSHOP', 'Workshop', 'Hands-on training sessions and interactive workshops', TRUE),
    ('22222222-2222-2222-2222-222222222208', 'CONFERENCE', 'Conference', 'Multi-track industry and professional conferences', TRUE),
    ('22222222-2222-2222-2222-222222222209', 'EXHIBITION', 'Exhibition', 'Trade shows, expos, and art exhibitions', TRUE);

INSERT INTO event_types (id, code, name, sort_order, active) VALUES
    ('33333333-3333-3333-3333-333333333301', 'FESTIVAL', 'Festival', 1, TRUE),
    ('33333333-3333-3333-3333-333333333302', 'COLLEGE_FEST', 'College Fest', 2, TRUE),
    ('33333333-3333-3333-3333-333333333303', 'TECH_FEST', 'Tech Fest', 3, TRUE),
    ('33333333-3333-3333-3333-333333333304', 'CONCERT', 'Concert', 4, TRUE),
    ('33333333-3333-3333-3333-333333333305', 'PARTY', 'Party', 5, TRUE),
    ('33333333-3333-3333-3333-333333333306', 'WORKSHOP', 'Workshop', 6, TRUE),
    ('33333333-3333-3333-3333-333333333307', 'SEMINAR', 'Seminar', 7, TRUE),
    ('33333333-3333-3333-3333-333333333308', 'COMPETITION', 'Competition', 8, TRUE),
    ('33333333-3333-3333-3333-333333333309', 'TOURNAMENT', 'Tournament', 9, TRUE),
    ('33333333-3333-3333-3333-333333333310', 'EXHIBITION_EXPO', 'Exhibition & Expo', 10, TRUE),
    ('33333333-3333-3333-3333-333333333311', 'CULTURAL_PROGRAM', 'Cultural Program', 11, TRUE),
    ('33333333-3333-3333-3333-333333333312', 'SOCIAL_COMMUNITY_EVENT', 'Social & Community Event', 12, TRUE),
    ('33333333-3333-3333-3333-333333333313', 'ENTERTAINMENT_SHOW', 'Entertainment Show', 13, TRUE),
    ('33333333-3333-3333-3333-333333333314', 'OTHER', 'Other', 14, TRUE);
