package com.eventora.event;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EventMediaRepository extends JpaRepository<EventMedia, UUID> {
    List<EventMedia> findAllByEventIdOrderBySortOrderAscCreatedAtAsc(UUID eventId);
    Optional<EventMedia> findByIdAndEventId(UUID id, UUID eventId);
    void deleteAllByEventIdAndMediaType(UUID eventId, EventMediaType mediaType);
}
