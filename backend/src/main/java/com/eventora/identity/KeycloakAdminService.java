package com.eventora.identity;

import com.eventora.common.BusinessException;
import java.net.URI;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

@Service
@EnableConfigurationProperties(KeycloakAdminProperties.class)
public class KeycloakAdminService {

    private final KeycloakAdminProperties properties;
    private final RestClient restClient;

    public KeycloakAdminService(KeycloakAdminProperties properties) {
        this.properties = properties;
        this.restClient = RestClient.create();
    }

    public String provisionEmployeeUser(String email, String fullName, String password) {
        if (!properties.enabled()) {
            return "pending:" + UUID.randomUUID();
        }
        if (password == null || password.isBlank()) {
            throw new BusinessException("Password is required to create a Keycloak employee account", HttpStatus.BAD_REQUEST);
        }

        String adminToken = fetchAdminAccessToken();
        String userId = createOrUpdateUser(adminToken, email, fullName, password);
        assignRealmRole(adminToken, userId, RoleName.ORGANIZER_EMPLOYEE.name());
        return userId;
    }

    public void setUserEnabled(String oidcSubject, boolean enabled) {
        if (!properties.enabled() || oidcSubject == null || oidcSubject.startsWith("pending:")) {
            return;
        }
        try {
            String adminToken = fetchAdminAccessToken();
            restClient.put()
                    .uri(properties.serverUrl() + "/admin/realms/" + properties.realm() + "/users/" + oidcSubject)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("enabled", enabled))
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception ex) {
            throw new BusinessException("Failed to sync employee status with Keycloak", HttpStatus.BAD_GATEWAY);
        }
    }

    private String fetchAdminAccessToken() {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "password");
        form.add("client_id", properties.adminClientId());
        form.add("username", properties.adminUsername());
        form.add("password", properties.adminPassword());

        try {
            Map<String, Object> tokenResponse = restClient.post()
                    .uri(properties.serverUrl() + "/realms/" + properties.adminRealm() + "/protocol/openid-connect/token")
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(form)
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {});

            if (tokenResponse == null || tokenResponse.get("access_token") == null) {
                throw new BusinessException("Keycloak admin authentication failed", HttpStatus.BAD_GATEWAY);
            }
            return tokenResponse.get("access_token").toString();
        } catch (BusinessException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new BusinessException("Unable to authenticate with Keycloak admin API", HttpStatus.BAD_GATEWAY);
        }
    }

    private String createOrUpdateUser(String adminToken, String email, String fullName, String password) {
        String[] nameParts = splitName(fullName);
        Map<String, Object> userPayload = Map.of(
                "username", email,
                "email", email,
                "firstName", nameParts[0],
                "lastName", nameParts[1],
                "enabled", true,
                "emailVerified", true,
                "credentials", List.of(Map.of(
                        "type", "password",
                        "value", password,
                        "temporary", false
                ))
        );

        String usersUrl = properties.serverUrl() + "/admin/realms/" + properties.realm() + "/users";

        try {
            ResponseEntity<Void> response = restClient.post()
                    .uri(usersUrl)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(userPayload)
                    .retrieve()
                    .toBodilessEntity();

            URI location = response.getHeaders().getLocation();
            if (location == null) {
                throw new BusinessException("Keycloak did not return user ID", HttpStatus.BAD_GATEWAY);
            }
            String path = location.getPath();
            return path.substring(path.lastIndexOf('/') + 1);
        } catch (HttpClientErrorException.Conflict ex) {
            String existingUserId = findUserIdByEmail(adminToken, email);
            resetPasswordAndEnable(adminToken, existingUserId, password);
            return existingUserId;
        } catch (BusinessException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new BusinessException("Failed to create employee user in Keycloak", HttpStatus.BAD_GATEWAY);
        }
    }

    private String findUserIdByEmail(String adminToken, String email) {
        List<Map<String, Object>> users = restClient.get()
                .uri(properties.serverUrl() + "/admin/realms/" + properties.realm() + "/users?email={email}&exact=true", email)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                .retrieve()
                .body(new ParameterizedTypeReference<List<Map<String, Object>>>() {});

        if (users == null || users.isEmpty() || users.get(0).get("id") == null) {
            throw new BusinessException("Existing Keycloak user could not be resolved", HttpStatus.BAD_GATEWAY);
        }
        return users.get(0).get("id").toString();
    }

    private void resetPasswordAndEnable(String adminToken, String userId, String password) {
        String userBaseUrl = properties.serverUrl() + "/admin/realms/" + properties.realm() + "/users/" + userId;
        restClient.put()
                .uri(userBaseUrl)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("enabled", true, "emailVerified", true))
                .retrieve()
                .toBodilessEntity();

        restClient.put()
                .uri(userBaseUrl + "/reset-password")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("type", "password", "value", password, "temporary", false))
                .retrieve()
                .toBodilessEntity();
    }

    private void assignRealmRole(String adminToken, String userId, String roleName) {
        Map<String, Object> role = restClient.get()
                .uri(properties.serverUrl() + "/admin/realms/" + properties.realm() + "/roles/" + roleName)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                .retrieve()
                .body(new ParameterizedTypeReference<Map<String, Object>>() {});

        if (role == null) {
            throw new BusinessException("Keycloak role not found: " + roleName, HttpStatus.BAD_GATEWAY);
        }

        restClient.post()
                .uri(properties.serverUrl() + "/admin/realms/" + properties.realm() + "/users/" + userId + "/role-mappings/realm")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .body(List.of(role))
                .retrieve()
                .toBodilessEntity();
    }

    private String[] splitName(String fullName) {
        String trimmed = fullName == null ? "" : fullName.trim();
        int idx = trimmed.indexOf(' ');
        if (idx <= 0) {
            return new String[]{trimmed.isEmpty() ? "Employee" : trimmed, "Staff"};
        }
        return new String[]{trimmed.substring(0, idx).trim(), trimmed.substring(idx + 1).trim()};
    }
}
