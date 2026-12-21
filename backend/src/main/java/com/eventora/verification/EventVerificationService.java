package com.eventora.verification;

import com.eventora.common.BusinessException;
import com.eventora.common.ForbiddenOperationException;
import com.eventora.common.ResourceNotFoundException;
import com.eventora.common.storage.ObjectStorageService;
import com.eventora.common.storage.StoredObjectData;
import com.eventora.event.Event;
import com.eventora.event.EventDocument;
import com.eventora.event.EventDocumentRepository;
import com.eventora.event.EventMedia;
import com.eventora.event.EventMediaRepository;
import com.eventora.event.EventMediaService.EventDocumentDownload;
import com.eventora.event.EventRepository;
import com.eventora.event.EventResponse;
import com.eventora.event.EventService;
import com.eventora.event.EventStatus;
import com.eventora.event.EventSubmittedApplicationEvent;
import com.eventora.identity.User;
import com.eventora.identity.UserRepository;
import com.eventora.organizer.Organizer;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.context.event.EventListener;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EventVerificationService {

    private static final Set<EventStatus> QUEUE_STATUSES = Set.of(
            EventStatus.PENDING_REVIEW,
            EventStatus.CHANGES_REQUESTED,
            EventStatus.APPROVED,
            EventStatus.PUBLISHED,
            EventStatus.REJECTED
    );

    private final EventRepository eventRepository;
    private final EventReviewRepository reviewRepository;
    private final EventMediaRepository mediaRepository;
    private final EventDocumentRepository documentRepository;
    private final UserRepository userRepository;
    private final EventService eventService;
    private final ObjectStorageService storageService;

    public EventVerificationService(
            EventRepository eventRepository,
            EventReviewRepository reviewRepository,
            EventMediaRepository mediaRepository,
            EventDocumentRepository documentRepository,
            UserRepository userRepository,
            EventService eventService,
            ObjectStorageService storageService
    ) {
        this.eventRepository = eventRepository;
        this.reviewRepository = reviewRepository;
        this.mediaRepository = mediaRepository;
        this.documentRepository = documentRepository;
        this.userRepository = userRepository;
        this.eventService = eventService;
        this.storageService = storageService;
    }

    @EventListener
    @Transactional
    public void onEventSubmitted(EventSubmittedApplicationEvent submitted) {
        Event event = eventRepository.findById(submitted.eventId()).orElse(null);
        User actor = userRepository.findById(submitted.actorUserId()).orElse(null);
        if (event != null && actor != null) {
            recordReview(event, actor, EventReviewAction.SUBMITTED, null, "Submitted for admin verification.");
        }
    }

    @Transactional(readOnly = true)
    public AdminReviewDashboardSummaryDto getReviewQueue(EventStatus statusFilter) {
        List<Event> events = statusFilter == null
                ? eventRepository.findAllByStatusInOrderBySubmittedAtDescUpdatedAtDesc(QUEUE_STATUSES)
                : eventRepository.findAllByStatusOrderBySubmittedAtDescUpdatedAtDesc(statusFilter);

        List<AdminEventReviewQueueItemDto> items = events.stream()
                .map(e -> new AdminEventReviewQueueItemDto(
                        e.getId(),
                        e.getTitle(),
                        e.getSlug(),
                        e.getOrganizer().getId(),
                        e.getOrganizer().getOrganizationName(),
                        e.getCategory().getName(),
                        e.getEventType().getName(),
                        e.getCustomEventTypeLabel(),
                        e.getCity(),
                        e.getCountry(),
                        e.getStartAt(),
                        e.getStatus(),
                        e.getSubmittedAt(),
                        e.getReviewedAt(),
                        e.getPublishedAt()
                ))
                .toList();

        return new AdminReviewDashboardSummaryDto(
                eventRepository.countByStatus(EventStatus.PENDING_REVIEW),
                eventRepository.countByStatus(EventStatus.APPROVED),
                eventRepository.countByStatus(EventStatus.PUBLISHED),
                eventRepository.countByStatus(EventStatus.REJECTED),
                eventRepository.countByStatus(EventStatus.CHANGES_REQUESTED),
                items
        );
    }

    @Transactional(readOnly = true)
    public AdminEventReviewDetailDto getReviewDetail(UUID eventId) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found"));
        Organizer organizer = event.getOrganizer();
        List<EventReviewDto> history = reviewRepository.findAllByEventIdOrderByCreatedAtDesc(event.getId())
                .stream()
                .map(this::toReviewDto)
                .toList();

        return new AdminEventReviewDetailDto(
                eventService.toResponse(event),
                organizer.getUser().getId(),
                organizer.getEmail(),
                organizer.getPhone(),
                organizer.getCity(),
                organizer.getCountry(),
                organizer.getStatus(),
                history
        );
    }

    @Transactional(readOnly = true)
    public StoredObjectData getAdminMediaContent(UUID eventId, UUID mediaId) {
        EventMedia media = mediaRepository.findByIdAndEventId(mediaId, eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event media not found"));
        return storageService.getObject(media.getObjectKey());
    }

    @Transactional(readOnly = true)
    public EventDocumentDownload downloadAdminDocument(UUID eventId, UUID docId) {
        EventDocument doc = documentRepository.findByIdAndEventId(docId, eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event document not found"));
        StoredObjectData data = storageService.getObject(doc.getObjectKey());
        return new EventDocumentDownload(doc.getOriginalFilename(), data.contentType(), data.content());
    }

    @Transactional
    public AdminEventReviewDetailDto approveEvent(User adminUser, UUID eventId, ReviewDecisionRequest request) {
        Event event = requireReviewableEvent(adminUser, eventId, EventStatus.PENDING_REVIEW);

        Instant now = Instant.now();
        event.setStatus(EventStatus.APPROVED);
        event.setReviewedAt(now);
        String notes = normalize(request == null ? null : request.notes());
        event.setLatestReviewNotes(notes);
        eventRepository.save(event);

        recordReview(event, adminUser, EventReviewAction.APPROVED, normalize(request == null ? null : request.reason()), notes);

        if (request != null && Boolean.TRUE.equals(request.publishImmediately())) {
            event.setStatus(EventStatus.PUBLISHED);
            event.setPublishedAt(now);
            eventRepository.save(event);
            recordReview(event, adminUser, EventReviewAction.PUBLISHED, null, "Published upon approval.");
        }

        return getReviewDetail(eventId);
    }

    @Transactional
    public AdminEventReviewDetailDto publishApprovedEvent(User adminUser, UUID eventId, ReviewDecisionRequest request) {
        Event event = requireReviewableEvent(adminUser, eventId, EventStatus.APPROVED);

        event.setStatus(EventStatus.PUBLISHED);
        event.setPublishedAt(Instant.now());
        eventRepository.save(event);

        String notes = normalize(request == null ? null : request.notes());
        recordReview(event, adminUser, EventReviewAction.PUBLISHED, null, notes == null ? "Event published." : notes);
        return getReviewDetail(eventId);
    }

    @Transactional
    public AdminEventReviewDetailDto rejectEvent(User adminUser, UUID eventId, ReviewDecisionRequest request) {
        Event event = requireReviewableEvent(adminUser, eventId, EventStatus.PENDING_REVIEW);
        String remarks = requireRemarks(request, "Rejection reason or notes are required");

        event.setStatus(EventStatus.REJECTED);
        event.setReviewedAt(Instant.now());
        event.setLatestReviewNotes(remarks);
        eventRepository.save(event);

        recordReview(
                event,
                adminUser,
                EventReviewAction.REJECTED,
                normalize(request.reason()),
                normalize(request.notes())
        );
        return getReviewDetail(eventId);
    }

    @Transactional
    public AdminEventReviewDetailDto requestChanges(User adminUser, UUID eventId, ReviewDecisionRequest request) {
        Event event = requireReviewableEvent(adminUser, eventId, EventStatus.PENDING_REVIEW);
        String remarks = requireRemarks(request, "Remarks describing required changes are required");

        event.setStatus(EventStatus.CHANGES_REQUESTED);
        event.setReviewedAt(Instant.now());
        event.setLatestReviewNotes(remarks);
        eventRepository.save(event);

        recordReview(
                event,
                adminUser,
                EventReviewAction.CHANGES_REQUESTED,
                normalize(request.reason()),
                normalize(request.notes())
        );
        return getReviewDetail(eventId);
    }

    @Transactional
    public EventResponse resubmitEvent(User organizerUser, UUID eventId, String notes) {
        Event event = eventService.requireOwnedEvent(organizerUser, eventId);
        if (event.getStatus() != EventStatus.CHANGES_REQUESTED) {
            throw new BusinessException(
                    "Only events in CHANGES_REQUESTED status can be resubmitted",
                    HttpStatus.CONFLICT
            );
        }

        event.setStatus(EventStatus.PENDING_REVIEW);
        event.setSubmittedAt(Instant.now());
        Event saved = eventRepository.save(event);

        recordReview(
                saved,
                organizerUser,
                EventReviewAction.RESUBMITTED,
                null,
                normalize(notes) == null ? "Resubmitted after addressing requested changes." : normalize(notes)
        );
        return eventService.toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<EventReviewDto> getOrganizerEventReviews(User organizerUser, UUID eventId) {
        Event event = eventService.requireOwnedEvent(organizerUser, eventId);
        return reviewRepository.findAllByEventIdOrderByCreatedAtDesc(event.getId())
                .stream()
                .map(this::toReviewDto)
                .toList();
    }

    private Event requireReviewableEvent(User adminUser, UUID eventId, EventStatus expectedStatus) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found"));
        if (event.getOrganizer().getUser().getId().equals(adminUser.getId())) {
            throw new ForbiddenOperationException("Organizers cannot review or approve their own events");
        }
        if (event.getStatus() != expectedStatus) {
            throw new BusinessException(
                    "Event must be in " + expectedStatus + " status for this action (current: " + event.getStatus() + ")",
                    HttpStatus.CONFLICT
            );
        }
        return event;
    }

    private void recordReview(
            Event event,
            User actor,
            EventReviewAction action,
            String reason,
            String notes
    ) {
        EventReview review = new EventReview(UUID.randomUUID(), event, actor, action, reason, notes);
        reviewRepository.save(review);
    }

    private EventReviewDto toReviewDto(EventReview review) {
        return new EventReviewDto(
                review.getId(),
                review.getEvent().getId(),
                review.getActorUser().getId(),
                review.getActorUser().getFullName(),
                review.getActorUser().getEmail(),
                review.getAction(),
                review.getReason(),
                review.getNotes(),
                review.getCreatedAt()
        );
    }

    private String requireRemarks(ReviewDecisionRequest request, String message) {
        String reason = request == null ? null : normalize(request.reason());
        String notes = request == null ? null : normalize(request.notes());
        if (reason == null && notes == null) {
            throw new BusinessException(message, HttpStatus.BAD_REQUEST);
        }
        return notes != null ? notes : reason;
    }

    private String normalize(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
