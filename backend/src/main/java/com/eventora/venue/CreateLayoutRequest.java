package com.eventora.venue;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateLayoutRequest(
        @NotBlank @Size(max = 160) String name,
        @NotNull LayoutMode layoutMode,
        @Size(max = 120) String stageLabel
) {
}
