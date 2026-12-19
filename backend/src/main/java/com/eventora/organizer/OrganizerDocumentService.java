package com.eventora.organizer;

import com.eventora.common.BusinessException;
import com.eventora.common.ResourceNotFoundException;
import com.eventora.common.storage.ObjectStorageService;
import com.eventora.common.storage.StorageProperties;
import com.eventora.common.storage.StoredObjectData;
import com.eventora.identity.User;
import java.io.IOException;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class OrganizerDocumentService {

    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "application/pdf",
            "image/png",
            "image/jpeg"
    );

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
            ".pdf",
            ".png",
            ".jpg",
            ".jpeg"
    );

    private final OrganizerDocumentRepository documentRepository;
    private final OrganizerProfileService profileService;
    private final ObjectStorageService storageService;
    private final StorageProperties storageProperties;

    public OrganizerDocumentService(
            OrganizerDocumentRepository documentRepository,
            OrganizerProfileService profileService,
            ObjectStorageService storageService,
            StorageProperties storageProperties
    ) {
        this.documentRepository = documentRepository;
        this.profileService = profileService;
        this.storageService = storageService;
        this.storageProperties = storageProperties;
    }

    @Transactional
    public OrganizerDocumentResponse uploadDocument(User user, DocumentCategory category, MultipartFile file) {
        Organizer organizer = profileService.requireOrganizer(user);
        profileService.ensureNotSuspended(organizer);

        if (file == null || file.isEmpty()) {
            throw new BusinessException("Document file must not be empty", HttpStatus.BAD_REQUEST);
        }
        if (file.getSize() > storageProperties.maxDocumentSizeBytes()) {
            throw new BusinessException("Document exceeds maximum allowed file size", HttpStatus.BAD_REQUEST);
        }

        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase())) {
            throw new BusinessException("Unsupported file type. Allowed types: PDF, PNG, JPEG", HttpStatus.BAD_REQUEST);
        }

        String originalFilename = sanitizeFilename(file.getOriginalFilename());
        String lowerFilename = originalFilename.toLowerCase();
        boolean validExtension = ALLOWED_EXTENSIONS.stream().anyMatch(lowerFilename::endsWith);
        if (!validExtension) {
            throw new BusinessException("Unsupported file extension. Allowed extensions: .pdf, .png, .jpg, .jpeg", HttpStatus.BAD_REQUEST);
        }

        UUID docId = UUID.randomUUID();
        String objectKey = "organizers/" + organizer.getId() + "/documents/" + docId + "-" + originalFilename;

        try {
            storageService.putObject(objectKey, file.getInputStream(), file.getSize(), contentType);
        } catch (IOException ex) {
            throw new BusinessException("Unable to read uploaded document", HttpStatus.BAD_REQUEST);
        }

        OrganizerDocument document = new OrganizerDocument(
                docId,
                organizer,
                category,
                originalFilename,
                contentType,
                file.getSize(),
                storageService.getBucketName(),
                objectKey,
                DocumentStatus.PENDING_REVIEW,
                user.getId()
        );

        return toResponse(documentRepository.save(document));
    }

    @Transactional(readOnly = true)
    public List<OrganizerDocumentResponse> listDocuments(User user) {
        Organizer organizer = profileService.requireOrganizer(user);
        return documentRepository.findAllByOrganizerIdOrderByCreatedAtDesc(organizer.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public DocumentDownload downloadDocument(User user, UUID documentId) {
        Organizer organizer = profileService.requireOrganizer(user);
        OrganizerDocument document = documentRepository.findByIdAndOrganizerId(documentId, organizer.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Document not found for this organizer"));
        StoredObjectData data = storageService.getObject(document.getObjectKey());
        return new DocumentDownload(document.getOriginalFilename(), data.contentType(), data.content());
    }

    private OrganizerDocumentResponse toResponse(OrganizerDocument doc) {
        return new OrganizerDocumentResponse(
                doc.getId(),
                doc.getOrganizer().getId(),
                doc.getCategory(),
                doc.getOriginalFilename(),
                doc.getContentType(),
                doc.getFileSize(),
                doc.getStatus(),
                doc.getReviewNotes(),
                doc.getCreatedAt()
        );
    }

    private String sanitizeFilename(String filename) {
        if (filename == null || filename.isBlank()) {
            return "document";
        }
        String base = filename.replace("\\", "/");
        int lastSlash = base.lastIndexOf('/');
        if (lastSlash >= 0) {
            base = base.substring(lastSlash + 1);
        }
        return base.replaceAll("[^a-zA-Z0-9._-]", "_");
    }

    public record DocumentDownload(String filename, String contentType, byte[] content) {
    }
}
