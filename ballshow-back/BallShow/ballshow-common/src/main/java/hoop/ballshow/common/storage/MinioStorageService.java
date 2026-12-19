package hoop.ballshow.common.storage;

import io.minio.*;
import io.minio.errors.*;
import io.minio.http.Method;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.InputStream;

/**
 * MinIO 文件存储实现
 *
 * @author ballshow
 */
public class MinioStorageService implements StorageService {

    private static final Logger log = LoggerFactory.getLogger(MinioStorageService.class);
    public static final String STORAGE_TYPE = "minio";

    private MinioClient minioClient;
    private String bucketName;
    private String domain;

    public void init(String endpoint, String accessKey, String secretKey, String bucketName, String domain) {
        this.bucketName = bucketName;
        this.domain = domain;
        this.minioClient = MinioClient.builder()
                .endpoint(endpoint)
                .credentials(accessKey, secretKey)
                .build();
        try {
            boolean exists = minioClient.bucketExists(BucketExistsArgs.builder().bucket(bucketName).build());
            if (!exists) {
                minioClient.makeBucket(MakeBucketArgs.builder().bucket(bucketName).build());
                log.info("MinIO 存储桶创建成功: {}", bucketName);
            }
            log.info("MinIO 存储初始化完成, endpoint={}, bucket={}", endpoint, bucketName);
        } catch (Exception e) {
            log.error("MinIO 初始化失败", e);
        }
    }

    @Override
    public String getStorageType() { return STORAGE_TYPE; }

    @Override
    public String upload(InputStream inputStream, String path, String fileName) {
        try {
            String objectName = path + "/" + fileName;
            minioClient.putObject(PutObjectArgs.builder()
                    .bucket(bucketName)
                    .object(objectName)
                    .stream(inputStream, -1, 10485760)
                    .build());
            return getUrl(objectName);
        } catch (Exception e) {
            log.error("MinIO 文件上传失败: {}/{}", path, fileName, e);
            throw new RuntimeException("文件上传失败", e);
        }
    }

    @Override
    public String presignUpload(String path, int expireSeconds) {
        try {
            return minioClient.getPresignedObjectUrl(
                GetPresignedObjectUrlArgs.builder()
                    .method(Method.PUT)
                    .bucket(bucketName)
                    .object(path)
                    .expiry(expireSeconds)
                    .build()
            );
        } catch (Exception e) {
            log.error("MinIO 生成预签名URL失败: {}", path, e);
            return "";
        }
    }

    @Override
    public void delete(String path) {
        try {
            minioClient.removeObject(RemoveObjectArgs.builder().bucket(bucketName).object(path).build());
        } catch (Exception e) {
            log.error("MinIO 文件删除失败: {}", path, e);
        }
    }

    @Override
    public String getUrl(String path) {
        String p = path.replace("\\", "/");
        if (!p.startsWith("/")) { p = "/" + p; }
        return domain + "/" + bucketName + p;
    }

    @Override
    public boolean exists(String path) {
        try {
            minioClient.statObject(StatObjectArgs.builder().bucket(bucketName).object(path).build());
            return true;
        } catch (ErrorResponseException e) {
            return false;
        } catch (Exception e) {
            log.error("MinIO 检查文件存在失败: {}", path, e);
            return false;
        }
    }
}
