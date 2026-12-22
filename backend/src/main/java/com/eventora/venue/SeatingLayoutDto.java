package com.eventora.venue;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record SeatingLayoutDto(
        UUID id,
        UUID venueId,
        String venueName,
        String name,
        int versionNumber,
        LayoutMode layoutMode,
        String stageLabel,
        boolean published,
        Instant publishedAt,
        int totalSeats,
        List<SeatSectionDto> sections
) {
    public record SeatSectionDto(
            UUID id,
            String name,
            int displayOrder,
            List<SeatRowDto> rows
    ) {}

    public record SeatRowDto(
            UUID id,
            String rowLabel,
            int displayOrder,
            int seatCount,
            List<SeatDto> seats
    ) {}

    public record SeatDto(
            UUID id,
            int seatNumber,
            String seatLabel,
            String seatCategory,
            boolean accessible,
            boolean blocked,
            boolean aisleAfter,
            EventSeatStatus status
    ) {}
}
