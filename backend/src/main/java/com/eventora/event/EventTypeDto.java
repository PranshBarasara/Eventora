package com.eventora.event;

import java.util.UUID;

public record EventTypeDto(
        UUID id,
        String code,
        String name,
        int sortOrder,
        boolean active
) {
}
