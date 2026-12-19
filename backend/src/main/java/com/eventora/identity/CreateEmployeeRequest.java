package com.eventora.identity;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.Set;

public record CreateEmployeeRequest(
        @Size(max = 255) String oidcSubject,
        @NotBlank @Email @Size(max = 320) String email,
        @NotBlank @Size(max = 255) String fullName,
        @NotEmpty Set<StaffPermission> permissions,
        @Size(min = 6, max = 128) String password
) {
    public CreateEmployeeRequest(
            String oidcSubject,
            String email,
            String fullName,
            Set<StaffPermission> permissions
    ) {
        this(oidcSubject, email, fullName, permissions, null);
    }
}
