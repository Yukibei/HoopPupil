package hoop.ballshow.common.storage;

import com.aliyun.oss.OSS;
import com.aliyun.oss.OSSClientBuilder;
import com.aliyun.oss.model.ObjectMetadata;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.InputStream;
import java.util.Date;

/**
 * 阿里云 OSS 文件存储实现
 *
 * @author ballshow
 */
public class OssStorageService implements StorageService {

    private static final Logger log = LoggerFactory.getLogger(OssStorageService.class);
    public static final String STORAGE_TYPE = "oss";

    private OSS ossClient;
    private String bucketName;
    private String endpoint;
    private String domain;

    public void init(String endpoint, String accessKeyId, String accessKeySecret, String bucketName, String domain) {
        this.bucketName = bucketName;
        this.endpoint = endpoint;
        this.domain = domain;
        this.ossClient = new OSSClientBuilder().build(endpoint, accessKeyId, accessKeySecret);
        log.info("阿里云 OSS 存储初始化完成, endpoint={}, bucket={}", endpoint, bucketName);
    }

    @Override
    public String getStorageType() { return STORAGE_TYPE; }

    @Override
    public String upload(InputStream inputStream, String path, String fileName) {
        try {
            String objectName = path + "/" + fileName;
            ObjectMetadata metadata = new ObjectMetadata();
            metadata.setContentLength(inputStream.available());
            ossClient.putObject(bucketName, objectName, inputStream, metadata);
            return getUrl(objectName);
        } catch (Exception e) {
            log.error("OSS 文件上传失败: {}/{}", path, fileName, e);
            throw new RuntimeException("文件上传失败", e);
        }
    }

    @Override
    public String presignUpload(String path, int expireSeconds) {
        try {
            Date expiration = new Date(System.currentTimeMillis() + expireSeconds * 1000L);
            return ossClient.generatePresignedUrl(bucketName, path, expiration).toString();
        } catch (Exception e) {
            log.error("OSS 生成预签名URL失败: {}", path, e);
            return "";
        }
    }

    @Override
    public void delete(String path) {
        try {
            ossClient.deleteObject(bucketName, path);
        } catch (Exception e) {
            log.error("OSS 文件删除失败: {}", path, e);
        }
    }

    @Override
    public String getUrl(String path) {
        if (domain != null && !domain.isEmpty()) {
            return domain + "/" + path;
        }
        return "https://" + bucketName + "." + endpoint + "/" + path;
    }

    @Override
    public boolean exists(String path) {
        try {
            return ossClient.doesObjectExist(bucketName, path);
        } catch (Exception e) {
            log.error("OSS 检查文件存在失败: {}", path, e);
            return false;
        }
    }

    public void destroy() {
        if (ossClient != null) { ossClient.shutdown(); }
    }
}
