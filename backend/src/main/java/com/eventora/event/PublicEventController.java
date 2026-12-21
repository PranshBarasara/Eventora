package com.eventora.event;

import com.eventora.common.storage.StoredObjectData;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/public")
public class PublicEventController {

    private final PublicEventService publicEventService;
    private final EventTaxonomyService taxonomyService;

    public PublicEventController(
            PublicEventService publicEventService,
            EventTaxonomyService taxonomyService
    ) {
        this.publicEventService = publicEventService;
        this.taxonomyService = taxonomyService;
    }

    @GetMapping("/events")
    public ResponseEntity<Page<PublicEventSummaryDto>> listPublishedEvents(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(required = false) UUID eventTypeId,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) Instant dateFrom,
            @RequestParam(required = false) Instant dateTo,
            @RequestParam(defaultValue = "date") String sortBy,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        return ResponseEntity.ok(publicEventService.searchPublishedEvents(
                query,
                categoryId,
                eventTypeId,
                city,
                dateFrom,
                dateTo,
                sortBy,
                page,
                size
        ));
    }

    @GetMapping("/events/{slug}")
    public ResponseEntity<PublicEventDetailDto> getPublishedEventBySlug(@PathVariable String slug) {
        return ResponseEntity.ok(publicEventService.getPublishedEventBySlug(slug));
    }

    @GetMapping("/events/{slug}/media/{mediaId}")
    public ResponseEntity<byte[]> getPublishedEventMedia(
            @PathVariable String slug,
            @PathVariable UUID mediaId
    ) {
        StoredObjectData data = publicEventService.getPublishedMediaContent(slug, mediaId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(data.contentType()))
                .body(data.content());
    }

    @GetMapping("/categories")
    public ResponseEntity<List<EventCategoryDto>> listCategories() {
        return ResponseEntity.ok(taxonomyService.listActiveCategories());
    }

    @GetMapping("/event-types")
    public ResponseEntity<List<EventTypeDto>> listEventTypes() {
        return ResponseEntity.ok(taxonomyService.listActiveEventTypes());
    }
}
