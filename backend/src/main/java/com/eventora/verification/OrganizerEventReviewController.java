package com.eventora.verification;

import com.eventora.event.EventResponse;
import com.eventora.identity.IdentityService;
import com.eventora.identity.User;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/organizer/events/{id}")
public class OrganizerEventReviewController {

    private final IdentityService identityService;
    private final EventVerificationService verificationService;

    public OrganizerEventReviewController(
            IdentityService identityService,
            EventVerificationService verificationService
    ) {
        this.identityService = identityService;
        this.verificationService = verificationService;
    }

    @PostMapping("/resubmit")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<EventResponse> resubmitEvent(
            Authentication authentication,
            @PathVariable UUID id,
            @Valid @RequestBody(required = false) ReviewDecisionRequest request
    ) {
        User user = syncUser(authentication);
        String notes = request == null ? null : request.notes();
        return ResponseEntity.ok(verificationService.resubmitEvent(user, id, notes));
    }

    @GetMapping("/reviews")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<List<EventReviewDto>> getEventReviews(
            Authentication authentication,
            @PathVariable UUID id
    ) {
        User user = syncUser(authentication);
        return ResponseEntity.ok(verificationService.getOrganizerEventReviews(user, id));
    }

    private User syncUser(Authentication authentication) {
        return identityService.syncAndValidateUser(
                (Jwt) authentication.getPrincipal(),
                authentication.getAuthorities()
        );
    }
}
