package com.eventora.event;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EventDocumentRepository extends JpaRepository<EventDocument, UUID> {
    List<EventDocument> findAllByEventIdOrderByCreatedAtDesc(UUID eventId);
    Optional<EventDocument> findByIdAndEventId(UUID id, UUID eventId);
}
