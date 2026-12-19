package com.eventora.common.storage;

import com.eventora.common.BusinessException;
import com.eventora.common.ResourceNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import org.springframework.http.HttpStatus;
import software.amazon.awssdk.core.ResponseBytes;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.CreateBucketRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.HeadBucketRequest;
import software.amazon.awssdk.services.s3.model.NoSuchBucketException;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.S3Exception;

public class S3ObjectStorageService implements ObjectStorageService {

    private final S3Client s3Client;
    private final String bucketName;

    public S3ObjectStorageService(S3Client s3Client, String bucketName) {
        this.s3Client = s3Client;
        this.bucketName = bucketName;
    }

    @Override
    public String getBucketName() {
        return bucketName;
    }

    @Override
    public void putObject(String objectKey, InputStream inputStream, long contentLength, String contentType) {
        ensureBucketExists();
        try {
            PutObjectRequest request = PutObjectRequest.builder()
                    .bucket(bucketName)
                    .key(objectKey)
                    .contentType(contentType)
                    .contentLength(contentLength)
                    .build();
            s3Client.putObject(request, RequestBody.fromInputStream(inputStream, contentLength));
        } catch (S3Exception ex) {
            throw new BusinessException("Failed to store object in storage service", HttpStatus.BAD_GATEWAY);
        }
    }

    @Override
    public StoredObjectData getObject(String objectKey) {
        try {
            GetObjectRequest request = GetObjectRequest.builder()
                    .bucket(bucketName)
                    .key(objectKey)
                    .build();
            ResponseBytes<GetObjectResponse> bytes = s3Client.getObjectAsBytes(request);
            String contentType = bytes.response().contentType();
            if (contentType == null || contentType.isBlank()) {
                contentType = "application/octet-stream";
            }
            return new StoredObjectData(bytes.asByteArray(), contentType);
        } catch (NoSuchKeyException ex) {
            throw new ResourceNotFoundException("Stored file not found");
        } catch (S3Exception ex) {
            throw new BusinessException("Failed to retrieve object from storage service", HttpStatus.BAD_GATEWAY);
        }
    }

    private void ensureBucketExists() {
        try {
            s3Client.headBucket(HeadBucketRequest.builder().bucket(bucketName).build());
        } catch (NoSuchBucketException ex) {
            s3Client.createBucket(CreateBucketRequest.builder().bucket(bucketName).build());
        } catch (S3Exception ex) {
            if (ex.statusCode() == 404) {
                s3Client.createBucket(CreateBucketRequest.builder().bucket(bucketName).build());
            } else {
                throw new BusinessException("Object storage is unavailable", HttpStatus.BAD_GATEWAY);
            }
        }
    }
}
