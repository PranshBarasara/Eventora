package com.eventora.venue;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

public record SaveVenueRequest(
        @NotBlank @Size(max = 200) String name,
        @NotBlank @Size(max = 300) String address,
        @NotBlank @Size(max = 120) String city,
        @NotBlank @Size(max = 120) String state,
        @NotBlank @Size(max = 120) String country,
        @Size(max = 32) String postalCode,
        @NotNull @Min(1) Integer capacity,
        List<@Size(max = 60) String> facilities,
        BigDecimal latitude,
        BigDecimal longitude
) {
}
