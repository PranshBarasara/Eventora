package com.eventora.organizer;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateOrganizerProfileRequest(
        @NotBlank @Size(max = 200) String organizationName,
        @NotNull OrganizationType organizationType,
        @NotBlank @Size(max = 150) String contactPerson,
        @NotBlank @Email @Size(max = 320) String email,
        @NotBlank @Size(max = 40) String phone,
        @NotBlank @Size(max = 300) String address,
        @NotBlank @Size(max = 120) String city,
        @NotBlank @Size(max = 120) String state,
        @NotBlank @Size(max = 120) String country,
        @NotBlank @Size(max = 32) String postalCode,
        @Size(max = 500) String website,
        @Size(max = 4000) String description
) {
}
