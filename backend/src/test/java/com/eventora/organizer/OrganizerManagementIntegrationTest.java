package com.eventora.organizer;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.eventora.common.ResourceNotFoundException;
import com.eventora.common.storage.ObjectStorageService;
import com.eventora.common.storage.StoredObjectData;
import com.eventora.identity.CreateEmployeeRequest;
import com.eventora.identity.OrganizerStaffRepository;
import com.eventora.identity.StaffPermission;
import com.eventora.identity.UpdateEmployeeRequest;
import com.eventora.identity.UserRepository;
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
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.Set;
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

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class OrganizerManagementIntegrationTest {

    private static final RSAKey TEST_RSA_KEY;

    static {
        try {
            TEST_RSA_KEY = new RSAKeyGenerator(2048).keyID("test-org-key-1").generate();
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
                public String getBucketName() {
                    return "eventora-test-bucket";
                }

                @Override
                public void putObject(String objectKey, InputStream inputStream, long contentLength, String contentType) {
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
                        throw new ResourceNotFoundException("Stored file not found");
                    }
                    return data;
                }
            };
        }
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private OrganizerDocumentRepository documentRepository;

    @Autowired
    private OrganizerRepository organizerRepository;

    @Autowired
    private OrganizerStaffRepository organizerStaffRepository;

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void cleanUp() {
        documentRepository.deleteAll();
        organizerRepository.deleteAll();
        organizerStaffRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void createUpdateAndPreventDuplicateOrganizerProfile() throws Exception {
        String orgToken = createSignedJwt("org-prof-1", "org1@eventora.local", "Org One", List.of("ORGANIZER"));

        CreateOrganizerProfileRequest createReq = new CreateOrganizerProfileRequest(
                "Aurora Events LLC",
                OrganizationType.REGISTERED_COMPANY,
                "Olivia Organizer",
                "contact@auroraevents.test",
                "+1-555-0100",
                "100 Market Street",
                "San Francisco",
                "CA",
                "USA",
                "94105",
                "https://auroraevents.test",
                "Premier live music and conference organizer."
        );

        mockMvc.perform(post("/api/v1/organizer/profile")
                        .header("Authorization", "Bearer " + orgToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.organizationName", is("Aurora Events LLC")))
                .andExpect(jsonPath("$.status", is("PENDING")))
                .andExpect(jsonPath("$.hasLogo", is(false)));

        mockMvc.perform(post("/api/v1/organizer/profile")
                        .header("Authorization", "Bearer " + orgToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isConflict());

        UpdateOrganizerProfileRequest updateReq = new UpdateOrganizerProfileRequest(
                "Aurora Live Productions",
                OrganizationType.REGISTERED_COMPANY,
                "Olivia Organizer",
                "contact@auroraevents.test",
                "+1-555-0199",
                "200 Howard Street",
                "San Francisco",
                "CA",
                "USA",
                "94105",
                "https://auroraevents.test",
                "Updated description."
        );

        mockMvc.perform(put("/api/v1/organizer/profile")
                        .header("Authorization", "Bearer " + orgToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.organizationName", is("Aurora Live Productions")))
                .andExpect(jsonPath("$.phone", is("+1-555-0199")));

        mockMvc.perform(get("/api/v1/organizer/profile")
                        .header("Authorization", "Bearer " + orgToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.address", is("200 Howard Street")));
    }

    @Test
    void documentAndLogoUploadValidationAndOwnership() throws Exception {
        String orgAToken = createSignedJwt("org-doc-a", "orga@eventora.local", "Org A", List.of("ORGANIZER"));
        String orgBToken = createSignedJwt("org-doc-b", "orgb@eventora.local", "Org B", List.of("ORGANIZER"));

        CreateOrganizerProfileRequest reqA = sampleProfileRequest("Org A Events");
        CreateOrganizerProfileRequest reqB = sampleProfileRequest("Org B Events");

        mockMvc.perform(post("/api/v1/organizer/profile")
                        .header("Authorization", "Bearer " + orgAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reqA)))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/v1/organizer/profile")
                        .header("Authorization", "Bearer " + orgBToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reqB)))
                .andExpect(status().isCreated());

        MockMultipartFile invalidExe = new MockMultipartFile(
                "file",
                "malware.exe",
                "application/x-msdownload",
                "binary".getBytes()
        );
        mockMvc.perform(multipart("/api/v1/organizer/documents")
                        .file(invalidExe)
                        .param("category", "BUSINESS_REGISTRATION")
                        .header("Authorization", "Bearer " + orgAToken))
                .andExpect(status().isBadRequest());

        MockMultipartFile validPdf = new MockMultipartFile(
                "file",
                "registration.pdf",
                "application/pdf",
                "%PDF-1.4 sample content".getBytes()
        );
        String uploadRes = mockMvc.perform(multipart("/api/v1/organizer/documents")
                        .file(validPdf)
                        .param("category", "BUSINESS_REGISTRATION")
                        .header("Authorization", "Bearer " + orgAToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.originalFilename", is("registration.pdf")))
                .andExpect(jsonPath("$.status", is("PENDING_REVIEW")))
                .andReturn()
                .getResponse()
                .getContentAsString();

        String docId = objectMapper.readTree(uploadRes).get("id").asText();

        mockMvc.perform(get("/api/v1/organizer/documents")
                        .header("Authorization", "Bearer " + orgAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));

        mockMvc.perform(get("/api/v1/organizer/documents/" + docId + "/download")
                        .header("Authorization", "Bearer " + orgAToken))
                .andExpect(status().isOk())
                .andExpect(content().bytes("%PDF-1.4 sample content".getBytes()));

        mockMvc.perform(get("/api/v1/organizer/documents/" + docId + "/download")
                        .header("Authorization", "Bearer " + orgBToken))
                .andExpect(status().isNotFound());

        MockMultipartFile logoFile = new MockMultipartFile(
                "file",
                "logo.png",
                "image/png",
                new byte[]{1, 2, 3, 4}
        );
        mockMvc.perform(multipart("/api/v1/organizer/profile/logo")
                        .file(logoFile)
                        .header("Authorization", "Bearer " + orgAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasLogo", is(true)));

        mockMvc.perform(get("/api/v1/organizer/profile/logo")
                        .header("Authorization", "Bearer " + orgAToken))
                .andExpect(status().isOk())
                .andExpect(content().bytes(new byte[]{1, 2, 3, 4}));
    }

    @Test
    void suspendedOrganizerCannotModifyProfileOrUploadDocumentsAndEmployeeCannotAccessOwnerEndpoints() throws Exception {
        String orgToken = createSignedJwt("org-susp", "susp@eventora.local", "Susp Org", List.of("ORGANIZER"));
        String empToken = createSignedJwt("emp-only", "emp@eventora.local", "Emp Only", List.of("ORGANIZER_EMPLOYEE"));

        mockMvc.perform(post("/api/v1/organizer/profile")
                        .header("Authorization", "Bearer " + orgToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(sampleProfileRequest("Suspended Co"))))
                .andExpect(status().isCreated());

        Organizer organizer = organizerRepository.findAll().get(0);
        organizer.setStatus(OrganizerStatus.SUSPENDED);
        organizerRepository.save(organizer);

        mockMvc.perform(put("/api/v1/organizer/profile")
                        .header("Authorization", "Bearer " + orgToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(sampleProfileRequest("New Name"))))
                .andExpect(status().isForbidden());

        MockMultipartFile validPdf = new MockMultipartFile(
                "file",
                "proof.pdf",
                "application/pdf",
                "pdf".getBytes()
        );
        mockMvc.perform(multipart("/api/v1/organizer/documents")
                        .file(validPdf)
                        .param("category", "TAX_CERTIFICATE")
                        .header("Authorization", "Bearer " + orgToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/organizer/profile")
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void organizerCanUpdateInviteAndDeactivateEmployee() throws Exception {
        String orgToken = createSignedJwt("org-emp-mgr", "mgr@eventora.local", "Mgr Org", List.of("ORGANIZER"));

        CreateEmployeeRequest createReq = new CreateEmployeeRequest(
                "staff-sub-1",
                "staff1@eventora.local",
                "Staff One",
                Set.of(StaffPermission.SCAN_TICKETS)
        );
        String createdJson = mockMvc.perform(post("/api/v1/organizer/employees")
                        .header("Authorization", "Bearer " + orgToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.invitationCount", is(1)))
                .andReturn()
                .getResponse()
                .getContentAsString();

        String staffId = objectMapper.readTree(createdJson).get("staffId").asText();

        UpdateEmployeeRequest updateReq = new UpdateEmployeeRequest(
                "staff1-updated@eventora.local",
                "Staff One Updated",
                Set.of(StaffPermission.SCAN_TICKETS, StaffPermission.VIEW_ATTENDEES)
        );
        mockMvc.perform(put("/api/v1/organizer/employees/" + staffId)
                        .header("Authorization", "Bearer " + orgToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName", is("Staff One Updated")))
                .andExpect(jsonPath("$.permissions", hasSize(2)));

        mockMvc.perform(post("/api/v1/organizer/employees/" + staffId + "/invite")
                        .header("Authorization", "Bearer " + orgToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.invitationCount", is(2)));

        mockMvc.perform(post("/api/v1/organizer/employees/" + staffId + "/deactivate")
                        .header("Authorization", "Bearer " + orgToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("INACTIVE")));
    }

    private CreateOrganizerProfileRequest sampleProfileRequest(String name) {
        return new CreateOrganizerProfileRequest(
                name,
                OrganizationType.INDIVIDUAL,
                "Contact Person",
                "org@eventora.local",
                "+1-555-0101",
                "123 Main St",
                "Austin",
                "TX",
                "USA",
                "78701",
                null,
                null
        );
    }

    private String createSignedJwt(
            String subject,
            String email,
            String name,
            List<String> realmRoles
    ) throws JOSEException {
        Instant now = Instant.now();
        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .subject(subject)
                .issuer("http://localhost:8180/realms/eventora")
                .issueTime(Date.from(now.minusSeconds(10)))
                .expirationTime(Date.from(now.plusSeconds(300)))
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
