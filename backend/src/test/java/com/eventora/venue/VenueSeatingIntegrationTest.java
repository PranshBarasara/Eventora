package com.eventora.venue;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.eventora.event.Event;
import com.eventora.event.EventRepository;
import com.eventora.event.EventStatus;
import com.eventora.event.SaveEventRequest;
import com.eventora.event.SeatingMode;
import com.eventora.identity.UserRepository;
import com.eventora.organizer.CreateOrganizerProfileRequest;
import com.eventora.organizer.OrganizationType;
import com.eventora.organizer.OrganizerRepository;
import com.eventora.venue.SaveCustomRowsRequest.RowInput;
import com.eventora.venue.SaveCustomRowsRequest.SectionInput;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class VenueSeatingIntegrationTest {

    private static final RSAKey TEST_RSA_KEY;
    private static final UUID TECH_CATEGORY_ID = UUID.fromString("22222222-2222-2222-2222-222222222201");
    private static final UUID CONCERT_TYPE_ID = UUID.fromString("33333333-3333-3333-3333-333333333304");

    static {
        try {
            TEST_RSA_KEY = new RSAKeyGenerator(2048).keyID("test-venue-key-1").generate();
        } catch (JOSEException ex) {
            throw new IllegalStateException(ex);
        }
    }

    @TestConfiguration
    static class TestBeansConfig {
        @Bean
        @Primary
        JwtDecoder jwtDecoder() throws JOSEException {
            return NimbusJwtDecoder.withPublicKey(TEST_RSA_KEY.toRSAPublicKey()).build();
        }
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private VenueSeatingService venueSeatingService;

    @Autowired
    private EventSeatInventoryRepository inventoryRepository;

    @Autowired
    private SeatRepository seatRepository;

    @Autowired
    private SeatingLayoutRowRepository rowRepository;

    @Autowired
    private SeatSectionRepository sectionRepository;

    @Autowired
    private SeatingLayoutRepository layoutRepository;

    @Autowired
    private VenueRepository venueRepository;

    @Autowired
    private EventRepository eventRepository;

    @Autowired
    private OrganizerRepository organizerRepository;

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void cleanup() {
        inventoryRepository.deleteAll();
        eventRepository.deleteAll();
        seatRepository.deleteAll();
        rowRepository.deleteAll();
        sectionRepository.deleteAll();
        layoutRepository.deleteAll();
        venueRepository.deleteAll();
        organizerRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void standardGridCustomRowsVersioningAndOwnershipChecks() throws Exception {
        String orgAToken = createToken("sub-ven-org-a", "orgva@eventora.local", "Org Venue A", List.of("ORGANIZER"));
        String orgBToken = createToken("sub-ven-org-b", "orgvb@eventora.local", "Org Venue B", List.of("ORGANIZER"));
        onboardOrganizer(orgAToken, "Venue Org A");
        onboardOrganizer(orgBToken, "Venue Org B");

        SaveVenueRequest venueReq = new SaveVenueRequest(
                "Grand Symphony Hall",
                "10 Palace Road",
                "Bengaluru",
                "Karnataka",
                "India",
                "560001",
                50,
                List.of("Parking", "Wheelchair Access"),
                null,
                null
        );
        MvcResult venueRes = mockMvc.perform(post("/api/v1/organizer/venues")
                        .header("Authorization", "Bearer " + orgAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(venueReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.capacity", is(50)))
                .andReturn();
        String venueId = objectMapper.readTree(venueRes.getResponse().getContentAsString()).get("id").asText();

        // Organizer B cannot access Organizer A's venue
        mockMvc.perform(get("/api/v1/organizer/venues/{id}", venueId)
                        .header("Authorization", "Bearer " + orgBToken))
                .andExpect(status().isNotFound());

        // Standard Grid Layout (3 rows x 4 cols = 12 seats)
        MvcResult gridLayoutRes = mockMvc.perform(post("/api/v1/organizer/venues/{id}/layouts", venueId)
                        .header("Authorization", "Bearer " + orgAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new CreateLayoutRequest("Main Grid", LayoutMode.STANDARD_GRID, "MAIN STAGE"))))
                .andExpect(status().isCreated())
                .andReturn();
        String gridLayoutId = objectMapper.readTree(gridLayoutRes.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(post("/api/v1/organizer/layouts/{id}/generate-grid", gridLayoutId)
                        .header("Authorization", "Bearer " + orgAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new GenerateGridRequest("Floor", 3, 4, "STANDARD", List.of("C4"), List.of("A1")))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalSeats", is(12)))
                .andExpect(jsonPath("$.sections[0].rows", hasSize(3)));

        // Regenerating same layout with updated row count (4 rows x 5 cols = 20 seats) succeeds
        mockMvc.perform(post("/api/v1/organizer/layouts/{id}/generate-grid", gridLayoutId)
                        .header("Authorization", "Bearer " + orgAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new GenerateGridRequest("Floor", 4, 5, "STANDARD", List.of(), List.of()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalSeats", is(20)))
                .andExpect(jsonPath("$.sections[0].rows", hasSize(4)));

        // Invalid blocked seat label (B11 when row B only has 5 seats) returns 400 Bad Request
        mockMvc.perform(post("/api/v1/organizer/layouts/{id}/generate-grid", gridLayoutId)
                        .header("Authorization", "Bearer " + orgAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new GenerateGridRequest("Floor", 4, 5, "STANDARD", List.of("B11"), List.of()))))
                .andExpect(status().isBadRequest());

        // Custom unequal rows layout (A=12, B=15, C=10 -> 37 seats)
        MvcResult customLayoutRes = mockMvc.perform(post("/api/v1/organizer/venues/{id}/layouts", venueId)
                        .header("Authorization", "Bearer " + orgAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new CreateLayoutRequest("Custom Hall", LayoutMode.CUSTOM_ROWS, "STAGE"))))
                .andExpect(status().isCreated())
                .andReturn();
        String customLayoutId = objectMapper.readTree(customLayoutRes.getResponse().getContentAsString()).get("id").asText();

        SaveCustomRowsRequest customReq = new SaveCustomRowsRequest(
                "CONCERT STAGE",
                List.of(new SectionInput("Main Auditorium", List.of(
                        new RowInput("A", 12, "VIP", List.of(), List.of(1, 2), List.of(6)),
                        new RowInput("B", 15, "STANDARD", List.of(15), List.of(), List.of()),
                        new RowInput("C", 10, "STANDARD", List.of(), List.of(), List.of())
                )))
        );
        mockMvc.perform(put("/api/v1/organizer/layouts/{id}/rows", customLayoutId)
                        .header("Authorization", "Bearer " + orgAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(customReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalSeats", is(37)))
                .andExpect(jsonPath("$.sections[0].rows[0].seatCount", is(12)))
                .andExpect(jsonPath("$.sections[0].rows[1].seatCount", is(15)))
                .andExpect(jsonPath("$.sections[0].rows[2].seatCount", is(10)));

        // Publish custom layout -> locks it from edits
        mockMvc.perform(post("/api/v1/organizer/layouts/{id}/publish-version", customLayoutId)
                        .header("Authorization", "Bearer " + orgAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.published", is(true)));

        mockMvc.perform(put("/api/v1/organizer/layouts/{id}/rows", customLayoutId)
                        .header("Authorization", "Bearer " + orgAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(customReq)))
                .andExpect(status().isConflict());

        // Create v2 from published v1
        mockMvc.perform(post("/api/v1/organizer/layouts/{id}/new-version", customLayoutId)
                        .header("Authorization", "Bearer " + orgAToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.versionNumber", is(2)))
                .andExpect(jsonPath("$.published", is(false)))
                .andExpect(jsonPath("$.totalSeats", is(37)));
    }

    @Test
    void eventSpecificInventoryAndConcurrentSeatReservation() throws Exception {
        String orgToken = createToken("sub-ven-conc-1", "orgconc@eventora.local", "Org Conc", List.of("ORGANIZER"));
        onboardOrganizer(orgToken, "Concurrent Org");

        SaveVenueRequest venueReq = new SaveVenueRequest(
                "Arena One", "1 Arena Way", "Mumbai", "Maharashtra", "India", null, 20, List.of(), null, null
        );
        MvcResult vRes = mockMvc.perform(post("/api/v1/organizer/venues")
                        .header("Authorization", "Bearer " + orgToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(venueReq)))
                .andExpect(status().isCreated())
                .andReturn();
        String venueId = objectMapper.readTree(vRes.getResponse().getContentAsString()).get("id").asText();

        MvcResult lRes = mockMvc.perform(post("/api/v1/organizer/venues/{id}/layouts", venueId)
                        .header("Authorization", "Bearer " + orgToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new CreateLayoutRequest("Arena Grid", LayoutMode.STANDARD_GRID, "STAGE"))))
                .andExpect(status().isCreated())
                .andReturn();
        String layoutId = objectMapper.readTree(lRes.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(post("/api/v1/organizer/layouts/{id}/generate-grid", layoutId)
                        .header("Authorization", "Bearer " + orgToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new GenerateGridRequest("Main", 2, 2, "STANDARD", List.of("B2"), List.of()))))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/organizer/layouts/{id}/publish-version", layoutId)
                        .header("Authorization", "Bearer " + orgToken))
                .andExpect(status().isOk());

        UUID event1Id = createReservedEvent(orgToken, "Concert Night 1");
        UUID event2Id = createReservedEvent(orgToken, "Concert Night 2");

        mockMvc.perform(put("/api/v1/organizer/events/{eventId}/seating-layout", event1Id)
                        .param("layoutId", layoutId)
                        .header("Authorization", "Bearer " + orgToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.layout.totalSeats", is(4)));

        mockMvc.perform(put("/api/v1/organizer/events/{eventId}/seating-layout", event2Id)
                        .param("layoutId", layoutId)
                        .header("Authorization", "Bearer " + orgToken))
                .andExpect(status().isOk());

        // Publish event 1 so public endpoints can inspect it
        Event e1 = eventRepository.findById(event1Id).orElseThrow();
        e1.setStatus(EventStatus.PUBLISHED);
        eventRepository.save(e1);

        // 3 available seats (B2 is BLOCKED)
        MvcResult availRes = mockMvc.perform(get("/api/v1/public/events/{id}/available-seats", event1Id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andReturn();
        UUID targetSeatId = UUID.fromString(
                objectMapper.readTree(availRes.getResponse().getContentAsString()).get(0).get("id").asText()
        );

        // Two threads race to reserve the exact same seat on Event 1 -> only 1 succeeds
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        Instant until = Instant.now().plus(15, ChronoUnit.MINUTES);

        Future<Boolean> f1 = pool.submit(() -> {
            ready.countDown();
            start.await();
            return venueSeatingService.reserveSeatForEvent(event1Id, targetSeatId, until);
        });
        Future<Boolean> f2 = pool.submit(() -> {
            ready.countDown();
            start.await();
            return venueSeatingService.reserveSeatForEvent(event1Id, targetSeatId, until);
        });
        ready.await();
        start.countDown();
        int successes = (f1.get() ? 1 : 0) + (f2.get() ? 1 : 0);
        pool.shutdown();
        assertEquals(1, successes);

        // Event 1 now has 2 available seats, while Event 2's same physical seat is still AVAILABLE
        mockMvc.perform(get("/api/v1/public/events/{id}/available-seats", event1Id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));
        assertEquals(3, inventoryRepository.findAllByEventIdAndStatus(event2Id, EventSeatStatus.AVAILABLE).size());
    }

    private UUID createReservedEvent(String orgToken, String title) throws Exception {
        SaveEventRequest req = new SaveEventRequest(
                title,
                "Live show",
                TECH_CATEGORY_ID,
                CONCERT_TYPE_ID,
                null,
                "English",
                List.of("music"),
                Instant.now().plus(10, ChronoUnit.DAYS),
                Instant.now().plus(11, ChronoUnit.DAYS),
                "Asia/Kolkata",
                "Arena One",
                "1 Arena Way",
                "Mumbai",
                "Maharashtra",
                "India",
                null,
                null,
                SeatingMode.RESERVED_SEATING,
                null,
                null
        );
        MvcResult res = mockMvc.perform(post("/api/v1/organizer/events")
                        .header("Authorization", "Bearer " + orgToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode node = objectMapper.readTree(res.getResponse().getContentAsString());
        return UUID.fromString(node.get("id").asText());
    }

    private void onboardOrganizer(String token, String name) throws Exception {
        CreateOrganizerProfileRequest profile = new CreateOrganizerProfileRequest(
                name,
                OrganizationType.REGISTERED_COMPANY,
                "Lead Person",
                "contact@eventora.local",
                "+919900001122",
                "123 Residency Road",
                "Bengaluru",
                "Karnataka",
                "India",
                "560001",
                "https://eventora.local",
                "Verified organizer"
        );
        mockMvc.perform(post("/api/v1/organizer/profile")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(profile)))
                .andExpect(status().isCreated());
    }

    private String createToken(String subject, String email, String name, List<String> roles)
            throws JOSEException {
        Instant now = Instant.now();
        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .subject(subject)
                .claim("email", email)
                .claim("name", name)
                .claim("realm_access", Map.of("roles", roles))
                .issueTime(Date.from(now))
                .expirationTime(Date.from(now.plusSeconds(3600)))
                .build();
        SignedJWT signedJWT = new SignedJWT(
                new JWSHeader.Builder(JWSAlgorithm.RS256).keyID(TEST_RSA_KEY.getKeyID()).build(),
                claims
        );
        signedJWT.sign(new RSASSASigner(TEST_RSA_KEY));
        return signedJWT.serialize();
    }
}
