package com.eventora.venue;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SeatingLayoutRowRepository extends JpaRepository<SeatingLayoutRow, UUID> {
    List<SeatingLayoutRow> findAllByLayoutIdOrderByDisplayOrderAsc(UUID layoutId);

    @Modifying(flushAutomatically = true)
    @Query("DELETE FROM SeatingLayoutRow r WHERE r.layout.id = :layoutId")
    void deleteAllByLayoutId(@Param("layoutId") UUID layoutId);
}
