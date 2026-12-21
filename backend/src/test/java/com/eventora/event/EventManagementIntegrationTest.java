package com.eventora.event;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.eventora.common.ResourceNotFoundException;
import com.eventora.common.storage.ObjectStorageService;
import com.eventora.common.storage.StoredObjectData;
import com.eventora.identity.UserRepository;
import com.eventora.organizer.CreateOrganizerProfileRequest;
import com.eventora.organizer.OrganizationType;
import com.eventora.organizer.OrganizerRepository;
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
import java.io.IOException;
import java.io.InputStream;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class EventManagementIntegrationTest {

    private static final RSAKey TEST_RSA_KEY;
    private static final UUID TECH_CATEGORY_ID = UUID.fromString("22222222-2222-2222-2222-222222222201");
    private static final UUID MUSIC_CATEGORY_ID = UUID.fromString("22222222-2222-2222-2222-222222222202");
    private static final UUID TECH_FEST_TYPE_ID = UUID.fromString("33333333-3333-3333-3333-333333333303");
    private static final UUID OTHER_TYPE_ID = UUID.fromString("33333333-3333-3333-3333-333333333314");

    static {
        try {
            TEST_RSA_KEY = new RSAKeyGenerator(2048).keyID("test-event-key-1").generate();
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

        @Bean
        @Primary
        ObjectStorageService inMemoryObjectStorageService() {
            return new ObjectStorageService() {
                private final Map<String, StoredObjectData> store = new ConcurrentHashMap<>();

                @Override
                public void putObject(String objectKey, InputStream inputStream, long size, String contentType) {
                    try {
                        store.put(objectKey, new StoredObjectData(inputStream.readAllBytes(), contentType));
                    } catch (IOException ex) {
                        throw new IllegalStateException(ex);
                    }
                }

                @Override
                public StoredObjectData getObject(String objectKey) {
                    StoredObjectData data = store.get(objectKey);
                    if (data == null) {
                        throw new ResourceNotFoundException("Object not found: " + objectKey);
                    }
                    return data;
                }

                @Override
                public String getBucketName() {
                    return "eventora-test";
                }
            };
        }
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private EventMediaRepository mediaRepository;

    @Autowired
    private EventDocumentRepository documentRepository;

    @Autowired
    private EventRepository eventRepository;

    @Autowired
    private OrganizerRepository organizerRepository;

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void cleanup() {
        mediaRepository.deleteAll();
        documentRepository.deleteAll();
        eventRepository.deleteAll();
        organizerRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void seededCategoriesAndEventTypesArePubliclyAvailable() throws Exception {
        mockMvc.perform(get("/api/v1/public/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(9)));

        mockMvc.perform(get("/api/v1/public/event-types"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(14)))
                .andExpect(jsonPath("$[?(@.code=='OTHER')].name", hasItem("Other")));
    }

    @Test
    void organizerCreatesEditsDuplicatesSubmitsAndDeletesDraftEvents() throws Exception {
        String orgToken = createToken("sub-evt-org-1", "org1@eventora.local", "Org One", List.of("ORGANIZER"));
        onboardOrganizer(orgToken, "Org One Events");

        SaveEventRequest invalidDates = buildEventRequest(
                "Invalid Dates Summit",
                TECH_CATEGORY_ID,
                TECH_FEST_TYPE_ID,
                null,
                Instant.now().plus(10, ChronoUnit.DAYS),
                Instant.now().plus(9, ChronoUnit.DAYS)
        );
        mockMvc.perform(post("/api/v1/organizer/events")
                        .header("Authorization", "Bearer " + orgToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidDates)))
                .andExpect(status().isBadRequest());

        SaveEventRequest missingCustomOther = buildEventRequest(
                "Custom Missing",
                TECH_CATEGORY_ID,
                OTHER_TYPE_ID,
                "   ",
                Instant.now().plus(5, ChronoUnit.DAYS),
                Instant.now().plus(6, ChronoUnit.DAYS)
        );
        mockMvc.perform(post("/api/v1/organizer/events")
                        .header("Authorization", "Bearer " + orgToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(missingCustomOther)))
                .andExpect(status().isBadRequest());

        SaveEventRequest validOther = buildEventRequest(
                "AI Builders Meetup",
                TECH_CATEGORY_ID,
                OTHER_TYPE_ID,
                "Developer Unconference",
                Instant.now().plus(5, ChronoUnit.DAYS),
                Instant.now().plus(6, ChronoUnit.DAYS)
        );
        MvcResult createResult = mockMvc.perform(post("/api/v1/organizer/events")
                        .header("Authorization", "Bearer " + orgToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validOther)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status", is("DRAFT")))
                .andExpect(jsonPath("$.eventTypeCode", is("OTHER")))
                .andExpect(jsonPath("$.customEventTypeLabel", is("Developer Unconference")))
                .andReturn();

        JsonNode createdNode = objectMapper.readTree(createResult.getResponse().getContentAsString());
        String eventId = createdNode.get("id").asText();

        MockMultipartFile badPoster = new MockMultipartFile(
                "file", "poster.txt", "text/plain", "not-an-image".getBytes());
        mockMvc.perform(multipart("/api/v1/organizer/events/{id}/media", eventId)
                        .file(badPoster)
                        .param("mediaType", "POSTER")
                        .header("Authorization", "Bearer " + orgToken))
                .andExpect(status().isBadRequest());

        MockMultipartFile goodPoster = new MockMultipartFile(
                "file", "poster.png", "image/png", new byte[]{1, 2, 3, 4});
        mockMvc.perform(multipart("/api/v1/organizer/events/{id}/media", eventId)
                        .file(goodPoster)
                        .param("mediaType", "POSTER")
                        .header("Authorization", "Bearer " + orgToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.mediaType", is("POSTER")));

        SaveEventRequest updatedRequest = buildEventRequest(
                "AI Builders Meetup Updated",
                TECH_CATEGORY_ID,
                TECH_FEST_TYPE_ID,
                null,
                Instant.now().plus(7, ChronoUnit.DAYS),
                Instant.now().plus(8, ChronoUnit.DAYS)
        );
        mockMvc.perform(put("/api/v1/organizer/events/{id}", eventId)
                        .header("Authorization", "Bearer " + orgToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updatedRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title", is("AI Builders Meetup Updated")));

        MvcResult dupResult = mockMvc.perform(post("/api/v1/organizer/events/{id}/duplicate", eventId)
                        .header("Authorization", "Bearer " + orgToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status", is("DRAFT")))
                .andReturn();
        String dupId = objectMapper.readTree(dupResult.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(post("/api/v1/organizer/events/{id}/submit", eventId)
                        .header("Authorization", "Bearer " + orgToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("PENDING_REVIEW")));

        mockMvc.perform(delete("/api/v1/organizer/events/{id}", eventId)
                        .header("Authorization", "Bearer " + orgToken))
                .andExpect(status().isConflict());

        mockMvc.perform(delete("/api/v1/organizer/events/{id}", dupId)
                        .header("Authorization", "Bearer " + orgToken))
                .andExpect(status().isNoContent());
    }

    @Test
    void enforcesOwnershipAndPublicVisibilityRules() throws Exception {
        String orgAToken = createToken("sub-evt-org-a", "orga@eventora.local", "Org A", List.of("ORGANIZER"));
        String orgBToken = createToken("sub-evt-org-b", "orgb@eventora.local", "Org B", List.of("ORGANIZER"));
        onboardOrganizer(orgAToken, "Org A Live");
        onboardOrganizer(orgBToken, "Org B Live");

        SaveEventRequest draftReq = buildEventRequest(
                "Private Draft Concert",
                MUSIC_CATEGORY_ID,
                TECH_FEST_TYPE_ID,
                null,
                Instant.now().plus(12, ChronoUnit.DAYS),
                Instant.now().plus(13, ChronoUnit.DAYS)
        );
        MvcResult createRes = mockMvc.perform(post("/api/v1/organizer/events")
                        .header("Authorization", "Bearer " + orgAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(draftReq)))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode created = objectMapper.readTree(createRes.getResponse().getContentAsString());
        UUID eventId = UUID.fromString(created.get("id").asText());
        String slug = created.get("slug").asText();

        mockMvc.perform(get("/api/v1/organizer/events/{id}", eventId)
                        .header("Authorization", "Bearer " + orgBToken))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/v1/public/events"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(0)));

        mockMvc.perform(get("/api/v1/public/events/{slug}", slug))
                .andExpect(status().isNotFound());

        Event entity = eventRepository.findById(eventId).orElseThrow();
        entity.setStatus(EventStatus.PUBLISHED);
        eventRepository.save(entity);

        mockMvc.perform(get("/api/v1/public/events")
                        .param("city", "Bengaluru")
                        .param("categoryId", MUSIC_CATEGORY_ID.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].slug", is(slug)));

        mockMvc.perform(get("/api/v1/public/events/{slug}", slug))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title", is("Private Draft Concert")));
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

    private SaveEventRequest buildEventRequest(
            String title,
            UUID categoryId,
            UUID eventTypeId,
            String customEventTypeLabel,
            Instant startAt,
            Instant endAt
    ) {
        return new SaveEventRequest(
                title,
                "Full description for " + title,
                categoryId,
                eventTypeId,
                customEventTypeLabel,
                "English",
                List.of("tech", "conference"),
                startAt,
                endAt,
                "Asia/Kolkata",
                "Main Auditorium",
                "100 MG Road",
                "Bengaluru",
                "Karnataka",
                "India",
                null,
                null,
                SeatingMode.GENERAL_ADMISSION,
                "General: 200 tickets",
                "Carry photo ID"
        );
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
