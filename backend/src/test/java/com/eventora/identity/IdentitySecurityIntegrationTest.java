package com.eventora.identity;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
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

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class IdentitySecurityIntegrationTest {

    private static final RSAKey TEST_RSA_KEY;

    static {
        try {
            TEST_RSA_KEY = new RSAKeyGenerator(2048).keyID("test-key-1").generate();
        } catch (JOSEException ex) {
            throw new IllegalStateException(ex);
        }
    }

    @TestConfiguration
    static class TestJwtConfig {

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
    private OrganizerStaffRepository organizerStaffRepository;

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void cleanUp() {
        organizerStaffRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void healthEndpointIsPubliclyAccessible() throws Exception {
        mockMvc.perform(get("/api/v1/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("UP")))
                .andExpect(jsonPath("$.service", is("eventora-backend")));
    }

    @Test
    void missingInvalidAndExpiredTokensReturnUnauthorized() throws Exception {
        mockMvc.perform(get("/api/v1/identity/me"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/v1/identity/me")
                        .header("Authorization", "Bearer not.a.valid.jwt"))
                .andExpect(status().isUnauthorized());

        String expiredToken = createSignedJwt(
                "org-expired",
                "expired@eventora.local",
                "Expired User",
                List.of("ORGANIZER"),
                Instant.now().minusSeconds(120)
        );
        mockMvc.perform(get("/api/v1/identity/me")
                        .header("Authorization", "Bearer " + expiredToken))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void organizerAuthenticatesAndCannotAccessAdminEndpoints() throws Exception {
        String organizerToken = createSignedJwt(
                "org-sub-1",
                "organizer@eventora.local",
                "Olivia Organizer",
                List.of("ORGANIZER"),
                Instant.now().plusSeconds(300)
        );

        mockMvc.perform(get("/api/v1/identity/me")
                        .header("Authorization", "Bearer " + organizerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email", is("organizer@eventora.local")))
                .andExpect(jsonPath("$.roles", hasItem("ORGANIZER")))
                .andExpect(jsonPath("$.status", is("ACTIVE")));

        mockMvc.perform(get("/api/v1/identity/roles")
                        .header("Authorization", "Bearer " + organizerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.roles", hasItem("ORGANIZER")));

        mockMvc.perform(get("/api/v1/admin/identity/overview")
                        .header("Authorization", "Bearer " + organizerToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminAuthenticatesAndAccessesAdminEndpoint() throws Exception {
        String adminToken = createSignedJwt(
                "admin-sub-1",
                "admin@eventora.local",
                "Alex Admin",
                List.of("ADMIN"),
                Instant.now().plusSeconds(300)
        );

        mockMvc.perform(get("/api/v1/admin/identity/overview")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.adminEmail", is("admin@eventora.local")));
    }

    @Test
    void customerCannotAccessOrganizerOrAdminEndpoints() throws Exception {
        String customerToken = createSignedJwt(
                "cust-sub-1",
                "customer@eventora.local",
                "Clara Customer",
                List.of("CUSTOMER"),
                Instant.now().plusSeconds(300)
        );

        mockMvc.perform(get("/api/v1/organizer/employees")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/admin/identity/overview")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void organizerCannotCreateMoreThanThreeActiveEmployeesAndEmployeeIsScoped() throws Exception {
        String organizerAToken = createSignedJwt(
                "org-a-sub",
                "orga@eventora.local",
                "Organizer A",
                List.of("ORGANIZER"),
                Instant.now().plusSeconds(300)
        );
        String organizerBToken = createSignedJwt(
                "org-b-sub",
                "orgb@eventora.local",
                "Organizer B",
                List.of("ORGANIZER"),
                Instant.now().plusSeconds(300)
        );

        mockMvc.perform(get("/api/v1/identity/me")
                        .header("Authorization", "Bearer " + organizerAToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/identity/me")
                        .header("Authorization", "Bearer " + organizerBToken))
                .andExpect(status().isOk());

        User organizerA = userRepository.findByOidcSubject("org-a-sub").orElseThrow();
        User organizerB = userRepository.findByOidcSubject("org-b-sub").orElseThrow();

        String firstStaffId = null;
        for (int i = 1; i <= 3; i++) {
            CreateEmployeeRequest req = new CreateEmployeeRequest(
                    "emp-sub-" + i,
                    "emp" + i + "@eventora.local",
                    "Employee " + i,
                    Set.of(StaffPermission.SCAN_TICKETS, StaffPermission.VIEW_CHECKIN_RECORDS)
            );
            String responseBody = mockMvc.perform(post("/api/v1/organizer/employees")
                            .header("Authorization", "Bearer " + organizerAToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(req)))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.status", is("ACTIVE")))
                    .andReturn()
                    .getResponse()
                    .getContentAsString();
            if (i == 1) {
                firstStaffId = objectMapper.readTree(responseBody).get("staffId").asText();
            }
        }

        CreateEmployeeRequest fourthReq = new CreateEmployeeRequest(
                "emp-sub-4",
                "emp4@eventora.local",
                "Employee 4",
                Set.of(StaffPermission.SCAN_TICKETS)
        );
        mockMvc.perform(post("/api/v1/organizer/employees")
                        .header("Authorization", "Bearer " + organizerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(fourthReq)))
                .andExpect(status().isConflict());

        String employee1Token = createSignedJwt(
                "emp-sub-1",
                "emp1@eventora.local",
                "Employee 1",
                List.of("ORGANIZER_EMPLOYEE"),
                Instant.now().plusSeconds(300)
        );

        mockMvc.perform(get("/api/v1/identity/me")
                        .header("Authorization", "Bearer " + employee1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.organizerId", is(organizerA.getId().toString())))
                .andExpect(jsonPath("$.permissions", containsInAnyOrder("SCAN_TICKETS", "VIEW_CHECKIN_RECORDS")));

        mockMvc.perform(get("/api/v1/organizer/" + organizerA.getId() + "/employees/" + firstStaffId)
                        .header("Authorization", "Bearer " + employee1Token))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/organizer/" + organizerB.getId() + "/employees/" + firstStaffId)
                        .header("Authorization", "Bearer " + employee1Token))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/organizer/" + organizerA.getId() + "/employees/" + firstStaffId)
                        .header("Authorization", "Bearer " + organizerBToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/v1/organizer/employees/" + firstStaffId + "/status")
                        .header("Authorization", "Bearer " + organizerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateEmployeeStatusRequest(StaffStatus.INACTIVE))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("INACTIVE")));

        mockMvc.perform(get("/api/v1/identity/me")
                        .header("Authorization", "Bearer " + employee1Token))
                .andExpect(status().isForbidden());
    }

    @Test
    void suspendedUserIsDeniedAccess() throws Exception {
        String token = createSignedJwt(
                "suspended-sub",
                "suspended@eventora.local",
                "Suspended User",
                List.of("ORGANIZER"),
                Instant.now().plusSeconds(300)
        );

        mockMvc.perform(get("/api/v1/identity/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        User user = userRepository.findByOidcSubject("suspended-sub").orElseThrow();
        user.setStatus(UserStatus.SUSPENDED);
        userRepository.save(user);

        mockMvc.perform(get("/api/v1/identity/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    private String createSignedJwt(
            String subject,
            String email,
            String name,
            List<String> realmRoles,
            Instant expiresAt
    ) throws JOSEException {
        Instant now = Instant.now();
        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .subject(subject)
                .issuer("http://localhost:8180/realms/eventora")
                .issueTime(Date.from(now.minusSeconds(10)))
                .expirationTime(Date.from(expiresAt))
                .jwtID(UUID.randomUUID().toString())
                .claim("email", email)
                .claim("name", name)
                .claim("preferred_username", email)
                .claim("realm_access", Map.of("roles", realmRoles))
                .build();

        SignedJWT signedJwt = new SignedJWT(
                new JWSHeader.Builder(JWSAlgorithm.RS256).keyID(TEST_RSA_KEY.getKeyID()).build(),
                claims
        );
        signedJwt.sign(new RSASSASigner(TEST_RSA_KEY));
        return signedJwt.serialize();
    }
}
