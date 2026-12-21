package com.eventora.event;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EventCategoryRepository extends JpaRepository<EventCategory, UUID> {
    List<EventCategory> findAllByActiveTrueOrderByNameAsc();
    Optional<EventCategory> findByCodeIgnoreCase(String code);
}
