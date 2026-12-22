package com.eventora.venue;

import com.eventora.event.SeatingMode;
import java.util.UUID;

public record PublicEventSeatingResponse(
        UUID eventId,
        String eventTitle,
        SeatingMode seatingMode,
        SeatingLayoutDto layout
) {
}
