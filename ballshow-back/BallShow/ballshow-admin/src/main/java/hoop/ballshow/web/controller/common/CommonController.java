package hoop.ballshow.web.controller.common;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.net.HttpURLConnection;
import java.net.URI;
import java.net.URL;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.util.StreamUtils;
import hoop.ballshow.common.config.RuoYiConfig;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.storage.StorageConfig;
import hoop.ballshow.common.storage.StorageService;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.StringUtils;
import hoop.ballshow.common.utils.file.FileUploadUtils;
import hoop.ballshow.common.utils.file.FileUtils;
import hoop.ballshow.framework.config.ServerConfig;
import hoop.ballshow.common.utils.uuid.Seq;

/**
 * 通用请求处理
 * 
 * @author ruoyi
 */
@RestController
@RequestMapping("/common")
public class CommonController
{
    private static final Logger log = LoggerFactory.getLogger(CommonController.class);

    @Autowired
    private ServerConfig serverConfig;

    @Autowired(required = false)
    private StorageService storageService;

    @Autowired(required = false)
    private StorageConfig storageConfig;

    private static final String FILE_DELIMITER = ",";

    /**
     * 通用下载请求
     * 
     * @param fileName 文件名称
     * @param delete 是否删除
     */
    @GetMapping("/download")
    public void fileDownload(String fileName, Boolean delete, HttpServletResponse response, HttpServletRequest request)
    {
        try
        {
            if (!FileUtils.checkAllowDownload(fileName))
            {
                throw new Exception(StringUtils.format("文件名称({})非法，不允许下载。 ", fileName));
            }
            String realFileName = System.currentTimeMillis() + fileName.substring(fileName.indexOf("_") + 1);
            String filePath = RuoYiConfig.getDownloadPath() + fileName;

            response.setContentType(MediaType.APPLICATION_OCTET_STREAM_VALUE);
            FileUtils.setAttachmentResponseHeader(response, realFileName);
            FileUtils.writeBytes(filePath, response.getOutputStream());
            if (delete)
            {
                FileUtils.deleteFile(filePath);
            }
        }
        catch (Exception e)
        {
            log.error("下载文件失败", e);
        }
    }

    /**
     * 通用上传请求（单个）
     */
    @PostMapping("/upload")
    public AjaxResult uploadFile(MultipartFile file) throws Exception
    {
        try
        {
            // 生成唯一文件名
            String extension = FileUtils.getFileExtendName(file.getBytes());
            String fileName = Seq.getId(Seq.uploadSeqType) + "." + extension;
            String datePath = DateUtils.datePath();

            // 如果配置了 StorageService，使用它上传
            if (storageService != null)
            {
                String path = "upload/" + datePath;
                String url = storageService.upload(file.getInputStream(), path, fileName);
                AjaxResult ajax = AjaxResult.success();
                ajax.put("url", url);
                ajax.put("fileName", fileName);
                ajax.put("newFileName", fileName);
                ajax.put("originalFilename", file.getOriginalFilename());
                return ajax;
            }

            // 否则使用本地存储（兼容旧逻辑）
            String filePath = RuoYiConfig.getUploadPath();
            String uploadedFileName = FileUploadUtils.upload(filePath, file);
            String url = serverConfig.getUrl() + uploadedFileName;
            AjaxResult ajax = AjaxResult.success();
            ajax.put("url", url);
            ajax.put("fileName", uploadedFileName);
            ajax.put("newFileName", FileUtils.getName(uploadedFileName));
            ajax.put("originalFilename", file.getOriginalFilename());
            return ajax;
        }
        catch (Exception e)
        {
            return AjaxResult.error(e.getMessage());
        }
    }

    /**
     * 通用上传请求（多个）
     */
    @PostMapping("/uploads")
    public AjaxResult uploadFiles(List<MultipartFile> files) throws Exception
    {
        try
        {
            // 上传文件路径
            String filePath = RuoYiConfig.getUploadPath();
            List<String> urls = new ArrayList<String>();
            List<String> fileNames = new ArrayList<String>();
            List<String> newFileNames = new ArrayList<String>();
            List<String> originalFilenames = new ArrayList<String>();
            for (MultipartFile file : files)
            {
                // 上传并返回新文件名称
                String fileName = FileUploadUtils.upload(filePath, file);
                String url = serverConfig.getUrl() + fileName;
                urls.add(url);
                fileNames.add(fileName);
                newFileNames.add(FileUtils.getName(fileName));
                originalFilenames.add(file.getOriginalFilename());
            }
            AjaxResult ajax = AjaxResult.success();
            ajax.put("urls", StringUtils.join(urls, FILE_DELIMITER));
            ajax.put("fileNames", StringUtils.join(fileNames, FILE_DELIMITER));
            ajax.put("newFileNames", StringUtils.join(newFileNames, FILE_DELIMITER));
            ajax.put("originalFilenames", StringUtils.join(originalFilenames, FILE_DELIMITER));
            return ajax;
        }
        catch (Exception e)
        {
            return AjaxResult.error(e.getMessage());
        }
    }

    /**
     * 本地资源通用下载
     */
    @GetMapping("/download/resource")
    public void resourceDownload(String resource, HttpServletRequest request, HttpServletResponse response)
            throws Exception
    {
        try
        {
            if (!FileUtils.checkAllowDownload(resource))
            {
                throw new Exception(StringUtils.format("资源文件({})非法，不允许下载。 ", resource));
            }
            // 本地资源路径
            String localPath = RuoYiConfig.getProfile();
            // 数据库资源地址
            String downloadPath = localPath + FileUtils.stripPrefix(resource);
            // 下载名称
            String downloadName = StringUtils.substringAfterLast(downloadPath, "/");
            response.setContentType(MediaType.APPLICATION_OCTET_STREAM_VALUE);
            FileUtils.setAttachmentResponseHeader(response, downloadName);
            FileUtils.writeBytes(downloadPath, response.getOutputStream());
        }
        catch (Exception e)
        {
            log.error("下载文件失败", e);
        }
    }

    /**
     * 远程图片同源代理
     */
    @GetMapping("/proxy/remote-image")
    public void proxyRemoteImage(String url, HttpServletResponse response) throws Exception
    {
        if (StringUtils.isEmpty(url) || !isAllowedRemoteImage(url))
        {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            return;
        }

        HttpURLConnection connection = null;
        try
        {
            connection = (HttpURLConnection) new URL(url).openConnection();
            connection.setConnectTimeout(5000);
            connection.setReadTimeout(10000);
            connection.setRequestMethod("GET");
            connection.setInstanceFollowRedirects(true);
            connection.setRequestProperty("User-Agent", "BallShow/1.0");

            int status = connection.getResponseCode();
            if (status < 200 || status >= 300)
            {
                response.setStatus(status);
                return;
            }

            String contentType = connection.getContentType();
            response.setContentType(StringUtils.isNotEmpty(contentType) ? contentType : MediaType.IMAGE_JPEG_VALUE);
            response.setHeader("Cache-Control", "public,max-age=86400");
            response.setHeader("Access-Control-Allow-Origin", "*");
            if (connection.getContentLengthLong() > 0)
            {
                response.setContentLengthLong(connection.getContentLengthLong());
            }
            StreamUtils.copy(connection.getInputStream(), response.getOutputStream());
        }
        catch (Exception e)
        {
            log.error("代理远程图片失败: {}", url, e);
            response.setStatus(HttpServletResponse.SC_BAD_GATEWAY);
        }
        finally
        {
            if (connection != null)
            {
                connection.disconnect();
            }
        }
    }

    private boolean isAllowedRemoteImage(String remoteUrl)
    {
        try
        {
            URI uri = URI.create(remoteUrl);
            String scheme = uri.getScheme();
            String host = uri.getHost();
            if (StringUtils.isEmpty(scheme) || StringUtils.isEmpty(host))
            {
                return false;
            }
            if (!"http".equalsIgnoreCase(scheme) && !"https".equalsIgnoreCase(scheme))
            {
                return false;
            }

            Set<String> allowedHosts = new HashSet<>();
            allowedHosts.add("ballshow.oss-cn-beijing.aliyuncs.com");
            if (storageConfig != null && storageConfig.getOss() != null)
            {
                String bucket = storageConfig.getOss().getBucket();
                String endpoint = storageConfig.getOss().getEndpoint();
                String domain = storageConfig.getOss().getDomain();
                if (StringUtils.isNotEmpty(bucket) && StringUtils.isNotEmpty(endpoint))
                {
                    allowedHosts.add((bucket + "." + endpoint).toLowerCase());
                }
                if (StringUtils.isNotEmpty(domain))
                {
                    allowedHosts.add(URI.create(domain).getHost().toLowerCase());
                }
            }
            return allowedHosts.contains(host.toLowerCase());
        }
        catch (Exception e)
        {
            log.warn("非法远程图片地址: {}", remoteUrl, e);
            return false;
        }
    }
}
