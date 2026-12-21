package com.eventora.event;

import java.util.UUID;

public record EventCategoryDto(
        UUID id,
        String code,
        String name,
        String description,
        boolean active
) {
}
