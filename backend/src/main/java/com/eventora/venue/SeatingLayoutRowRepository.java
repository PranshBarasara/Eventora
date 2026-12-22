package com.eventora.venue;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SeatingLayoutRowRepository extends JpaRepository<SeatingLayoutRow, UUID> {
    List<SeatingLayoutRow> findAllByLayoutIdOrderByDisplayOrderAsc(UUID layoutId);
    void deleteAllByLayoutId(UUID layoutId);
}
