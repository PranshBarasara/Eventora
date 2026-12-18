package com.eventora.identity;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.Set;

public record CreateEmployeeRequest(
        @NotBlank @Size(max = 255) String oidcSubject,
        @NotBlank @Email @Size(max = 320) String email,
        @NotBlank @Size(max = 255) String fullName,
        @NotEmpty Set<StaffPermission> permissions
) {
}
