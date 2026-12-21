package com.eventora.event;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface EventRepository extends JpaRepository<Event, UUID>, JpaSpecificationExecutor<Event> {
    List<Event> findAllByOrganizerIdOrderByUpdatedAtDesc(UUID organizerId);
    Optional<Event> findByIdAndOrganizerId(UUID id, UUID organizerId);
    Optional<Event> findBySlugAndStatus(String slug, EventStatus status);
    boolean existsBySlug(String slug);
    List<Event> findAllByStatusInOrderBySubmittedAtDescUpdatedAtDesc(Collection<EventStatus> statuses);
    List<Event> findAllByStatusOrderBySubmittedAtDescUpdatedAtDesc(EventStatus status);
    long countByStatus(EventStatus status);
}
