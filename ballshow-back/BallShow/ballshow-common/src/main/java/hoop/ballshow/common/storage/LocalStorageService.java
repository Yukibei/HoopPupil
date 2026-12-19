package hoop.ballshow.common.storage;

import hoop.ballshow.common.config.RuoYiConfig;
import org.apache.commons.io.FileUtils;
import org.apache.commons.io.IOUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.*;
import java.nio.file.Files;
import java.nio.file.Paths;

/**
 * 本地文件存储实现
 *
 * @author ballshow
 */
public class LocalStorageService implements StorageService {

    private static final Logger log = LoggerFactory.getLogger(LocalStorageService.class);
    public static final String STORAGE_TYPE = "local";

    private String baseDir;

    public LocalStorageService() {
        this(RuoYiConfig.getProfile());
    }

    public LocalStorageService(String baseDir) {
        this.baseDir = baseDir;
    }

    @Override
    public String getStorageType() { return STORAGE_TYPE; }

    @Override
    public String upload(InputStream inputStream, String path, String fileName) {
        try {
            File targetFile = new File(baseDir + File.separator + path, fileName);
            File parentDir = targetFile.getParentFile();
            if (!parentDir.exists()) { parentDir.mkdirs(); }
            FileUtils.copyInputStreamToFile(inputStream, targetFile);
            return getUrl(path + "/" + fileName);
        } catch (IOException e) {
            log.error("本地文件上传失败: {}/{}", path, fileName, e);
            throw new RuntimeException("文件上传失败", e);
        } finally {
            IOUtils.closeQuietly(inputStream);
        }
    }

    @Override
    public String presignUpload(String path, int expireSeconds) { return ""; }

    @Override
    public void delete(String path) {
        try {
            Files.deleteIfExists(Paths.get(baseDir, path));
        } catch (IOException e) {
            log.error("本地文件删除失败: {}", path, e);
        }
    }

    @Override
    public String getUrl(String path) { return "/profile/" + path; }

    @Override
    public boolean exists(String path) { return Files.exists(Paths.get(baseDir, path)); }

    public void setBaseDir(String baseDir) { this.baseDir = baseDir; }
}
