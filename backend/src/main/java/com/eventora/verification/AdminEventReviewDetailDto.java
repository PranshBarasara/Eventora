package com.eventora.verification;

import com.eventora.event.EventResponse;
import com.eventora.organizer.OrganizerStatus;
import java.util.List;
import java.util.UUID;

public record AdminEventReviewDetailDto(
        EventResponse event,
        UUID organizerUserId,
        String organizerEmail,
        String organizerPhone,
        String organizerCity,
        String organizerCountry,
        OrganizerStatus organizerStatus,
        List<EventReviewDto> reviewHistory
) {
}
