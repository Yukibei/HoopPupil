package hoop.ballshow.common.storage;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * 文件存储配置类
 *
 * @author ballshow
 */
@Configuration
@ConfigurationProperties(prefix = "storage")
public class StorageConfig {

    private static final Logger log = LoggerFactory.getLogger(StorageConfig.class);

    private String type = "local";
    private String localPath = "D:/ballshow/uploadPath";
    private MinioConfig minio = new MinioConfig();
    private OssConfig oss = new OssConfig();
    private String cdnPrefix = "";

    public static class MinioConfig {
        private String endpoint = "http://localhost:9000";
        private String accessKey = "minioadmin";
        private String secretKey = "minioadmin";
        private String bucket = "ballshow-media";
        private String domain = "http://localhost:9000";

        public String getEndpoint() { return endpoint; }
        public void setEndpoint(String endpoint) { this.endpoint = endpoint; }
        public String getAccessKey() { return accessKey; }
        public void setAccessKey(String accessKey) { this.accessKey = accessKey; }
        public String getSecretKey() { return secretKey; }
        public void setSecretKey(String secretKey) { this.secretKey = secretKey; }
        public String getBucket() { return bucket; }
        public void setBucket(String bucket) { this.bucket = bucket; }
        public String getDomain() { return domain; }
        public void setDomain(String domain) { this.domain = domain; }
    }

    public static class OssConfig {
        private String endpoint = "oss-cn-hangzhou.aliyuncs.com";
        private String accessKeyId = "";
        private String accessKeySecret = "";
        private String bucket = "ballshow-media";
        private String domain = "";

        public String getEndpoint() { return endpoint; }
        public void setEndpoint(String endpoint) { this.endpoint = endpoint; }
        public String getAccessKeyId() { return accessKeyId; }
        public void setAccessKeyId(String accessKeyId) { this.accessKeyId = accessKeyId; }
        public String getAccessKeySecret() { return accessKeySecret; }
        public void setAccessKeySecret(String accessKeySecret) { this.accessKeySecret = accessKeySecret; }
        public String getBucket() { return bucket; }
        public void setBucket(String bucket) { this.bucket = bucket; }
        public String getDomain() { return domain; }
        public void setDomain(String domain) { this.domain = domain; }
    }

    @Bean
    public StorageService storageService() {
        StorageService service;
        if ("minio".equalsIgnoreCase(type)) {
            MinioStorageService mSvc = new MinioStorageService();
            mSvc.init(minio.getEndpoint(), minio.getAccessKey(), minio.getSecretKey(), minio.getBucket(), minio.getDomain());
            service = mSvc;
            log.info("文件存储服务初始化: MinIO, endpoint={}", minio.getEndpoint());
        } else if ("oss".equalsIgnoreCase(type)) {
            if (oss.getAccessKeyId() == null || oss.getAccessKeyId().isEmpty()) {
                log.warn("阿里云 OSS 配置不完整，降级使用本地存储");
                service = new LocalStorageService(localPath);
            } else {
                OssStorageService oSvc = new OssStorageService();
                oSvc.init(oss.getEndpoint(), oss.getAccessKeyId(), oss.getAccessKeySecret(), oss.getBucket(), oss.getDomain());
                service = oSvc;
                log.info("文件存储服务初始化: 阿里云 OSS, endpoint={}", oss.getEndpoint());
            }
        } else {
            service = new LocalStorageService(localPath);
            log.info("文件存储服务初始化: Local, path={}", localPath);
        }
        return service;
    }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getLocalPath() { return localPath; }
    public void setLocalPath(String localPath) { this.localPath = localPath; }
    public MinioConfig getMinio() { return minio; }
    public void setMinio(MinioConfig minio) { this.minio = minio; }
    public OssConfig getOss() { return oss; }
    public void setOss(OssConfig oss) { this.oss = oss; }
    public String getCdnPrefix() { return cdnPrefix; }
    public void setCdnPrefix(String cdnPrefix) { this.cdnPrefix = cdnPrefix; }
}
