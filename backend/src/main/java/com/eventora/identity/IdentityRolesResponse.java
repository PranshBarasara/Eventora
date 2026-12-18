package com.eventora.identity;

import java.util.List;

public record IdentityRolesResponse(
        List<String> roles,
        List<String> permissions,
        String userStatus
) {
}
