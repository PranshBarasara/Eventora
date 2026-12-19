package com.eventora.common.storage;

public record StoredObjectData(
        byte[] content,
        String contentType
) {
}
