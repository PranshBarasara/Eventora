package com.eventora.event;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record SaveEventRequest(
        @NotBlank @Size(max = 200) String title,
        @NotBlank @Size(max = 10000) String description,
        @NotNull UUID categoryId,
        @NotNull UUID eventTypeId,
        @Size(max = 120) String customEventTypeLabel,
        @NotBlank @Size(max = 64) String language,
        List<@Size(max = 40) String> tags,
        @NotNull Instant startAt,
        @NotNull Instant endAt,
        @NotBlank @Size(max = 64) String timezone,
        @NotBlank @Size(max = 200) String venueName,
        @NotBlank @Size(max = 300) String address,
        @NotBlank @Size(max = 120) String city,
        @NotBlank @Size(max = 120) String state,
        @NotBlank @Size(max = 120) String country,
        BigDecimal latitude,
        BigDecimal longitude,
        @NotNull SeatingMode seatingMode,
        @Size(max = 4000) String initialTicketSetup,
        @Size(max = 4000) String registrationRequirements
) {
}
