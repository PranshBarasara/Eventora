package com.eventora.event;

import com.eventora.common.storage.StoredObjectData;
import com.eventora.event.EventMediaService.EventDocumentDownload;
import com.eventora.identity.IdentityService;
import com.eventora.identity.User;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/organizer/events")
public class OrganizerEventController {

    private final IdentityService identityService;
    private final EventService eventService;
    private final EventMediaService eventMediaService;

    public OrganizerEventController(
            IdentityService identityService,
            EventService eventService,
            EventMediaService eventMediaService
    ) {
        this.identityService = identityService;
        this.eventService = eventService;
        this.eventMediaService = eventMediaService;
    }

    @PostMapping
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<EventResponse> createEvent(
            Authentication authentication,
            @Valid @RequestBody SaveEventRequest request
    ) {
        User user = syncUser(authentication);
        return ResponseEntity.status(HttpStatus.CREATED).body(eventService.createEvent(user, request));
    }

    @GetMapping
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<List<EventResponse>> listEvents(Authentication authentication) {
        User user = syncUser(authentication);
        return ResponseEntity.ok(eventService.listOrganizerEvents(user));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<EventResponse> getEvent(
            Authentication authentication,
            @PathVariable UUID id
    ) {
        User user = syncUser(authentication);
        return ResponseEntity.ok(eventService.getOrganizerEvent(user, id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<EventResponse> updateEvent(
            Authentication authentication,
            @PathVariable UUID id,
            @Valid @RequestBody SaveEventRequest request
    ) {
        User user = syncUser(authentication);
        return ResponseEntity.ok(eventService.updateEvent(user, id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<Void> deleteDraft(
            Authentication authentication,
            @PathVariable UUID id
    ) {
        User user = syncUser(authentication);
        eventService.deleteDraft(user, id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/duplicate")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<EventResponse> duplicateEvent(
            Authentication authentication,
            @PathVariable UUID id
    ) {
        User user = syncUser(authentication);
        return ResponseEntity.status(HttpStatus.CREATED).body(eventService.duplicateEvent(user, id));
    }

    @PostMapping("/{id}/submit")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<EventResponse> submitForReview(
            Authentication authentication,
            @PathVariable UUID id
    ) {
        User user = syncUser(authentication);
        return ResponseEntity.ok(eventService.submitForReview(user, id));
    }

    @PostMapping(value = "/{id}/media", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<EventMediaDto> uploadMedia(
            Authentication authentication,
            @PathVariable UUID id,
            @RequestParam("mediaType") EventMediaType mediaType,
            @RequestPart("file") MultipartFile file
    ) {
        User user = syncUser(authentication);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(eventMediaService.uploadMedia(user, id, mediaType, file));
    }

    @GetMapping("/{id}/media/{mediaId}/content")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<byte[]> getMediaContent(
            Authentication authentication,
            @PathVariable UUID id,
            @PathVariable UUID mediaId
    ) {
        User user = syncUser(authentication);
        StoredObjectData data = eventMediaService.getOrganizerMediaContent(user, id, mediaId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(data.contentType()))
                .body(data.content());
    }

    @DeleteMapping("/{id}/media/{mediaId}")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<Void> deleteMedia(
            Authentication authentication,
            @PathVariable UUID id,
            @PathVariable UUID mediaId
    ) {
        User user = syncUser(authentication);
        eventMediaService.deleteMedia(user, id, mediaId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping(value = "/{id}/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<EventDocumentDto> uploadDocument(
            Authentication authentication,
            @PathVariable UUID id,
            @RequestParam(value = "documentType", required = false) String documentType,
            @RequestPart("file") MultipartFile file
    ) {
        User user = syncUser(authentication);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(eventMediaService.uploadDocument(user, id, documentType, file));
    }

    @GetMapping("/{id}/documents/{docId}/download")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<byte[]> downloadDocument(
            Authentication authentication,
            @PathVariable UUID id,
            @PathVariable UUID docId
    ) {
        User user = syncUser(authentication);
        EventDocumentDownload download = eventMediaService.downloadDocument(user, id, docId);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(download.contentType()));
        headers.setContentDisposition(ContentDisposition.attachment().filename(download.filename()).build());
        return new ResponseEntity<>(download.content(), headers, HttpStatus.OK);
    }

    private User syncUser(Authentication authentication) {
        return identityService.syncAndValidateUser(
                (Jwt) authentication.getPrincipal(),
                authentication.getAuthorities()
        );
    }
}
