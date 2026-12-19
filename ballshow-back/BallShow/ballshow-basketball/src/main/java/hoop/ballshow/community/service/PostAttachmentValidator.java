package hoop.ballshow.community.service;

import hoop.ballshow.common.utils.file.MimeTypeUtils;
import hoop.ballshow.community.domain.vo.AttachmentValidationResult;
import hoop.ballshow.community.service.support.Mp4DurationParser;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

/**
 * 帖子附件验证服务。
 */
public class PostAttachmentValidator
{
    private static final long IMAGE_MAX_SIZE = 10 * 1024 * 1024L;
    private static final long VIDEO_MAX_SIZE = 100 * 1024 * 1024L;
    private static final int VIDEO_MAX_DURATION = 300;

    private PostAttachmentValidator()
    {
    }

    public static AttachmentValidationResult validate(MultipartFile file)
    {
        if (file == null || file.isEmpty())
        {
            return new AttachmentValidationResult(false, "文件不能为空");
        }

        String extension = getExtension(file.getOriginalFilename());
        long fileSize = file.getSize();

        if (isImageExtension(extension))
        {
            return validateImage(fileSize);
        }

        if (isVideoExtension(extension))
        {
            return validateVideo(file, fileSize);
        }

        return new AttachmentValidationResult(false, "不支持的文件格式，仅支持图片(JPG/PNG/WebP)和视频(MP4/MOV)");
    }

    private static AttachmentValidationResult validateImage(long fileSize)
    {
        if (fileSize > IMAGE_MAX_SIZE)
        {
            return new AttachmentValidationResult(false, "图片大小不能超过10MB", "image", fileSize);
        }
        return new AttachmentValidationResult(true, null, "image", fileSize);
    }

    private static AttachmentValidationResult validateVideo(MultipartFile file, long fileSize)
    {
        if (fileSize > VIDEO_MAX_SIZE)
        {
            return new AttachmentValidationResult(false, "视频大小不能超过100MB", "video", fileSize);
        }

        Integer videoDuration = parseVideoDuration(file);
        if (videoDuration == null)
        {
            return new AttachmentValidationResult(false, "无法解析视频时长，请上传标准 MP4/MOV 文件", "video", fileSize);
        }

        if (videoDuration > VIDEO_MAX_DURATION)
        {
            AttachmentValidationResult result =
                new AttachmentValidationResult(false, "视频时长不能超过5分钟", "video", fileSize);
            result.setVideoDuration(videoDuration);
            return result;
        }

        AttachmentValidationResult result = new AttachmentValidationResult(true, null, "video", fileSize);
        result.setVideoDuration(videoDuration);
        return result;
    }

    private static Integer parseVideoDuration(MultipartFile file)
    {
        try
        {
            return Mp4DurationParser.parseDurationSeconds(file.getBytes());
        }
        catch (IOException e)
        {
            return null;
        }
    }

    private static String getExtension(String fileName)
    {
        if (fileName == null || !fileName.contains("."))
        {
            return "";
        }
        return fileName.substring(fileName.lastIndexOf('.') + 1).toLowerCase();
    }

    private static boolean isImageExtension(String extension)
    {
        for (String ext : MimeTypeUtils.IMAGE_EXTENSION_POST)
        {
            if (ext.equalsIgnoreCase(extension))
            {
                return true;
            }
        }
        return false;
    }

    private static boolean isVideoExtension(String extension)
    {
        for (String ext : MimeTypeUtils.VIDEO_EXTENSION_POST)
        {
            if (ext.equalsIgnoreCase(extension))
            {
                return true;
            }
        }
        return false;
    }
}
