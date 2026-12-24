package com.eventora.venue;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SeatRepository extends JpaRepository<Seat, UUID> {
    List<Seat> findAllByLayoutIdOrderBySeatNumberAsc(UUID layoutId);

    @Modifying(flushAutomatically = true)
    @Query("DELETE FROM Seat s WHERE s.layout.id = :layoutId")
    void deleteAllByLayoutId(@Param("layoutId") UUID layoutId);

    long countByLayoutId(UUID layoutId);
}
