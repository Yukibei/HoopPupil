package hoop.ballshow.common.storage;

import java.io.InputStream;

/**
 * 文件存储策略接口
 *
 * @author ballshow
 */
public interface StorageService {

    /**
     * 获取存储类型
     */
    String getStorageType();

    /**
     * 上传文件，返回访问URL
     *
     * @param inputStream 文件输入流
     * @param path        存储路径（相对路径）
     * @param fileName    文件名
     * @return 文件访问URL
     */
    String upload(InputStream inputStream, String path, String fileName);

    /**
     * 生成前端直传的预签名URL
     *
     * @param path         文件路径
     * @param expireSeconds 过期秒数
     * @return 预签名上传URL
     */
    String presignUpload(String path, int expireSeconds);

    /**
     * 删除文件
     *
     * @param path 文件路径
     */
    void delete(String path);

    /**
     * 获取文件访问URL
     *
     * @param path 文件路径
     * @return 访问URL
     */
    String getUrl(String path);

    /**
     * 检查文件是否存在
     *
     * @param path 文件路径
     * @return 是否存在
     */
    boolean exists(String path);
}
