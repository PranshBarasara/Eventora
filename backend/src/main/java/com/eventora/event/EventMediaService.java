package com.eventora.event;

import com.eventora.common.BusinessException;
import com.eventora.common.ResourceNotFoundException;
import com.eventora.common.storage.ObjectStorageService;
import com.eventora.common.storage.StorageProperties;
import com.eventora.common.storage.StoredObjectData;
import com.eventora.identity.User;
import com.eventora.organizer.OrganizerProfileService;
import java.io.IOException;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class EventMediaService {

    private static final Set<String> ALLOWED_IMAGE_TYPES = Set.of(
            "image/png",
            "image/jpeg",
            "image/webp"
    );

    private static final Set<String> ALLOWED_DOC_TYPES = Set.of(
            "application/pdf",
            "image/png",
            "image/jpeg"
    );

    private final EventMediaRepository mediaRepository;
    private final EventDocumentRepository documentRepository;
    private final EventService eventService;
    private final OrganizerProfileService organizerProfileService;
    private final ObjectStorageService storageService;
    private final StorageProperties storageProperties;

    public EventMediaService(
            EventMediaRepository mediaRepository,
            EventDocumentRepository documentRepository,
            EventService eventService,
            OrganizerProfileService organizerProfileService,
            ObjectStorageService storageService,
            StorageProperties storageProperties
    ) {
        this.mediaRepository = mediaRepository;
        this.documentRepository = documentRepository;
        this.eventService = eventService;
        this.organizerProfileService = organizerProfileService;
        this.storageService = storageService;
        this.storageProperties = storageProperties;
    }

    @Transactional
    public EventMediaDto uploadMedia(
            User user,
            UUID eventId,
            EventMediaType mediaType,
            MultipartFile file
    ) {
        Event event = eventService.requireOwnedEvent(user, eventId);
        organizerProfileService.ensureNotSuspended(event.getOrganizer());

        if (file == null || file.isEmpty()) {
            throw new BusinessException("Media file must not be empty", HttpStatus.BAD_REQUEST);
        }
        if (file.getSize() > storageProperties.maxDocumentSizeBytes()) {
            throw new BusinessException("Media file exceeds maximum allowed size", HttpStatus.BAD_REQUEST);
        }

        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_IMAGE_TYPES.contains(contentType.toLowerCase())) {
            throw new BusinessException("Event media must be PNG, JPEG, or WEBP", HttpStatus.BAD_REQUEST);
        }

        if (mediaType == EventMediaType.POSTER || mediaType == EventMediaType.COVER) {
            mediaRepository.deleteAllByEventIdAndMediaType(event.getId(), mediaType);
        }

        UUID mediaId = UUID.randomUUID();
        String filename = sanitizeFilename(file.getOriginalFilename());
        String objectKey = "events/" + event.getId() + "/media/" + mediaId + "-" + filename;

        try {
            storageService.putObject(objectKey, file.getInputStream(), file.getSize(), contentType);
        } catch (IOException ex) {
            throw new BusinessException("Unable to read uploaded media file", HttpStatus.BAD_REQUEST);
        }

        int sortOrder = mediaType == EventMediaType.GALLERY ? 10 : 0;
        EventMedia media = new EventMedia(
                mediaId,
                event,
                mediaType,
                filename,
                contentType,
                file.getSize(),
                storageService.getBucketName(),
                objectKey,
                sortOrder
        );
        media = mediaRepository.save(media);

        return new EventMediaDto(
                media.getId(),
                media.getMediaType(),
                media.getOriginalFilename(),
                media.getContentType(),
                media.getFileSize(),
                media.getSortOrder(),
                media.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public StoredObjectData getOrganizerMediaContent(User user, UUID eventId, UUID mediaId) {
        Event event = eventService.requireOwnedEvent(user, eventId);
        EventMedia media = mediaRepository.findByIdAndEventId(mediaId, event.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Event media not found"));
        return storageService.getObject(media.getObjectKey());
    }

    @Transactional
    public void deleteMedia(User user, UUID eventId, UUID mediaId) {
        Event event = eventService.requireOwnedEvent(user, eventId);
        organizerProfileService.ensureNotSuspended(event.getOrganizer());
        EventMedia media = mediaRepository.findByIdAndEventId(mediaId, event.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Event media not found"));
        mediaRepository.delete(media);
    }

    @Transactional
    public EventDocumentDto uploadDocument(
            User user,
            UUID eventId,
            String documentType,
            MultipartFile file
    ) {
        Event event = eventService.requireOwnedEvent(user, eventId);
        organizerProfileService.ensureNotSuspended(event.getOrganizer());

        if (file == null || file.isEmpty()) {
            throw new BusinessException("Document file must not be empty", HttpStatus.BAD_REQUEST);
        }
        if (file.getSize() > storageProperties.maxDocumentSizeBytes()) {
            throw new BusinessException("Document exceeds maximum allowed size", HttpStatus.BAD_REQUEST);
        }

        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_DOC_TYPES.contains(contentType.toLowerCase())) {
            throw new BusinessException("Supporting document must be PDF, PNG, or JPEG", HttpStatus.BAD_REQUEST);
        }

        UUID docId = UUID.randomUUID();
        String filename = sanitizeFilename(file.getOriginalFilename());
        String objectKey = "events/" + event.getId() + "/documents/" + docId + "-" + filename;

        try {
            storageService.putObject(objectKey, file.getInputStream(), file.getSize(), contentType);
        } catch (IOException ex) {
            throw new BusinessException("Unable to read uploaded document", HttpStatus.BAD_REQUEST);
        }

        EventDocument document = new EventDocument(
                docId,
                event,
                documentType == null || documentType.isBlank() ? "SUPPORTING_DOCUMENT" : documentType.trim(),
                filename,
                contentType,
                file.getSize(),
                storageService.getBucketName(),
                objectKey
        );
        document = documentRepository.save(document);

        return new EventDocumentDto(
                document.getId(),
                document.getDocumentType(),
                document.getOriginalFilename(),
                document.getContentType(),
                document.getFileSize(),
                document.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public EventDocumentDownload downloadDocument(User user, UUID eventId, UUID docId) {
        Event event = eventService.requireOwnedEvent(user, eventId);
        EventDocument doc = documentRepository.findByIdAndEventId(docId, event.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Event document not found"));
        StoredObjectData data = storageService.getObject(doc.getObjectKey());
        return new EventDocumentDownload(doc.getOriginalFilename(), data.contentType(), data.content());
    }

    private String sanitizeFilename(String filename) {
        if (filename == null || filename.isBlank()) {
            return "file";
        }
        String base = filename.replace("\\", "/");
        int lastSlash = base.lastIndexOf('/');
        if (lastSlash >= 0) {
            base = base.substring(lastSlash + 1);
        }
        return base.replaceAll("[^a-zA-Z0-9._-]", "_");
    }

    public record EventDocumentDownload(String filename, String contentType, byte[] content) {
    }
}
