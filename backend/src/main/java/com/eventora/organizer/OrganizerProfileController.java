package com.eventora.organizer;

import com.eventora.common.storage.StoredObjectData;
import com.eventora.identity.IdentityService;
import com.eventora.identity.User;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/organizer/profile")
public class OrganizerProfileController {

    private final IdentityService identityService;
    private final OrganizerProfileService profileService;

    public OrganizerProfileController(
            IdentityService identityService,
            OrganizerProfileService profileService
    ) {
        this.identityService = identityService;
        this.profileService = profileService;
    }

    @PostMapping
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<OrganizerProfileResponse> createProfile(
            Authentication authentication,
            @Valid @RequestBody CreateOrganizerProfileRequest request
    ) {
        User user = syncUser(authentication);
        return ResponseEntity.status(HttpStatus.CREATED).body(profileService.createProfile(user, request));
    }

    @GetMapping
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<OrganizerProfileResponse> getProfile(Authentication authentication) {
        User user = syncUser(authentication);
        return ResponseEntity.ok(profileService.getProfile(user));
    }

    @PutMapping
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<OrganizerProfileResponse> updateProfile(
            Authentication authentication,
            @Valid @RequestBody UpdateOrganizerProfileRequest request
    ) {
        User user = syncUser(authentication);
        return ResponseEntity.ok(profileService.updateProfile(user, request));
    }

    @PostMapping(value = "/logo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<OrganizerProfileResponse> uploadLogo(
            Authentication authentication,
            @RequestPart("file") MultipartFile file
    ) {
        User user = syncUser(authentication);
        return ResponseEntity.ok(profileService.uploadLogo(user, file));
    }

    @GetMapping("/logo")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<byte[]> getLogo(Authentication authentication) {
        User user = syncUser(authentication);
        StoredObjectData logo = profileService.downloadLogo(user);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_TYPE, logo.contentType())
                .body(logo.content());
    }

    private User syncUser(Authentication authentication) {
        return identityService.syncAndValidateUser(
                (Jwt) authentication.getPrincipal(),
                authentication.getAuthorities()
        );
    }
}
