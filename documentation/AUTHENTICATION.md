# EVENTORA Authentication and Authorization (Phase 1)

## Overview

EVENTORA uses Keycloak as the OpenID Connect (OIDC) identity provider. Customers can browse public pages and book tickets without logging in. Organizers, organizer employees, and platform administrators authenticate through Keycloak using the OIDC Authorization Code Flow with PKCE.

No user passwords are stored in the EVENTORA PostgreSQL database. EVENTORA links local user records to Keycloak identities using the unique OIDC `sub` claim (`oidc_subject`).

## Roles and Permissions

- `CUSTOMER`: Optional customer role; public browsing and guest checkout do not require login.
- `ORGANIZER`: Organization owner who can manage organization resources and up to three active employee accounts.
- `ORGANIZER_EMPLOYEE`: Staff account scoped to a single organizer organization with granular permissions.
- `ADMIN`: Platform administrator with full platform governance access.

### Granular Staff Permissions

- `MANAGE_EVENT_CONFIG`
- `VIEW_ATTENDEES`
- `SCAN_TICKETS`
- `VIEW_CHECKIN_RECORDS`

## Database Schema (`V1__init_identity_schema.sql`)

- `users`: Stores `id` (UUID), `oidc_subject` (unique), `email`, `full_name`, `status` (`ACTIVE`, `SUSPENDED`, `DEACTIVATED`), `created_at`, `updated_at`.
- `roles`: Seeded with `CUSTOMER`, `ORGANIZER`, `ORGANIZER_EMPLOYEE`, `ADMIN`.
- `user_roles`: Join table mapping `user_id` to `role_id`.
- `organizer_staff`: Links `organizer_user_id` and `employee_user_id`, tracks `status` (`ACTIVE`, `INACTIVE`, `REVOKED`), `permissions` (JSONB), and audit fields (`created_by`, `updated_by`, `created_at`, `updated_at`).

## Backend Security Architecture

- Stateless JWT validation via `spring-boot-starter-oauth2-resource-server`.
- Custom `KeycloakJwtAuthenticationConverter` extracts realm and client roles into Spring Security `GrantedAuthority` instances (`ROLE_*`).
- Account status validation rejects `SUSPENDED` or `DEACTIVATED` users with `403 Forbidden`.
- CORS configured via `app.cors.allowed-origins`.
- CSRF disabled for stateless Bearer-token REST APIs.

## API Endpoints

- `GET /api/v1/health`: Public health check.
- `GET /api/v1/identity/me`: Returns the authenticated user profile, status, roles, and organizer staff membership if applicable.
- `GET /api/v1/identity/roles`: Returns the authenticated user's roles and effective permissions.
- `GET /api/v1/organizer/employees`: Lists employees for the authenticated organizer (or scoped organizer).
- `POST /api/v1/organizer/employees`: Creates/links an employee account under the organizer, enforcing a maximum of 3 active employees in a database transaction.
- `PATCH /api/v1/organizer/employees/{employeeId}/status`: Activates or deactivates an employee account owned by the organizer.
- `GET /api/v1/admin/identity/overview`: Admin-only verification endpoint.

## Frontend OIDC PKCE Flow

- Uses `oidc-client-ts` configured with `response_type: "code"`, PKCE `S256`, and `WebStorageStateStore` (`sessionStorage`).
- Handles `/auth/callback` redirect, token expiry events, silent renewal / session expiry sign-out, and OIDC end-session logout.
- `ProtectedRoute` guards `/organizer/*` and `/admin/*` routes and redirects unauthorized roles to `/access-denied`.
