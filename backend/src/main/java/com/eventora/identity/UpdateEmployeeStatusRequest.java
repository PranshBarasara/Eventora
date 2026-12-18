package com.eventora.identity;

import jakarta.validation.constraints.NotNull;

public record UpdateEmployeeStatusRequest(
        @NotNull StaffStatus status
) {
}
