package com.eventora.organizer;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrganizerDocumentRepository extends JpaRepository<OrganizerDocument, UUID> {
    List<OrganizerDocument> findAllByOrganizerIdOrderByCreatedAtDesc(UUID organizerId);
    Optional<OrganizerDocument> findByIdAndOrganizerId(UUID id, UUID organizerId);
}
