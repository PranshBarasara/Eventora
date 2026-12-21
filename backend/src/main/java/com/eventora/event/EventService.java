package com.eventora.event;

import com.eventora.common.BusinessException;
import com.eventora.common.ForbiddenOperationException;
import com.eventora.common.ResourceNotFoundException;
import com.eventora.identity.User;
import com.eventora.organizer.Organizer;
import com.eventora.organizer.OrganizerProfileService;
import com.eventora.organizer.OrganizerStatus;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EventService {

    private static final Set<EventStatus> EDITABLE_STATUSES = Set.of(
            EventStatus.DRAFT,
            EventStatus.CHANGES_REQUESTED,
            EventStatus.REJECTED
    );

    private static final Set<EventStatus> SUBMITTABLE_STATUSES = Set.of(
            EventStatus.DRAFT,
            EventStatus.CHANGES_REQUESTED
    );

    private final EventRepository eventRepository;
    private final EventCategoryRepository categoryRepository;
    private final EventTypeRepository eventTypeRepository;
    private final EventMediaRepository mediaRepository;
    private final EventDocumentRepository documentRepository;
    private final OrganizerProfileService organizerProfileService;
    private final ObjectMapper objectMapper;
    private final ApplicationEventPublisher eventPublisher;

    public EventService(
            EventRepository eventRepository,
            EventCategoryRepository categoryRepository,
            EventTypeRepository eventTypeRepository,
            EventMediaRepository mediaRepository,
            EventDocumentRepository documentRepository,
            OrganizerProfileService organizerProfileService,
            ObjectMapper objectMapper,
            ApplicationEventPublisher eventPublisher
    ) {
        this.eventRepository = eventRepository;
        this.categoryRepository = categoryRepository;
        this.eventTypeRepository = eventTypeRepository;
        this.mediaRepository = mediaRepository;
        this.documentRepository = documentRepository;
        this.organizerProfileService = organizerProfileService;
        this.objectMapper = objectMapper;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public EventResponse createEvent(User user, SaveEventRequest request) {
        Organizer organizer = organizerProfileService.requireOrganizer(user);
        organizerProfileService.ensureNotSuspended(organizer);

        Event event = new Event(UUID.randomUUID(), organizer, EventStatus.DRAFT);
        applyRequest(event, request);
        event.setSlug(generateUniqueSlug(request.title()));

        return toResponse(eventRepository.save(event));
    }

    @Transactional(readOnly = true)
    public List<EventResponse> listOrganizerEvents(User user) {
        Organizer organizer = organizerProfileService.requireOrganizer(user);
        return eventRepository.findAllByOrganizerIdOrderByUpdatedAtDesc(organizer.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public EventResponse getOrganizerEvent(User user, UUID eventId) {
        Event event = requireOwnedEvent(user, eventId);
        return toResponse(event);
    }

    @Transactional
    public EventResponse updateEvent(User user, UUID eventId, SaveEventRequest request) {
        Event event = requireOwnedEvent(user, eventId);
        organizerProfileService.ensureNotSuspended(event.getOrganizer());

        if (!EDITABLE_STATUSES.contains(event.getStatus())) {
            throw new BusinessException(
                    "Event cannot be edited while in status " + event.getStatus(),
                    HttpStatus.CONFLICT
            );
        }

        applyRequest(event, request);
        return toResponse(eventRepository.save(event));
    }

    @Transactional
    public void deleteDraft(User user, UUID eventId) {
        Event event = requireOwnedEvent(user, eventId);
        if (event.getStatus() != EventStatus.DRAFT) {
            throw new BusinessException("Only draft events can be deleted", HttpStatus.CONFLICT);
        }
        eventRepository.delete(event);
    }

    @Transactional
    public EventResponse duplicateEvent(User user, UUID eventId) {
        Event source = requireOwnedEvent(user, eventId);
        organizerProfileService.ensureNotSuspended(source.getOrganizer());

        Event copy = new Event(UUID.randomUUID(), source.getOrganizer(), EventStatus.DRAFT);
        copy.setCategory(source.getCategory());
        copy.setEventType(source.getEventType());
        copy.setCustomEventTypeLabel(source.getCustomEventTypeLabel());
        copy.setTitle(source.getTitle() + " (Copy)");
        copy.setSlug(generateUniqueSlug(copy.getTitle()));
        copy.setDescription(source.getDescription());
        copy.setLanguage(source.getLanguage());
        copy.setTags(source.getTags());
        copy.setStartAt(source.getStartAt());
        copy.setEndAt(source.getEndAt());
        copy.setTimezone(source.getTimezone());
        copy.setVenueName(source.getVenueName());
        copy.setAddress(source.getAddress());
        copy.setCity(source.getCity());
        copy.setState(source.getState());
        copy.setCountry(source.getCountry());
        copy.setLatitude(source.getLatitude());
        copy.setLongitude(source.getLongitude());
        copy.setSeatingMode(source.getSeatingMode());
        copy.setInitialTicketSetup(source.getInitialTicketSetup());
        copy.setRegistrationRequirements(source.getRegistrationRequirements());

        return toResponse(eventRepository.save(copy));
    }

    @Transactional
    public EventResponse submitForReview(User user, UUID eventId) {
        Event event = requireOwnedEvent(user, eventId);
        Organizer organizer = event.getOrganizer();
        organizerProfileService.ensureNotSuspended(organizer);
        if (organizer.getStatus() == OrganizerStatus.REJECTED) {
            throw new ForbiddenOperationException("Rejected organizer accounts cannot submit events");
        }

        if (!SUBMITTABLE_STATUSES.contains(event.getStatus())) {
            throw new BusinessException(
                    "Event in status " + event.getStatus() + " cannot be submitted for review",
                    HttpStatus.CONFLICT
            );
        }

        event.setStatus(EventStatus.PENDING_REVIEW);
        event.setSubmittedAt(java.time.Instant.now());
        Event saved = eventRepository.save(event);
        eventPublisher.publishEvent(new EventSubmittedApplicationEvent(saved.getId(), user.getId()));
        return toResponse(saved);
    }

    public Event requireOwnedEvent(User user, UUID eventId) {
        Organizer organizer = organizerProfileService.requireOrganizer(user);
        return eventRepository.findByIdAndOrganizerId(eventId, organizer.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Event not found for this organizer"));
    }

    public EventResponse toResponse(Event event) {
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

        List<EventDocumentDto> documents = documentRepository.findAllByEventIdOrderByCreatedAtDesc(event.getId())
                .stream()
                .map(d -> new EventDocumentDto(
                        d.getId(),
                        d.getDocumentType(),
                        d.getOriginalFilename(),
                        d.getContentType(),
                        d.getFileSize(),
                        d.getCreatedAt()
                ))
                .toList();

        return new EventResponse(
                event.getId(),
                event.getOrganizer().getId(),
                event.getOrganizer().getOrganizationName(),
                event.getCategory().getId(),
                event.getCategory().getName(),
                event.getEventType().getId(),
                event.getEventType().getCode(),
                event.getEventType().getName(),
                event.getCustomEventTypeLabel(),
                event.getTitle(),
                event.getSlug(),
                event.getDescription(),
                event.getLanguage(),
                parseTags(event.getTags()),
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
                event.getStatus(),
                event.getSubmittedAt(),
                event.getReviewedAt(),
                event.getPublishedAt(),
                event.getLatestReviewNotes(),
                media,
                documents,
                event.getCreatedAt(),
                event.getUpdatedAt()
        );
    }

    public List<String> parseTags(String rawTags) {
        try {
            return objectMapper.readValue(rawTags, new TypeReference<List<String>>() {});
        } catch (Exception ex) {
            return List.of();
        }
    }

    private void applyRequest(Event event, SaveEventRequest request) {
        if (!request.endAt().isAfter(request.startAt())) {
            throw new BusinessException("Event end time must be after start time", HttpStatus.BAD_REQUEST);
        }

        validateTimezone(request.timezone());

        EventCategory category = categoryRepository.findById(request.categoryId())
                .filter(EventCategory::isActive)
                .orElseThrow(() -> new BusinessException("Invalid or inactive event category", HttpStatus.BAD_REQUEST));

        EventType eventType = eventTypeRepository.findById(request.eventTypeId())
                .filter(EventType::isActive)
                .orElseThrow(() -> new BusinessException("Invalid or inactive event type", HttpStatus.BAD_REQUEST));

        String customLabel = null;
        if ("OTHER".equalsIgnoreCase(eventType.getCode())) {
            if (request.customEventTypeLabel() == null || request.customEventTypeLabel().isBlank()) {
                throw new BusinessException("Custom event type name is required when Other is selected", HttpStatus.BAD_REQUEST);
            }
            customLabel = request.customEventTypeLabel().trim();
        }

        event.setCategory(category);
        event.setEventType(eventType);
        event.setCustomEventTypeLabel(customLabel);
        event.setTitle(request.title().trim());
        event.setDescription(request.description().trim());
        event.setLanguage(request.language().trim());
        event.setTags(serializeTags(request.tags()));
        event.setStartAt(request.startAt());
        event.setEndAt(request.endAt());
        event.setTimezone(request.timezone().trim());
        event.setVenueName(request.venueName().trim());
        event.setAddress(request.address().trim());
        event.setCity(request.city().trim());
        event.setState(request.state().trim());
        event.setCountry(request.country().trim());
        event.setLatitude(request.latitude());
        event.setLongitude(request.longitude());
        event.setSeatingMode(request.seatingMode());
        event.setInitialTicketSetup(normalizeOptional(request.initialTicketSetup()));
        event.setRegistrationRequirements(normalizeOptional(request.registrationRequirements()));
    }

    private void validateTimezone(String timezone) {
        try {
            ZoneId.of(timezone.trim());
        } catch (Exception ex) {
            throw new BusinessException("Invalid IANA timezone: " + timezone, HttpStatus.BAD_REQUEST);
        }
    }

    private String generateUniqueSlug(String title) {
        String base = title.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
        if (base.isBlank()) {
            base = "event";
        }
        if (base.length() > 180) {
            base = base.substring(0, 180);
        }
        String candidate = base;
        while (eventRepository.existsBySlug(candidate)) {
            candidate = base + "-" + UUID.randomUUID().toString().substring(0, 6);
        }
        return candidate;
    }

    private String serializeTags(List<String> tags) {
        List<String> cleaned = tags == null
                ? List.of()
                : tags.stream()
                        .filter(t -> t != null && !t.isBlank())
                        .map(String::trim)
                        .distinct()
                        .toList();
        try {
            return objectMapper.writeValueAsString(cleaned);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to serialize event tags", ex);
        }
    }

    private String normalizeOptional(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
