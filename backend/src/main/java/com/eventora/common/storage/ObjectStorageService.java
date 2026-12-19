package com.eventora.common.storage;

import java.io.InputStream;

public interface ObjectStorageService {

    String getBucketName();

    void putObject(String objectKey, InputStream inputStream, long contentLength, String contentType);

    StoredObjectData getObject(String objectKey);
}
