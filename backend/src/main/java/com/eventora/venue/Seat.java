package com.eventora.venue;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "seats")
public class Seat {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "layout_id", nullable = false)
    private SeatingLayout layout;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "section_id", nullable = false)
    private SeatSection section;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "row_id", nullable = false)
    private SeatingLayoutRow row;

    @Column(name = "seat_number", nullable = false)
    private int seatNumber;

    @Column(name = "seat_label", nullable = false, length = 48)
    private String seatLabel;

    @Column(name = "seat_category", nullable = false, length = 48)
    private String seatCategory = "STANDARD";

    @Column(nullable = false)
    private boolean accessible;

    @Column(nullable = false)
    private boolean blocked;

    @Column(name = "aisle_after", nullable = false)
    private boolean aisleAfter;

    protected Seat() {
    }

    public Seat(
            UUID id,
            SeatingLayout layout,
            SeatSection section,
            SeatingLayoutRow row,
            int seatNumber,
            String seatLabel,
            String seatCategory,
            boolean accessible,
            boolean blocked,
            boolean aisleAfter
    ) {
        this.id = id;
        this.layout = layout;
        this.section = section;
        this.row = row;
        this.seatNumber = seatNumber;
        this.seatLabel = seatLabel;
        this.seatCategory = seatCategory;
        this.accessible = accessible;
        this.blocked = blocked;
        this.aisleAfter = aisleAfter;
    }

    @PrePersist
    void onCreate() {
        if (id == null) id = UUID.randomUUID();
    }

    public UUID getId() { return id; }
    public SeatingLayout getLayout() { return layout; }
    public SeatSection getSection() { return section; }
    public SeatingLayoutRow getRow() { return row; }
    public int getSeatNumber() { return seatNumber; }
    public String getSeatLabel() { return seatLabel; }
    public String getSeatCategory() { return seatCategory; }
    public boolean isAccessible() { return accessible; }
    public boolean isBlocked() { return blocked; }
    public void setBlocked(boolean blocked) { this.blocked = blocked; }
    public boolean isAisleAfter() { return aisleAfter; }
}
