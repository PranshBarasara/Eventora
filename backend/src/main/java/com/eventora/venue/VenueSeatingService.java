package com.eventora.venue;

import com.eventora.common.BusinessException;
import com.eventora.common.ResourceNotFoundException;
import com.eventora.event.Event;
import com.eventora.event.EventRepository;
import com.eventora.event.EventService;
import com.eventora.event.EventStatus;
import com.eventora.event.SeatingMode;
import com.eventora.identity.User;
import com.eventora.organizer.Organizer;
import com.eventora.organizer.OrganizerProfileService;
import com.eventora.venue.SaveCustomRowsRequest.RowInput;
import com.eventora.venue.SaveCustomRowsRequest.SectionInput;
import com.eventora.venue.SeatingLayoutDto.SeatDto;
import com.eventora.venue.SeatingLayoutDto.SeatRowDto;
import com.eventora.venue.SeatingLayoutDto.SeatSectionDto;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VenueSeatingService {

    private final VenueRepository venueRepository;
    private final SeatingLayoutRepository layoutRepository;
    private final SeatSectionRepository sectionRepository;
    private final SeatingLayoutRowRepository rowRepository;
    private final SeatRepository seatRepository;
    private final EventSeatInventoryRepository inventoryRepository;
    private final EventRepository eventRepository;
    private final EventService eventService;
    private final OrganizerProfileService organizerProfileService;
    private final ObjectMapper objectMapper;

    public VenueSeatingService(
            VenueRepository venueRepository,
            SeatingLayoutRepository layoutRepository,
            SeatSectionRepository sectionRepository,
            SeatingLayoutRowRepository rowRepository,
            SeatRepository seatRepository,
            EventSeatInventoryRepository inventoryRepository,
            EventRepository eventRepository,
            EventService eventService,
            OrganizerProfileService organizerProfileService,
            ObjectMapper objectMapper
    ) {
        this.venueRepository = venueRepository;
        this.layoutRepository = layoutRepository;
        this.sectionRepository = sectionRepository;
        this.rowRepository = rowRepository;
        this.seatRepository = seatRepository;
        this.inventoryRepository = inventoryRepository;
        this.eventRepository = eventRepository;
        this.eventService = eventService;
        this.organizerProfileService = organizerProfileService;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public VenueDto createVenue(User user, SaveVenueRequest request) {
        Organizer organizer = organizerProfileService.requireOrganizer(user);
        organizerProfileService.ensureNotSuspended(organizer);

        Venue venue = new Venue(UUID.randomUUID(), organizer);
        applyVenueRequest(venue, request);
        return toVenueDto(venueRepository.save(venue));
    }

    @Transactional(readOnly = true)
    public List<VenueDto> listVenues(User user) {
        Organizer organizer = organizerProfileService.requireOrganizer(user);
        return venueRepository.findAllByOrganizerIdOrderByNameAsc(organizer.getId())
                .stream()
                .map(this::toVenueDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public VenueDto getVenue(User user, UUID venueId) {
        return toVenueDto(requireOwnedVenue(user, venueId));
    }

    @Transactional
    public VenueDto updateVenue(User user, UUID venueId, SaveVenueRequest request) {
        Venue venue = requireOwnedVenue(user, venueId);
        organizerProfileService.ensureNotSuspended(venue.getOrganizer());
        applyVenueRequest(venue, request);
        return toVenueDto(venueRepository.save(venue));
    }

    @Transactional
    public SeatingLayoutDto createLayout(User user, UUID venueId, CreateLayoutRequest request) {
        Venue venue = requireOwnedVenue(user, venueId);
        organizerProfileService.ensureNotSuspended(venue.getOrganizer());

        String name = request.name().trim();
        int nextVersion = layoutRepository
                .findTopByVenueIdAndNameOrderByVersionNumberDesc(venue.getId(), name)
                .map(existing -> existing.getVersionNumber() + 1)
                .orElse(1);

        SeatingLayout layout = new SeatingLayout(
                UUID.randomUUID(),
                venue,
                name,
                nextVersion,
                request.layoutMode()
        );
        if (request.stageLabel() != null && !request.stageLabel().isBlank()) {
            layout.setStageLabel(request.stageLabel().trim());
        }
        return toLayoutDto(layoutRepository.save(layout), null);
    }

    @Transactional(readOnly = true)
    public List<SeatingLayoutDto> listVenueLayouts(User user, UUID venueId) {
        Venue venue = requireOwnedVenue(user, venueId);
        return layoutRepository.findAllByVenueIdOrderByNameAscVersionNumberDesc(venue.getId())
                .stream()
                .map(layout -> toLayoutDto(layout, null))
                .toList();
    }

    @Transactional(readOnly = true)
    public SeatingLayoutDto getLayout(User user, UUID layoutId) {
        SeatingLayout layout = requireOwnedLayout(user, layoutId);
        return toLayoutDto(layout, null);
    }

    @Transactional
    public SeatingLayoutDto generateGrid(User user, UUID layoutId, GenerateGridRequest request) {
        SeatingLayout layout = requireEditableLayout(user, layoutId);
        int totalRequested = request.rowCount() * request.columnsPerRow();
        if (totalRequested > layout.getVenue().getCapacity()) {
            throw new BusinessException(
                    "Generated seat count (" + totalRequested + ") exceeds venue capacity (" +
                            layout.getVenue().getCapacity() + ")",
                    HttpStatus.BAD_REQUEST
            );
        }

        clearLayoutStructure(layout.getId());
        layout.setLayoutMode(LayoutMode.STANDARD_GRID);
        layoutRepository.save(layout);

        Set<String> blockedSet = normalizeUpperSet(request.blockedSeatLabels());
        Set<String> accessibleSet = normalizeUpperSet(request.accessibleSeatLabels());
        String category = normalizeCategory(request.seatCategory());

        SeatSection section = sectionRepository.save(
                new SeatSection(UUID.randomUUID(), layout, request.sectionName().trim(), 0)
        );

        List<SeatingLayoutRow> rowsToSave = new ArrayList<>();
        List<Seat> seatsToSave = new ArrayList<>();
        Set<String> generatedLabels = new HashSet<>();

        for (int r = 0; r < request.rowCount(); r++) {
            String rowLabel = indexToRowLabel(r);
            SeatingLayoutRow row = new SeatingLayoutRow(
                    UUID.randomUUID(),
                    layout,
                    section,
                    rowLabel,
                    r,
                    request.columnsPerRow()
            );
            rowsToSave.add(row);

            for (int c = 1; c <= request.columnsPerRow(); c++) {
                String seatLabel = rowLabel + c;
                String upperLabel = seatLabel.toUpperCase();
                generatedLabels.add(upperLabel);
                boolean blocked = blockedSet.contains(upperLabel);
                boolean accessible = accessibleSet.contains(upperLabel);
                seatsToSave.add(new Seat(
                        UUID.randomUUID(),
                        layout,
                        section,
                        row,
                        c,
                        seatLabel,
                        category,
                        accessible,
                        blocked,
                        false
                ));
            }
        }

        List<String> invalidBlocked = blockedSet.stream()
                .filter(label -> !generatedLabels.contains(label))
                .sorted()
                .toList();
        if (!invalidBlocked.isEmpty()) {
            throw new BusinessException(
                    "Invalid blocked seat label(s): " + String.join(", ", invalidBlocked),
                    HttpStatus.BAD_REQUEST
            );
        }

        List<String> invalidAccessible = accessibleSet.stream()
                .filter(label -> !generatedLabels.contains(label))
                .sorted()
                .toList();
        if (!invalidAccessible.isEmpty()) {
            throw new BusinessException(
                    "Invalid accessible seat label(s): " + String.join(", ", invalidAccessible),
                    HttpStatus.BAD_REQUEST
            );
        }

        rowRepository.saveAll(rowsToSave);
        seatRepository.saveAll(seatsToSave);
        return toLayoutDto(layout, null);
    }

    @Transactional
    public SeatingLayoutDto saveCustomRows(User user, UUID layoutId, SaveCustomRowsRequest request) {
        SeatingLayout layout = requireEditableLayout(user, layoutId);

        int totalSeats = 0;
        Set<String> sectionNames = new HashSet<>();
        for (SectionInput sec : request.sections()) {
            String secName = sec.name().trim();
            if (!sectionNames.add(secName.toLowerCase())) {
                throw new BusinessException("Duplicate section name: " + secName, HttpStatus.BAD_REQUEST);
            }
            Set<String> rowLabels = new HashSet<>();
            for (RowInput row : sec.rows()) {
                String rLabel = row.rowLabel().trim();
                if (!rowLabels.add(rLabel.toLowerCase())) {
                    throw new BusinessException(
                            "Duplicate row label '" + rLabel + "' in section '" + secName + "'",
                            HttpStatus.BAD_REQUEST
                    );
                }
                totalSeats += row.seatCount();
            }
        }

        if (totalSeats > layout.getVenue().getCapacity()) {
            throw new BusinessException(
                    "Total configured seats (" + totalSeats + ") exceeds venue capacity (" +
                            layout.getVenue().getCapacity() + ")",
                    HttpStatus.BAD_REQUEST
            );
        }

        clearLayoutStructure(layout.getId());
        layout.setLayoutMode(LayoutMode.CUSTOM_ROWS);
        if (request.stageLabel() != null && !request.stageLabel().isBlank()) {
            layout.setStageLabel(request.stageLabel().trim());
        }
        layoutRepository.save(layout);

        List<SeatSection> savedSections = new ArrayList<>();
        List<SeatingLayoutRow> savedRows = new ArrayList<>();
        List<Seat> savedSeats = new ArrayList<>();

        for (int sIdx = 0; sIdx < request.sections().size(); sIdx++) {
            SectionInput secInput = request.sections().get(sIdx);
            SeatSection section = new SeatSection(
                    UUID.randomUUID(),
                    layout,
                    secInput.name().trim(),
                    sIdx
            );
            savedSections.add(section);

            for (int rIdx = 0; rIdx < secInput.rows().size(); rIdx++) {
                RowInput rowInput = secInput.rows().get(rIdx);
                String rowLabel = rowInput.rowLabel().trim();
                SeatingLayoutRow row = new SeatingLayoutRow(
                        UUID.randomUUID(),
                        layout,
                        section,
                        rowLabel,
                        rIdx,
                        rowInput.seatCount()
                );
                savedRows.add(row);

                Set<Integer> blockedNums = rowInput.blockedSeatNumbers() == null
                        ? Set.of()
                        : new HashSet<>(rowInput.blockedSeatNumbers());
                for (Integer bNum : blockedNums) {
                    if (bNum == null || bNum < 1 || bNum > rowInput.seatCount()) {
                        throw new BusinessException(
                                "Invalid blocked seat " + rowLabel + bNum + " (row " + rowLabel + " has seats 1 to " + rowInput.seatCount() + ")",
                                HttpStatus.BAD_REQUEST
                        );
                    }
                }
                Set<Integer> accessibleNums = rowInput.accessibleSeatNumbers() == null
                        ? Set.of()
                        : new HashSet<>(rowInput.accessibleSeatNumbers());
                Set<Integer> aisleNums = rowInput.aisleAfterSeatNumbers() == null
                        ? Set.of()
                        : new HashSet<>(rowInput.aisleAfterSeatNumbers());
                String category = normalizeCategory(rowInput.seatCategory());

                for (int num = 1; num <= rowInput.seatCount(); num++) {
                    savedSeats.add(new Seat(
                            UUID.randomUUID(),
                            layout,
                            section,
                            row,
                            num,
                            rowLabel + num,
                            category,
                            accessibleNums.contains(num),
                            blockedNums.contains(num),
                            aisleNums.contains(num)
                    ));
                }
            }
        }

        sectionRepository.saveAll(savedSections);
        rowRepository.saveAll(savedRows);
        seatRepository.saveAll(savedSeats);
        return toLayoutDto(layout, null);
    }

    @Transactional
    public SeatingLayoutDto publishLayoutVersion(User user, UUID layoutId) {
        SeatingLayout layout = requireOwnedLayout(user, layoutId);
        if (layout.isPublished()) {
            return toLayoutDto(layout, null);
        }
        long seatCount = seatRepository.countByLayoutId(layout.getId());
        if (seatCount == 0) {
            throw new BusinessException(
                    "Cannot publish an empty seating layout; add rows and seats first",
                    HttpStatus.BAD_REQUEST
            );
        }
        layout.setPublished(true);
        layout.setPublishedAt(Instant.now());
        return toLayoutDto(layoutRepository.save(layout), null);
    }

    @Transactional
    public SeatingLayoutDto createNewLayoutVersion(User user, UUID sourceLayoutId) {
        SeatingLayout source = requireOwnedLayout(user, sourceLayoutId);
        int nextVersion = layoutRepository
                .findTopByVenueIdAndNameOrderByVersionNumberDesc(source.getVenue().getId(), source.getName())
                .map(existing -> existing.getVersionNumber() + 1)
                .orElse(source.getVersionNumber() + 1);

        SeatingLayout copy = new SeatingLayout(
                UUID.randomUUID(),
                source.getVenue(),
                source.getName(),
                nextVersion,
                source.getLayoutMode()
        );
        copy.setStageLabel(source.getStageLabel());
        copy = layoutRepository.save(copy);

        List<SeatSection> oldSections = sectionRepository.findAllByLayoutIdOrderByDisplayOrderAsc(source.getId());
        List<SeatingLayoutRow> oldRows = rowRepository.findAllByLayoutIdOrderByDisplayOrderAsc(source.getId());
        List<Seat> oldSeats = seatRepository.findAllByLayoutIdOrderBySeatNumberAsc(source.getId());

        Map<UUID, SeatSection> sectionMap = new HashMap<>();
        List<SeatSection> newSections = new ArrayList<>();
        for (SeatSection s : oldSections) {
            SeatSection ns = new SeatSection(UUID.randomUUID(), copy, s.getName(), s.getDisplayOrder());
            sectionMap.put(s.getId(), ns);
            newSections.add(ns);
        }
        sectionRepository.saveAll(newSections);

        Map<UUID, SeatingLayoutRow> rowMap = new HashMap<>();
        List<SeatingLayoutRow> newRows = new ArrayList<>();
        for (SeatingLayoutRow r : oldRows) {
            SeatingLayoutRow nr = new SeatingLayoutRow(
                    UUID.randomUUID(),
                    copy,
                    sectionMap.get(r.getSection().getId()),
                    r.getRowLabel(),
                    r.getDisplayOrder(),
                    r.getSeatCount()
            );
            rowMap.put(r.getId(), nr);
            newRows.add(nr);
        }
        rowRepository.saveAll(newRows);

        List<Seat> newSeats = new ArrayList<>();
        for (Seat seat : oldSeats) {
            newSeats.add(new Seat(
                    UUID.randomUUID(),
                    copy,
                    sectionMap.get(seat.getSection().getId()),
                    rowMap.get(seat.getRow().getId()),
                    seat.getSeatNumber(),
                    seat.getSeatLabel(),
                    seat.getSeatCategory(),
                    seat.isAccessible(),
                    seat.isBlocked(),
                    seat.isAisleAfter()
            ));
        }
        seatRepository.saveAll(newSeats);
        return toLayoutDto(copy, null);
    }

    @Transactional
    public PublicEventSeatingResponse attachLayoutToEvent(User user, UUID eventId, UUID layoutId) {
        Event event = eventService.requireOwnedEvent(user, eventId);
        SeatingLayout layout = requireOwnedLayout(user, layoutId);

        if (!layout.isPublished()) {
            throw new BusinessException(
                    "Only a published seating layout version can be attached to an event",
                    HttpStatus.BAD_REQUEST
            );
        }
        if (event.getSeatingMode() == SeatingMode.GENERAL_ADMISSION) {
            throw new BusinessException(
                    "Event seating mode is GENERAL_ADMISSION; switch to RESERVED_SEATING or HYBRID to attach a seat map",
                    HttpStatus.BAD_REQUEST
            );
        }
        boolean hasSoldOrReserved = inventoryRepository.existsByEventIdAndStatusIn(
                event.getId(),
                List.of(EventSeatStatus.RESERVED, EventSeatStatus.SOLD)
        );
        if (hasSoldOrReserved) {
            throw new BusinessException(
                    "Cannot replace seating layout after seats have been reserved or sold",
                    HttpStatus.CONFLICT
            );
        }

        inventoryRepository.deleteAllByEventId(event.getId());
        event.setVenueId(layout.getVenue().getId());
        event.setSeatingLayoutId(layout.getId());
        eventRepository.save(event);

        List<Seat> seats = seatRepository.findAllByLayoutIdOrderBySeatNumberAsc(layout.getId());
        List<EventSeatInventory> inventoryRows = seats.stream()
                .map(seat -> new EventSeatInventory(
                        UUID.randomUUID(),
                        event,
                        layout,
                        seat,
                        seat.isBlocked() ? EventSeatStatus.BLOCKED : EventSeatStatus.AVAILABLE
                ))
                .toList();
        inventoryRepository.saveAll(inventoryRows);

        return buildEventSeatingResponse(event, layout);
    }

    @Transactional
    public boolean reserveSeatForEvent(UUID eventId, UUID seatId, Instant reservedUntil) {
        int updated = inventoryRepository.reserveSeatIfAvailable(
                eventId,
                seatId,
                reservedUntil,
                Instant.now()
        );
        return updated == 1;
    }

    @Transactional(readOnly = true)
    public PublicEventSeatingResponse getPublicEventSeating(UUID eventId) {
        Event event = eventRepository.findById(eventId)
                .filter(e -> e.getStatus() == EventStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Published event not found"));

        if (event.getSeatingLayoutId() == null) {
            return new PublicEventSeatingResponse(
                    event.getId(),
                    event.getTitle(),
                    event.getSeatingMode(),
                    null
            );
        }

        SeatingLayout layout = layoutRepository.findById(event.getSeatingLayoutId())
                .orElseThrow(() -> new ResourceNotFoundException("Seating layout not found"));
        return buildEventSeatingResponse(event, layout);
    }

    @Transactional(readOnly = true)
    public List<SeatDto> getPublicAvailableSeats(UUID eventId) {
        Event event = eventRepository.findById(eventId)
                .filter(e -> e.getStatus() == EventStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Published event not found"));

        return inventoryRepository.findAllByEventIdAndStatus(event.getId(), EventSeatStatus.AVAILABLE)
                .stream()
                .map(inv -> {
                    Seat s = inv.getSeat();
                    return new SeatDto(
                            s.getId(),
                            s.getSeatNumber(),
                            s.getSeatLabel(),
                            s.getSeatCategory(),
                            s.isAccessible(),
                            s.isBlocked(),
                            s.isAisleAfter(),
                            inv.getStatus()
                    );
                })
                .toList();
    }

    private PublicEventSeatingResponse buildEventSeatingResponse(Event event, SeatingLayout layout) {
        Map<UUID, EventSeatStatus> statusBySeatId = new HashMap<>();
        for (EventSeatInventory inv : inventoryRepository.findAllByEventId(event.getId())) {
            statusBySeatId.put(inv.getSeat().getId(), inv.getStatus());
        }
        return new PublicEventSeatingResponse(
                event.getId(),
                event.getTitle(),
                event.getSeatingMode(),
                toLayoutDto(layout, statusBySeatId)
        );
    }

    private Venue requireOwnedVenue(User user, UUID venueId) {
        Organizer organizer = organizerProfileService.requireOrganizer(user);
        return venueRepository.findByIdAndOrganizerId(venueId, organizer.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Venue not found for this organizer"));
    }

    private SeatingLayout requireOwnedLayout(User user, UUID layoutId) {
        Organizer organizer = organizerProfileService.requireOrganizer(user);
        return layoutRepository.findByIdAndVenueOrganizerId(layoutId, organizer.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Seating layout not found for this organizer"));
    }

    private SeatingLayout requireEditableLayout(User user, UUID layoutId) {
        SeatingLayout layout = requireOwnedLayout(user, layoutId);
        organizerProfileService.ensureNotSuspended(layout.getVenue().getOrganizer());
        if (layout.isPublished()) {
            throw new BusinessException(
                    "Published seating layout cannot be edited; create a new layout version instead",
                    HttpStatus.CONFLICT
            );
        }
        return layout;
    }

    private void clearLayoutStructure(UUID layoutId) {
        seatRepository.deleteAllByLayoutId(layoutId);
        rowRepository.deleteAllByLayoutId(layoutId);
        sectionRepository.deleteAllByLayoutId(layoutId);
    }

    private SeatingLayoutDto toLayoutDto(SeatingLayout layout, Map<UUID, EventSeatStatus> statusBySeatId) {
        List<SeatSection> sections = sectionRepository.findAllByLayoutIdOrderByDisplayOrderAsc(layout.getId());
        List<SeatingLayoutRow> rows = rowRepository.findAllByLayoutIdOrderByDisplayOrderAsc(layout.getId());
        List<Seat> seats = seatRepository.findAllByLayoutIdOrderBySeatNumberAsc(layout.getId());

        Map<UUID, List<Seat>> seatsByRow = new HashMap<>();
        for (Seat seat : seats) {
            seatsByRow.computeIfAbsent(seat.getRow().getId(), k -> new ArrayList<>()).add(seat);
        }

        Map<UUID, List<SeatingLayoutRow>> rowsBySection = new HashMap<>();
        for (SeatingLayoutRow row : rows) {
            rowsBySection.computeIfAbsent(row.getSection().getId(), k -> new ArrayList<>()).add(row);
        }

        List<SeatSectionDto> sectionDtos = sections.stream()
                .map(sec -> {
                    List<SeatRowDto> rowDtos = rowsBySection.getOrDefault(sec.getId(), List.of())
                            .stream()
                            .map(row -> {
                                List<SeatDto> seatDtos = seatsByRow.getOrDefault(row.getId(), List.of())
                                        .stream()
                                        .map(seat -> new SeatDto(
                                                seat.getId(),
                                                seat.getSeatNumber(),
                                                seat.getSeatLabel(),
                                                seat.getSeatCategory(),
                                                seat.isAccessible(),
                                                seat.isBlocked(),
                                                seat.isAisleAfter(),
                                                statusBySeatId != null
                                                        ? statusBySeatId.getOrDefault(
                                                                seat.getId(),
                                                                seat.isBlocked()
                                                                        ? EventSeatStatus.BLOCKED
                                                                        : EventSeatStatus.AVAILABLE)
                                                        : (seat.isBlocked()
                                                                ? EventSeatStatus.BLOCKED
                                                                : EventSeatStatus.AVAILABLE)
                                        ))
                                        .toList();
                                return new SeatRowDto(
                                        row.getId(),
                                        row.getRowLabel(),
                                        row.getDisplayOrder(),
                                        row.getSeatCount(),
                                        seatDtos
                                );
                            })
                            .toList();
                    return new SeatSectionDto(sec.getId(), sec.getName(), sec.getDisplayOrder(), rowDtos);
                })
                .toList();

        return new SeatingLayoutDto(
                layout.getId(),
                layout.getVenue().getId(),
                layout.getVenue().getName(),
                layout.getName(),
                layout.getVersionNumber(),
                layout.getLayoutMode(),
                layout.getStageLabel(),
                layout.isPublished(),
                layout.getPublishedAt(),
                seats.size(),
                sectionDtos
        );
    }

    private void applyVenueRequest(Venue venue, SaveVenueRequest request) {
        venue.setName(request.name().trim());
        venue.setAddress(request.address().trim());
        venue.setCity(request.city().trim());
        venue.setState(request.state().trim());
        venue.setCountry(request.country().trim());
        venue.setPostalCode(request.postalCode() == null || request.postalCode().isBlank()
                ? null
                : request.postalCode().trim());
        venue.setCapacity(request.capacity());
        venue.setFacilities(serializeFacilities(request.facilities()));
        venue.setLatitude(request.latitude());
        venue.setLongitude(request.longitude());
    }

    private VenueDto toVenueDto(Venue v) {
        return new VenueDto(
                v.getId(),
                v.getOrganizer().getId(),
                v.getName(),
                v.getAddress(),
                v.getCity(),
                v.getState(),
                v.getCountry(),
                v.getPostalCode(),
                v.getCapacity(),
                parseFacilities(v.getFacilities()),
                v.getLatitude(),
                v.getLongitude(),
                v.getCreatedAt(),
                v.getUpdatedAt()
        );
    }

    private String serializeFacilities(List<String> facilities) {
        List<String> cleaned = facilities == null
                ? List.of()
                : facilities.stream()
                        .filter(f -> f != null && !f.isBlank())
                        .map(String::trim)
                        .distinct()
                        .toList();
        try {
            return objectMapper.writeValueAsString(cleaned);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to serialize facilities", ex);
        }
    }

    private List<String> parseFacilities(String raw) {
        try {
            return objectMapper.readValue(raw, new TypeReference<List<String>>() {});
        } catch (Exception ex) {
            return List.of();
        }
    }

    private Set<String> normalizeUpperSet(List<String> values) {
        if (values == null) return Set.of();
        Set<String> result = new HashSet<>();
        for (String v : values) {
            if (v != null && !v.isBlank()) {
                result.add(v.trim().toUpperCase());
            }
        }
        return result;
    }

    private String normalizeCategory(String category) {
        if (category == null || category.isBlank()) return "STANDARD";
        return category.trim().toUpperCase();
    }

    private String indexToRowLabel(int index) {
        StringBuilder sb = new StringBuilder();
        int n = index;
        do {
            sb.insert(0, (char) ('A' + (n % 26)));
            n = (n / 26) - 1;
        } while (n >= 0);
        return sb.toString();
    }
}
