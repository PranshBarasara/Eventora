# EVENTORA Platform

EVENTORA is an event management and online ticket booking platform built as a modular monolith with React, TypeScript, Spring Boot, PostgreSQL, Flyway, and Keycloak.

## Phase 1 Scope

- Monorepo structure (`frontend/`, `backend/`, `infrastructure/`, `documentation/`).
- Docker Compose local stack (PostgreSQL, Keycloak with realm import, Redis, RabbitMQ, MinIO).
- Spring Boot modular monolith with Spring Security OAuth2 Resource Server (JWT), Flyway identity migrations, health endpoints, OpenAPI documentation, and identity/staff APIs.
- React + TypeScript + Vite frontend with OIDC Authorization Code Flow with PKCE, protected organizer/admin routes, access denied handling, and role-based navigation.

## Prerequisites

- Java 21+ (tested with Java 24)
- Node.js 20+ and npm
- Docker Desktop (for PostgreSQL, Keycloak, Redis, RabbitMQ, MinIO)

## Local Setup

1. Copy environment variables:
   ```bash
   cp .env.example .env
   ```

2. Start infrastructure services:
   ```bash
   docker compose up -d
   ```

3. Start the Spring Boot backend:
   ```bash
   cd backend
   ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
   ```

4. Start the React frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Service URLs

- Frontend: http://localhost:5173
- Backend API: http://localhost:8080
- Backend Health: http://localhost:8080/api/v1/health
- Swagger UI: http://localhost:8080/swagger-ui.html
- Keycloak: http://localhost:8180
- RabbitMQ Management: http://localhost:15672
- MinIO Console: http://localhost:9001

## Running Tests

Backend:
```bash
cd backend
./mvnw test
```

Frontend:
```bash
cd frontend
npm test
```
