package com.eventora.verification;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.eventora.common.ResourceNotFoundException;
import com.eventora.common.storage.ObjectStorageService;
import com.eventora.common.storage.StoredObjectData;
import com.eventora.event.EventRepository;
import com.eventora.event.SaveEventRequest;
import com.eventora.event.SeatingMode;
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
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class EventVerificationIntegrationTest {

    private static final RSAKey TEST_RSA_KEY;
    private static final UUID TECH_CATEGORY_ID = UUID.fromString("22222222-2222-2222-2222-222222222201");
    private static final UUID TECH_FEST_TYPE_ID = UUID.fromString("33333333-3333-3333-3333-333333333303");

    static {
        try {
            TEST_RSA_KEY = new RSAKeyGenerator(2048).keyID("test-verify-key-1").generate();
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
                    } catch (Exception ex) {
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
    private EventReviewRepository reviewRepository;

    @Autowired
    private EventRepository eventRepository;

    @Autowired
    private OrganizerRepository organizerRepository;

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void cleanup() {
        reviewRepository.deleteAll();
        eventRepository.deleteAll();
        organizerRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void completeAdminReviewChangesResubmitApprovePublishAndAuditHistory() throws Exception {
        String orgToken = createToken("sub-ver-org-1", "orgver@eventora.local", "Organizer Ver", List.of("ORGANIZER"));
        String adminToken = createToken("sub-ver-admin-1", "adminver@eventora.local", "Admin Ver", List.of("ADMIN"));
        onboardOrganizer(orgToken, "Verified Org");

        String eventId = createAndSubmitEvent(orgToken, "Cloud Native Day");

        // Non-admin cannot approve
        mockMvc.perform(post("/api/v1/admin/events/{id}/approve", eventId)
                        .header("Authorization", "Bearer " + orgToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());

        // Admin queue shows 1 pending
        mockMvc.perform(get("/api/v1/admin/event-reviews")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pendingReviewCount", is(1)))
                .andExpect(jsonPath("$.events", hasSize(1)));

        // Request changes requires remarks
        mockMvc.perform(post("/api/v1/admin/events/{id}/request-changes", eventId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());

        // Admin requests changes with remarks
        mockMvc.perform(post("/api/v1/admin/events/{id}/request-changes", eventId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ReviewDecisionRequest("Missing venue proof", "Please attach hall booking bill.", false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.event.status", is("CHANGES_REQUESTED")));

        // Organizer sees feedback and resubmits
        mockMvc.perform(get("/api/v1/organizer/events/{id}/reviews", eventId)
                        .header("Authorization", "Bearer " + orgToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));

        mockMvc.perform(post("/api/v1/organizer/events/{id}/resubmit", eventId)
                        .header("Authorization", "Bearer " + orgToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ReviewDecisionRequest(null, "Uploaded hall bill.", false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("PENDING_REVIEW")));

        // Admin approves (not yet published)
        mockMvc.perform(post("/api/v1/admin/events/{id}/approve", eventId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ReviewDecisionRequest(null, "Documents verified.", false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.event.status", is("APPROVED")));

        // Still not publicly listed until published
        mockMvc.perform(get("/api/v1/public/events"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(0)));

        // Admin publishes approved event
        mockMvc.perform(post("/api/v1/admin/events/{id}/publish", eventId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.event.status", is("PUBLISHED")))
                .andExpect(jsonPath("$.reviewHistory", hasSize(5)));

        // Now publicly visible
        mockMvc.perform(get("/api/v1/public/events"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].title", is("Cloud Native Day")));
    }

    @Test
    void preventsOrganizerSelfApprovalAndEnforcesRejectionRemarks() throws Exception {
        String dualRoleToken = createToken(
                "sub-ver-dual-1",
                "dual@eventora.local",
                "Dual User",
                List.of("ORGANIZER", "ADMIN")
        );
        String adminToken = createToken(
                "sub-ver-admin-2",
                "admin2@eventora.local",
                "Admin Two",
                List.of("ADMIN")
        );
        onboardOrganizer(dualRoleToken, "Dual Role Org");
        String eventId = createAndSubmitEvent(dualRoleToken, "Self Approval Attempt Event");

        // Same user cannot approve their own event even with ADMIN role
        mockMvc.perform(post("/api/v1/admin/events/{id}/approve", eventId)
                        .header("Authorization", "Bearer " + dualRoleToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());

        // Rejection without remarks fails
        mockMvc.perform(post("/api/v1/admin/events/{id}/reject", eventId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());

        // Different admin can reject with reason
        mockMvc.perform(post("/api/v1/admin/events/{id}/reject", eventId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ReviewDecisionRequest("Policy violation", "Event violates guidelines.", false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.event.status", is("REJECTED")));

        mockMvc.perform(get("/api/v1/public/events"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(0)));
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

    private String createAndSubmitEvent(String orgToken, String title) throws Exception {
        SaveEventRequest req = new SaveEventRequest(
                title,
                "Event description",
                TECH_CATEGORY_ID,
                TECH_FEST_TYPE_ID,
                null,
                "English",
                List.of("cloud"),
                Instant.now().plus(10, ChronoUnit.DAYS),
                Instant.now().plus(11, ChronoUnit.DAYS),
                "Asia/Kolkata",
                "Main Hall",
                "100 MG Road",
                "Bengaluru",
                "Karnataka",
                "India",
                null,
                null,
                SeatingMode.GENERAL_ADMISSION,
                null,
                null
        );
        MvcResult createRes = mockMvc.perform(post("/api/v1/organizer/events")
                        .header("Authorization", "Bearer " + orgToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode node = objectMapper.readTree(createRes.getResponse().getContentAsString());
        String eventId = node.get("id").asText();

        mockMvc.perform(post("/api/v1/organizer/events/{id}/submit", eventId)
                        .header("Authorization", "Bearer " + orgToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("PENDING_REVIEW")));

        return eventId;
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
