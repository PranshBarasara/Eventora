package com.eventora.venue;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SeatSectionRepository extends JpaRepository<SeatSection, UUID> {
    List<SeatSection> findAllByLayoutIdOrderByDisplayOrderAsc(UUID layoutId);
    void deleteAllByLayoutId(UUID layoutId);
}
