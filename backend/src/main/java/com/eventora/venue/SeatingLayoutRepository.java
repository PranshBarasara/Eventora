package com.eventora.venue;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SeatingLayoutRepository extends JpaRepository<SeatingLayout, UUID> {
    List<SeatingLayout> findAllByVenueIdOrderByNameAscVersionNumberDesc(UUID venueId);
    Optional<SeatingLayout> findByIdAndVenueOrganizerId(UUID id, UUID organizerId);
    Optional<SeatingLayout> findTopByVenueIdAndNameOrderByVersionNumberDesc(UUID venueId, String name);
}
