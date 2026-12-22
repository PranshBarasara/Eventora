package com.eventora.venue;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

public record GenerateGridRequest(
        @NotBlank @Size(max = 120) String sectionName,
        @Min(1) @Max(100) int rowCount,
        @Min(1) @Max(100) int columnsPerRow,
        @Size(max = 48) String seatCategory,
        List<String> blockedSeatLabels,
        List<String> accessibleSeatLabels
) {
}
