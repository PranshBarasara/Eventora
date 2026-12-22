package com.eventora.venue;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EventSeatInventoryRepository extends JpaRepository<EventSeatInventory, UUID> {
    List<EventSeatInventory> findAllByEventId(UUID eventId);
    List<EventSeatInventory> findAllByEventIdAndStatus(UUID eventId, EventSeatStatus status);
    boolean existsByEventIdAndStatusIn(UUID eventId, Collection<EventSeatStatus> statuses);
    void deleteAllByEventId(UUID eventId);

    @Modifying
    @Query("UPDATE EventSeatInventory i SET i.status = 'RESERVED', i.reservedUntil = :reservedUntil, i.updatedAt = :now " +
           "WHERE i.event.id = :eventId AND i.seat.id = :seatId AND i.status = 'AVAILABLE'")
    int reserveSeatIfAvailable(
            @Param("eventId") UUID eventId,
            @Param("seatId") UUID seatId,
            @Param("reservedUntil") Instant reservedUntil,
            @Param("now") Instant now
    );
}
