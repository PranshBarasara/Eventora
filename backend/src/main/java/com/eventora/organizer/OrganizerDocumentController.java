package com.eventora.organizer;

import com.eventora.identity.IdentityService;
import com.eventora.identity.User;
import com.eventora.organizer.OrganizerDocumentService.DocumentDownload;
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
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/organizer/documents")
public class OrganizerDocumentController {

    private final IdentityService identityService;
    private final OrganizerDocumentService documentService;

    public OrganizerDocumentController(
            IdentityService identityService,
            OrganizerDocumentService documentService
    ) {
        this.identityService = identityService;
        this.documentService = documentService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<OrganizerDocumentResponse> uploadDocument(
            Authentication authentication,
            @RequestParam("category") DocumentCategory category,
            @RequestPart("file") MultipartFile file
    ) {
        User user = syncUser(authentication);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(documentService.uploadDocument(user, category, file));
    }

    @GetMapping
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<List<OrganizerDocumentResponse>> listDocuments(Authentication authentication) {
        User user = syncUser(authentication);
        return ResponseEntity.ok(documentService.listDocuments(user));
    }

    @GetMapping("/{documentId}/download")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<byte[]> downloadDocument(
            Authentication authentication,
            @PathVariable UUID documentId
    ) {
        User user = syncUser(authentication);
        DocumentDownload download = documentService.downloadDocument(user, documentId);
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
