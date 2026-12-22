package com.eventora.venue;

import com.eventora.identity.IdentityService;
import com.eventora.identity.User;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/organizer")
public class OrganizerVenueController {

    private final IdentityService identityService;
    private final VenueSeatingService venueSeatingService;

    public OrganizerVenueController(
            IdentityService identityService,
            VenueSeatingService venueSeatingService
    ) {
        this.identityService = identityService;
        this.venueSeatingService = venueSeatingService;
    }

    @PostMapping("/venues")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<VenueDto> createVenue(
            Authentication authentication,
            @Valid @RequestBody SaveVenueRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(venueSeatingService.createVenue(syncUser(authentication), request));
    }

    @GetMapping("/venues")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<List<VenueDto>> listVenues(Authentication authentication) {
        return ResponseEntity.ok(venueSeatingService.listVenues(syncUser(authentication)));
    }

    @GetMapping("/venues/{id}")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<VenueDto> getVenue(
            Authentication authentication,
            @PathVariable UUID id
    ) {
        return ResponseEntity.ok(venueSeatingService.getVenue(syncUser(authentication), id));
    }

    @PutMapping("/venues/{id}")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<VenueDto> updateVenue(
            Authentication authentication,
            @PathVariable UUID id,
            @Valid @RequestBody SaveVenueRequest request
    ) {
        return ResponseEntity.ok(venueSeatingService.updateVenue(syncUser(authentication), id, request));
    }

    @PostMapping("/venues/{id}/layouts")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<SeatingLayoutDto> createLayout(
            Authentication authentication,
            @PathVariable UUID id,
            @Valid @RequestBody CreateLayoutRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(venueSeatingService.createLayout(syncUser(authentication), id, request));
    }

    @GetMapping("/venues/{id}/layouts")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<List<SeatingLayoutDto>> listLayouts(
            Authentication authentication,
            @PathVariable UUID id
    ) {
        return ResponseEntity.ok(venueSeatingService.listVenueLayouts(syncUser(authentication), id));
    }

    @GetMapping("/layouts/{layoutId}")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<SeatingLayoutDto> getLayout(
            Authentication authentication,
            @PathVariable UUID layoutId
    ) {
        return ResponseEntity.ok(venueSeatingService.getLayout(syncUser(authentication), layoutId));
    }

    @PostMapping("/layouts/{layoutId}/generate-grid")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<SeatingLayoutDto> generateGrid(
            Authentication authentication,
            @PathVariable UUID layoutId,
            @Valid @RequestBody GenerateGridRequest request
    ) {
        return ResponseEntity.ok(venueSeatingService.generateGrid(syncUser(authentication), layoutId, request));
    }

    @PutMapping("/layouts/{layoutId}/rows")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<SeatingLayoutDto> saveCustomRows(
            Authentication authentication,
            @PathVariable UUID layoutId,
            @Valid @RequestBody SaveCustomRowsRequest request
    ) {
        return ResponseEntity.ok(venueSeatingService.saveCustomRows(syncUser(authentication), layoutId, request));
    }

    @PostMapping("/layouts/{layoutId}/publish-version")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<SeatingLayoutDto> publishLayoutVersion(
            Authentication authentication,
            @PathVariable UUID layoutId
    ) {
        return ResponseEntity.ok(venueSeatingService.publishLayoutVersion(syncUser(authentication), layoutId));
    }

    @PostMapping("/layouts/{layoutId}/new-version")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<SeatingLayoutDto> createNewVersion(
            Authentication authentication,
            @PathVariable UUID layoutId
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(venueSeatingService.createNewLayoutVersion(syncUser(authentication), layoutId));
    }

    @PutMapping("/events/{eventId}/seating-layout")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<PublicEventSeatingResponse> attachLayoutToEvent(
            Authentication authentication,
            @PathVariable UUID eventId,
            @RequestParam UUID layoutId
    ) {
        return ResponseEntity.ok(venueSeatingService.attachLayoutToEvent(syncUser(authentication), eventId, layoutId));
    }

    private User syncUser(Authentication authentication) {
        return identityService.syncAndValidateUser(
                (Jwt) authentication.getPrincipal(),
                authentication.getAuthorities()
        );
    }
}
