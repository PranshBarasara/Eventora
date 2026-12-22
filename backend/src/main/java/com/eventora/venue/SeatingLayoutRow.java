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
@Table(name = "seating_layout_rows")
public class SeatingLayoutRow {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "layout_id", nullable = false)
    private SeatingLayout layout;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "section_id", nullable = false)
    private SeatSection section;

    @Column(name = "row_label", nullable = false, length = 32)
    private String rowLabel;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    @Column(name = "seat_count", nullable = false)
    private int seatCount;

    protected SeatingLayoutRow() {
    }

    public SeatingLayoutRow(
            UUID id,
            SeatingLayout layout,
            SeatSection section,
            String rowLabel,
            int displayOrder,
            int seatCount
    ) {
        this.id = id;
        this.layout = layout;
        this.section = section;
        this.rowLabel = rowLabel;
        this.displayOrder = displayOrder;
        this.seatCount = seatCount;
    }

    @PrePersist
    void onCreate() {
        if (id == null) id = UUID.randomUUID();
    }

    public UUID getId() { return id; }
    public SeatingLayout getLayout() { return layout; }
    public SeatSection getSection() { return section; }
    public String getRowLabel() { return rowLabel; }
    public void setRowLabel(String rowLabel) { this.rowLabel = rowLabel; }
    public int getDisplayOrder() { return displayOrder; }
    public void setDisplayOrder(int displayOrder) { this.displayOrder = displayOrder; }
    public int getSeatCount() { return seatCount; }
    public void setSeatCount(int seatCount) { this.seatCount = seatCount; }
}
