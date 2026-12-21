ALTER TABLE events ADD COLUMN submitted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE events ADD COLUMN reviewed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE events ADD COLUMN published_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE events ADD COLUMN latest_review_notes TEXT;

CREATE TABLE event_reviews (
    id UUID PRIMARY KEY,
    event_id UUID NOT NULL REFERENCES events (id) ON DELETE CASCADE,
    actor_user_id UUID NOT NULL REFERENCES users (id),
    action VARCHAR(32) NOT NULL,
    reason VARCHAR(500),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_event_reviews_action CHECK (action IN (
        'SUBMITTED',
        'RESUBMITTED',
        'APPROVED',
        'PUBLISHED',
        'REJECTED',
        'CHANGES_REQUESTED'
    ))
);

CREATE INDEX idx_event_reviews_event ON event_reviews (event_id, created_at DESC);
CREATE INDEX idx_event_reviews_actor ON event_reviews (actor_user_id);
CREATE INDEX idx_events_submitted_at ON events (status, submitted_at DESC);
