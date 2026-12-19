package hoop.ballshow.community.service;

import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.storage.StorageService;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.common.utils.StringUtils;
import hoop.ballshow.common.utils.file.MimeTypeUtils;
import hoop.ballshow.common.utils.uuid.Seq;
import hoop.ballshow.community.domain.BballFileRecord;
import hoop.ballshow.community.domain.vo.AttachmentValidationResult;
import org.apache.commons.io.FilenameUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@Service
public class PostAttachmentUploadService
{
    private static final String POST_ATTACHMENT_BASE_PATH = "community/post";

    @Autowired
    private StorageService storageService;

    @Autowired
    private IBballFileRecordService bballFileRecordService;

    public BballFileRecord uploadAttachment(MultipartFile file)
    {
        AttachmentValidationResult validationResult = PostAttachmentValidator.validate(file);
        if (!validationResult.isValid())
        {
            throw new ServiceException(validationResult.getErrorMessage());
        }

        String extension = resolveExtension(file);
        String relativePath = buildRelativePath(validationResult.getFileType());
        String storedFileName = Seq.getId(Seq.uploadSeqType) + "." + extension;
        try
        {
            String url = storageService.upload(file.getInputStream(), relativePath, storedFileName);
            BballFileRecord fileRecord = buildFileRecord(file, validationResult, relativePath, storedFileName, url);
            bballFileRecordService.insertBballFileRecord(fileRecord);
            return fileRecord;
        }
        catch (IOException ex)
        {
            throw new ServiceException("附件上传失败: " + ex.getMessage());
        }
    }

    private String resolveExtension(MultipartFile file)
    {
        String extension = FilenameUtils.getExtension(file.getOriginalFilename());
        if (StringUtils.isEmpty(extension) && StringUtils.isNotEmpty(file.getContentType()))
        {
            extension = MimeTypeUtils.getExtension(file.getContentType());
        }
        if (StringUtils.isEmpty(extension))
        {
            throw new ServiceException("无法识别附件扩展名");
        }
        return extension.toLowerCase();
    }

    private String buildRelativePath(String fileType)
    {
        return POST_ATTACHMENT_BASE_PATH + "/" + fileType + "/" + DateUtils.datePath();
    }

    private BballFileRecord buildFileRecord(
        MultipartFile file,
        AttachmentValidationResult validationResult,
        String relativePath,
        String storedFileName,
        String url
    )
    {
        BballFileRecord fileRecord = new BballFileRecord();
        fileRecord.setFileKey(relativePath + "/" + storedFileName);
        fileRecord.setFileName(file.getOriginalFilename());
        fileRecord.setFileSize(validationResult.getFileSize());
        fileRecord.setFileType(validationResult.getFileType());
        fileRecord.setContentType(file.getContentType());
        fileRecord.setStorageType(storageService.getStorageType());
        fileRecord.setUploaderId(SecurityUtils.getUserId());
        fileRecord.setUrl(url);
        fileRecord.setThumbnailUrl(url);
        fileRecord.setDelFlag("0");
        fileRecord.setCreateBy(SecurityUtils.getUsername());
        fileRecord.setCreateTime(DateUtils.getNowDate());
        return fileRecord;
    }
}
