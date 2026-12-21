package com.eventora.verification;

import jakarta.validation.constraints.Size;

public record ReviewDecisionRequest(
        @Size(max = 500) String reason,
        @Size(max = 4000) String notes,
        Boolean publishImmediately
) {
}
