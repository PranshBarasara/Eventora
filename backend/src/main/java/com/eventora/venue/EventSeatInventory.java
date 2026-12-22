package com.eventora.venue;

import com.eventora.event.Event;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "event_seat_inventory")
public class EventSeatInventory {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "event_id", nullable = false)
    private Event event;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "layout_id", nullable = false)
    private SeatingLayout layout;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "seat_id", nullable = false)
    private Seat seat;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private EventSeatStatus status;

    @Column(name = "reserved_until")
    private Instant reservedUntil;

    @Version
    private long version;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected EventSeatInventory() {
    }

    public EventSeatInventory(UUID id, Event event, SeatingLayout layout, Seat seat, EventSeatStatus status) {
        this.id = id;
        this.event = event;
        this.layout = layout;
        this.seat = seat;
        this.status = status;
    }

    @PrePersist
    void onCreate() {
        if (id == null) id = UUID.randomUUID();
        updatedAt = Instant.now();
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public Event getEvent() { return event; }
    public SeatingLayout getLayout() { return layout; }
    public Seat getSeat() { return seat; }
    public EventSeatStatus getStatus() { return status; }
    public void setStatus(EventSeatStatus status) { this.status = status; }
    public Instant getReservedUntil() { return reservedUntil; }
    public void setReservedUntil(Instant reservedUntil) { this.reservedUntil = reservedUntil; }
    public long getVersion() { return version; }
}
