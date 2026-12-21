package com.eventora.event;

import java.util.UUID;

public record EventSubmittedApplicationEvent(UUID eventId, UUID actorUserId) {
}
