package com.eventora.venue;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.List;

public record SaveCustomRowsRequest(
        @Size(max = 120) String stageLabel,
        @NotEmpty @Valid List<SectionInput> sections
) {
    public record SectionInput(
            @NotBlank @Size(max = 120) String name,
            @NotEmpty @Valid List<RowInput> rows
    ) {}

    public record RowInput(
            @NotBlank @Size(max = 32) String rowLabel,
            @Min(1) @Max(200) int seatCount,
            @Size(max = 48) String seatCategory,
            List<Integer> blockedSeatNumbers,
            List<Integer> accessibleSeatNumbers,
            List<Integer> aisleAfterSeatNumbers
    ) {}
}
