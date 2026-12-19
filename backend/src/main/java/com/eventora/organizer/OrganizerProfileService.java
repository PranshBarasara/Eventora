package com.eventora.organizer;

import com.eventora.common.BusinessException;
import com.eventora.common.ForbiddenOperationException;
import com.eventora.common.ResourceNotFoundException;
import com.eventora.common.storage.ObjectStorageService;
import com.eventora.common.storage.StorageProperties;
import com.eventora.common.storage.StoredObjectData;
import com.eventora.identity.User;
import java.io.IOException;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class OrganizerProfileService {

    private static final Set<String> ALLOWED_LOGO_TYPES = Set.of(
            "image/png",
            "image/jpeg",
            "image/webp"
    );

    private final OrganizerRepository organizerRepository;
    private final ObjectStorageService storageService;
    private final StorageProperties storageProperties;

    public OrganizerProfileService(
            OrganizerRepository organizerRepository,
            ObjectStorageService storageService,
            StorageProperties storageProperties
    ) {
        this.organizerRepository = organizerRepository;
        this.storageService = storageService;
        this.storageProperties = storageProperties;
    }

    @Transactional
    public OrganizerProfileResponse createProfile(User user, CreateOrganizerProfileRequest request) {
        if (organizerRepository.existsByUserId(user.getId())) {
            throw new BusinessException("Organizer profile already exists for this user", HttpStatus.CONFLICT);
        }

        Organizer organizer = new Organizer(
                UUID.randomUUID(),
                user,
                request.organizationName().trim(),
                request.organizationType(),
                request.contactPerson().trim(),
                request.email().trim(),
                request.phone().trim(),
                request.address().trim(),
                request.city().trim(),
                request.state().trim(),
                request.country().trim(),
                request.postalCode().trim(),
                normalizeOptional(request.website()),
                normalizeOptional(request.description()),
                OrganizerStatus.PENDING
        );

        return toResponse(organizerRepository.save(organizer));
    }

    @Transactional(readOnly = true)
    public OrganizerProfileResponse getProfile(User user) {
        Organizer organizer = requireOrganizer(user);
        return toResponse(organizer);
    }

    @Transactional
    public OrganizerProfileResponse updateProfile(User user, UpdateOrganizerProfileRequest request) {
        Organizer organizer = requireOrganizer(user);
        ensureNotSuspended(organizer);

        organizer.setOrganizationName(request.organizationName().trim());
        organizer.setOrganizationType(request.organizationType());
        organizer.setContactPerson(request.contactPerson().trim());
        organizer.setEmail(request.email().trim());
        organizer.setPhone(request.phone().trim());
        organizer.setAddress(request.address().trim());
        organizer.setCity(request.city().trim());
        organizer.setState(request.state().trim());
        organizer.setCountry(request.country().trim());
        organizer.setPostalCode(request.postalCode().trim());
        organizer.setWebsite(normalizeOptional(request.website()));
        organizer.setDescription(normalizeOptional(request.description()));

        if (organizer.getStatus() == OrganizerStatus.REJECTED) {
            organizer.setStatus(OrganizerStatus.PENDING);
            organizer.setRejectionReason(null);
        }

        return toResponse(organizerRepository.save(organizer));
    }

    @Transactional
    public OrganizerProfileResponse uploadLogo(User user, MultipartFile file) {
        Organizer organizer = requireOrganizer(user);
        ensureNotSuspended(organizer);

        if (file == null || file.isEmpty()) {
            throw new BusinessException("Logo file must not be empty", HttpStatus.BAD_REQUEST);
        }
        if (file.getSize() > storageProperties.maxLogoSizeBytes()) {
            throw new BusinessException("Logo file exceeds maximum allowed size", HttpStatus.BAD_REQUEST);
        }

        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_LOGO_TYPES.contains(contentType.toLowerCase())) {
            throw new BusinessException("Logo must be PNG, JPEG, or WEBP", HttpStatus.BAD_REQUEST);
        }

        String extension = switch (contentType.toLowerCase()) {
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> ".jpg";
        };
        String objectKey = "organizers/" + organizer.getId() + "/logo-" + UUID.randomUUID() + extension;

        try {
            storageService.putObject(objectKey, file.getInputStream(), file.getSize(), contentType);
        } catch (IOException ex) {
            throw new BusinessException("Unable to read uploaded logo file", HttpStatus.BAD_REQUEST);
        }

        organizer.setLogoObjectKey(objectKey);
        organizer.setLogoContentType(contentType);
        return toResponse(organizerRepository.save(organizer));
    }

    @Transactional(readOnly = true)
    public StoredObjectData downloadLogo(User user) {
        Organizer organizer = requireOrganizer(user);
        if (organizer.getLogoObjectKey() == null || organizer.getLogoObjectKey().isBlank()) {
            throw new ResourceNotFoundException("Organizer logo not found");
        }
        return storageService.getObject(organizer.getLogoObjectKey());
    }

    public Organizer requireOrganizer(User user) {
        return organizerRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Organizer profile not found"));
    }

    public void ensureNotSuspended(Organizer organizer) {
        if (organizer.getStatus() == OrganizerStatus.SUSPENDED) {
            throw new ForbiddenOperationException("Suspended organizers cannot modify organization resources");
        }
    }

    private OrganizerProfileResponse toResponse(Organizer organizer) {
        return new OrganizerProfileResponse(
                organizer.getId(),
                organizer.getUser().getId(),
                organizer.getOrganizationName(),
                organizer.getOrganizationType(),
                organizer.getContactPerson(),
                organizer.getEmail(),
                organizer.getPhone(),
                organizer.getAddress(),
                organizer.getCity(),
                organizer.getState(),
                organizer.getCountry(),
                organizer.getPostalCode(),
                organizer.getWebsite(),
                organizer.getDescription(),
                organizer.getLogoObjectKey() != null && !organizer.getLogoObjectKey().isBlank(),
                organizer.getStatus(),
                organizer.getRejectionReason(),
                organizer.getCreatedAt(),
                organizer.getUpdatedAt()
        );
    }

    private String normalizeOptional(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
