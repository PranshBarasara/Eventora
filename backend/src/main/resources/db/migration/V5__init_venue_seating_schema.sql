CREATE TABLE venues (
    id UUID PRIMARY KEY,
    organizer_id UUID NOT NULL REFERENCES organizers (id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    address VARCHAR(300) NOT NULL,
    city VARCHAR(120) NOT NULL,
    state VARCHAR(120) NOT NULL,
    country VARCHAR(120) NOT NULL,
    postal_code VARCHAR(32),
    capacity INTEGER NOT NULL,
    facilities TEXT NOT NULL DEFAULT '[]',
    latitude DECIMAL(9, 6),
    longitude DECIMAL(9, 6),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_venues_capacity CHECK (capacity > 0)
);

CREATE INDEX idx_venues_organizer ON venues (organizer_id, name);

CREATE TABLE seating_layouts (
    id UUID PRIMARY KEY,
    venue_id UUID NOT NULL REFERENCES venues (id) ON DELETE CASCADE,
    name VARCHAR(160) NOT NULL,
    version_number INTEGER NOT NULL DEFAULT 1,
    layout_mode VARCHAR(32) NOT NULL DEFAULT 'STANDARD_GRID',
    stage_label VARCHAR(120) NOT NULL DEFAULT 'STAGE',
    published BOOLEAN NOT NULL DEFAULT FALSE,
    published_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_seating_layouts_mode CHECK (layout_mode IN ('STANDARD_GRID', 'CUSTOM_ROWS')),
    CONSTRAINT uq_seating_layouts_venue_name_ver UNIQUE (venue_id, name, version_number)
);

CREATE INDEX idx_seating_layouts_venue ON seating_layouts (venue_id, published);

CREATE TABLE seat_sections (
    id UUID PRIMARY KEY,
    layout_id UUID NOT NULL REFERENCES seating_layouts (id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT uq_seat_sections_layout_name UNIQUE (layout_id, name)
);

CREATE INDEX idx_seat_sections_layout ON seat_sections (layout_id, display_order);

CREATE TABLE seating_layout_rows (
    id UUID PRIMARY KEY,
    layout_id UUID NOT NULL REFERENCES seating_layouts (id) ON DELETE CASCADE,
    section_id UUID NOT NULL REFERENCES seat_sections (id) ON DELETE CASCADE,
    row_label VARCHAR(32) NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    seat_count INTEGER NOT NULL,
    CONSTRAINT chk_layout_rows_seat_count CHECK (seat_count > 0),
    CONSTRAINT uq_layout_rows_section_label UNIQUE (section_id, row_label)
);

CREATE INDEX idx_layout_rows_layout ON seating_layout_rows (layout_id, display_order);

CREATE TABLE seats (
    id UUID PRIMARY KEY,
    layout_id UUID NOT NULL REFERENCES seating_layouts (id) ON DELETE CASCADE,
    section_id UUID NOT NULL REFERENCES seat_sections (id) ON DELETE CASCADE,
    row_id UUID NOT NULL REFERENCES seating_layout_rows (id) ON DELETE CASCADE,
    seat_number INTEGER NOT NULL,
    seat_label VARCHAR(48) NOT NULL,
    seat_category VARCHAR(48) NOT NULL DEFAULT 'STANDARD',
    accessible BOOLEAN NOT NULL DEFAULT FALSE,
    blocked BOOLEAN NOT NULL DEFAULT FALSE,
    aisle_after BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT uq_seats_row_label UNIQUE (row_id, seat_label),
    CONSTRAINT uq_seats_layout_section_label UNIQUE (layout_id, section_id, seat_label)
);

CREATE INDEX idx_seats_layout_row ON seats (layout_id, row_id, seat_number);

CREATE TABLE event_seat_inventory (
    id UUID PRIMARY KEY,
    event_id UUID NOT NULL REFERENCES events (id) ON DELETE CASCADE,
    layout_id UUID NOT NULL REFERENCES seating_layouts (id),
    seat_id UUID NOT NULL REFERENCES seats (id) ON DELETE CASCADE,
    status VARCHAR(32) NOT NULL DEFAULT 'AVAILABLE',
    reserved_until TIMESTAMP WITH TIME ZONE,
    version BIGINT NOT NULL DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_event_seat_status CHECK (status IN ('AVAILABLE', 'RESERVED', 'SOLD', 'BLOCKED')),
    CONSTRAINT uq_event_seat_inventory UNIQUE (event_id, seat_id)
);

CREATE INDEX idx_event_seat_inv_event_status ON event_seat_inventory (event_id, status);

ALTER TABLE events ADD COLUMN venue_id UUID REFERENCES venues (id);
ALTER TABLE events ADD COLUMN seating_layout_id UUID REFERENCES seating_layouts (id);
