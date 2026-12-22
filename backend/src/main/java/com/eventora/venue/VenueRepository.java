package com.eventora.venue;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VenueRepository extends JpaRepository<Venue, UUID> {
    List<Venue> findAllByOrganizerIdOrderByNameAsc(UUID organizerId);
    Optional<Venue> findByIdAndOrganizerId(UUID id, UUID organizerId);
}
