package com.eventora.verification;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EventReviewRepository extends JpaRepository<EventReview, UUID> {
    List<EventReview> findAllByEventIdOrderByCreatedAtDesc(UUID eventId);
}
