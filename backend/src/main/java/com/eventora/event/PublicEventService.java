package com.eventora.event;

import com.eventora.common.ResourceNotFoundException;
import com.eventora.common.storage.ObjectStorageService;
import com.eventora.common.storage.StoredObjectData;
import jakarta.persistence.criteria.Predicate;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PublicEventService {

    private final EventRepository eventRepository;
    private final EventMediaRepository mediaRepository;
    private final EventService eventService;
    private final ObjectStorageService storageService;

    public PublicEventService(
            EventRepository eventRepository,
            EventMediaRepository mediaRepository,
            EventService eventService,
            ObjectStorageService storageService
    ) {
        this.eventRepository = eventRepository;
        this.mediaRepository = mediaRepository;
        this.eventService = eventService;
        this.storageService = storageService;
    }

    @Transactional(readOnly = true)
    public Page<PublicEventSummaryDto> searchPublishedEvents(
            String query,
            UUID categoryId,
            UUID eventTypeId,
            String city,
            Instant dateFrom,
            Instant dateTo,
            String sortBy,
            int page,
            int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 50);

        Sort sort = "latest".equalsIgnoreCase(sortBy)
                ? Sort.by(Sort.Direction.DESC, "createdAt")
                : Sort.by(Sort.Direction.ASC, "startAt");
        Pageable pageable = PageRequest.of(safePage, safeSize, sort);

        Specification<Event> spec = (root, criteriaQuery, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("status"), EventStatus.PUBLISHED));

            if (query != null && !query.isBlank()) {
                String pattern = "%" + query.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(root.get("description")), pattern),
                        cb.like(cb.lower(root.get("venueName")), pattern),
                        cb.like(cb.lower(root.get("city")), pattern)
                ));
            }
            if (categoryId != null) {
                predicates.add(cb.equal(root.get("category").get("id"), categoryId));
            }
            if (eventTypeId != null) {
                predicates.add(cb.equal(root.get("eventType").get("id"), eventTypeId));
            }
            if (city != null && !city.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("city")), city.trim().toLowerCase()));
            }
            if (dateFrom != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("startAt"), dateFrom));
            }
            if (dateTo != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("startAt"), dateTo));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return eventRepository.findAll(spec, pageable).map(this::toSummary);
    }

    @Transactional(readOnly = true)
    public PublicEventDetailDto getPublishedEventBySlug(String slug) {
        Event event = eventRepository.findBySlugAndStatus(slug, EventStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Published event not found"));

        List<EventMediaDto> media = mediaRepository.findAllByEventIdOrderBySortOrderAscCreatedAtAsc(event.getId())
                .stream()
                .map(m -> new EventMediaDto(
                        m.getId(),
                        m.getMediaType(),
                        m.getOriginalFilename(),
                        m.getContentType(),
                        m.getFileSize(),
                        m.getSortOrder(),
                        m.getCreatedAt()
                ))
                .toList();

        return new PublicEventDetailDto(
                event.getId(),
                event.getTitle(),
                event.getSlug(),
                event.getDescription(),
                event.getOrganizer().getOrganizationName(),
                event.getCategory().getName(),
                event.getEventType().getName(),
                event.getCustomEventTypeLabel(),
                event.getLanguage(),
                eventService.parseTags(event.getTags()),
                event.getStartAt(),
                event.getEndAt(),
                event.getTimezone(),
                event.getVenueName(),
                event.getAddress(),
                event.getCity(),
                event.getState(),
                event.getCountry(),
                event.getLatitude(),
                event.getLongitude(),
                event.getSeatingMode(),
                event.getInitialTicketSetup(),
                event.getRegistrationRequirements(),
                media
        );
    }

    @Transactional(readOnly = true)
    public StoredObjectData getPublishedMediaContent(String slug, UUID mediaId) {
        Event event = eventRepository.findBySlugAndStatus(slug, EventStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Published event not found"));
        EventMedia media = mediaRepository.findByIdAndEventId(mediaId, event.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Event media not found"));
        return storageService.getObject(media.getObjectKey());
    }

    private PublicEventSummaryDto toSummary(Event event) {
        UUID posterId = mediaRepository.findAllByEventIdOrderBySortOrderAscCreatedAtAsc(event.getId())
                .stream()
                .filter(m -> m.getMediaType() == EventMediaType.POSTER)
                .map(EventMedia::getId)
                .findFirst()
                .orElse(null);

        return new PublicEventSummaryDto(
                event.getId(),
                event.getTitle(),
                event.getSlug(),
                event.getCategory().getName(),
                event.getEventType().getName(),
                event.getCustomEventTypeLabel(),
                event.getStartAt(),
                event.getEndAt(),
                event.getTimezone(),
                event.getVenueName(),
                event.getCity(),
                event.getCountry(),
                event.getSeatingMode(),
                posterId
        );
    }
}
