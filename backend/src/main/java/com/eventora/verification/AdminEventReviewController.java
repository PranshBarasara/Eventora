package com.eventora.verification;

import com.eventora.common.storage.StoredObjectData;
import com.eventora.event.EventMediaService.EventDocumentDownload;
import com.eventora.event.EventStatus;
import com.eventora.identity.IdentityService;
import com.eventora.identity.User;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin")
public class AdminEventReviewController {

    private final IdentityService identityService;
    private final EventVerificationService verificationService;

    public AdminEventReviewController(
            IdentityService identityService,
            EventVerificationService verificationService
    ) {
        this.identityService = identityService;
        this.verificationService = verificationService;
    }

    @GetMapping("/event-reviews")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AdminReviewDashboardSummaryDto> getReviewQueue(
            @RequestParam(required = false) EventStatus status
    ) {
        return ResponseEntity.ok(verificationService.getReviewQueue(status));
    }

    @GetMapping("/events/{id}/review")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AdminEventReviewDetailDto> getEventReviewDetail(@PathVariable UUID id) {
        return ResponseEntity.ok(verificationService.getReviewDetail(id));
    }

    @GetMapping("/events/{id}/media/{mediaId}/content")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<byte[]> getEventMediaContent(
            @PathVariable UUID id,
            @PathVariable UUID mediaId
    ) {
        StoredObjectData data = verificationService.getAdminMediaContent(id, mediaId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(data.contentType()))
                .body(data.content());
    }

    @GetMapping("/events/{id}/documents/{docId}/download")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<byte[]> downloadEventDocument(
            @PathVariable UUID id,
            @PathVariable UUID docId
    ) {
        EventDocumentDownload download = verificationService.downloadAdminDocument(id, docId);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(download.contentType()));
        headers.setContentDisposition(ContentDisposition.attachment().filename(download.filename()).build());
        return new ResponseEntity<>(download.content(), headers, HttpStatus.OK);
    }

    @PostMapping("/events/{id}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AdminEventReviewDetailDto> approveEvent(
            Authentication authentication,
            @PathVariable UUID id,
            @Valid @RequestBody(required = false) ReviewDecisionRequest request
    ) {
        User adminUser = syncUser(authentication);
        return ResponseEntity.ok(verificationService.approveEvent(adminUser, id, request));
    }

    @PostMapping("/events/{id}/publish")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AdminEventReviewDetailDto> publishApprovedEvent(
            Authentication authentication,
            @PathVariable UUID id,
            @Valid @RequestBody(required = false) ReviewDecisionRequest request
    ) {
        User adminUser = syncUser(authentication);
        return ResponseEntity.ok(verificationService.publishApprovedEvent(adminUser, id, request));
    }

    @PostMapping("/events/{id}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AdminEventReviewDetailDto> rejectEvent(
            Authentication authentication,
            @PathVariable UUID id,
            @Valid @RequestBody(required = false) ReviewDecisionRequest request
    ) {
        User adminUser = syncUser(authentication);
        return ResponseEntity.ok(verificationService.rejectEvent(adminUser, id, request));
    }

    @PostMapping("/events/{id}/request-changes")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AdminEventReviewDetailDto> requestChanges(
            Authentication authentication,
            @PathVariable UUID id,
            @Valid @RequestBody(required = false) ReviewDecisionRequest request
    ) {
        User adminUser = syncUser(authentication);
        return ResponseEntity.ok(verificationService.requestChanges(adminUser, id, request));
    }

    private User syncUser(Authentication authentication) {
        return identityService.syncAndValidateUser(
                (Jwt) authentication.getPrincipal(),
                authentication.getAuthorities()
        );
    }
}
