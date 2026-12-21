package com.eventora.event;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EventTypeRepository extends JpaRepository<EventType, UUID> {
    List<EventType> findAllByActiveTrueOrderBySortOrderAsc();
    Optional<EventType> findByCodeIgnoreCase(String code);
}
