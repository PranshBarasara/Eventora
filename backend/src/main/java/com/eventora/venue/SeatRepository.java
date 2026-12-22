package com.eventora.venue;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SeatRepository extends JpaRepository<Seat, UUID> {
    List<Seat> findAllByLayoutIdOrderBySeatNumberAsc(UUID layoutId);
    void deleteAllByLayoutId(UUID layoutId);
    long countByLayoutId(UUID layoutId);
}
