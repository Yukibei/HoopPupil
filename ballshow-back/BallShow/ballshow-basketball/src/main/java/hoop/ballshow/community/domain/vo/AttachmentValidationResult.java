package hoop.ballshow.community.domain.vo;

/**
 * 附件验证结果 VO
 */
public class AttachmentValidationResult {
    private boolean valid;
    private String errorMessage;
    private String fileType; // image 或 video
    private Long fileSize;
    private Integer videoDuration; // 视频时长（秒）

    public AttachmentValidationResult(boolean valid, String errorMessage) {
        this.valid = valid;
        this.errorMessage = errorMessage;
    }

    public AttachmentValidationResult(boolean valid, String errorMessage, String fileType, Long fileSize) {
        this.valid = valid;
        this.errorMessage = errorMessage;
        this.fileType = fileType;
        this.fileSize = fileSize;
    }

    public boolean isValid() {
        return valid;
    }

    public void setValid(boolean valid) {
        this.valid = valid;
    }

    public String getErrorMessage() {
        return errorMessage;
    }

    public void setErrorMessage(String errorMessage) {
        this.errorMessage = errorMessage;
    }

    public String getFileType() {
        return fileType;
    }

    public void setFileType(String fileType) {
        this.fileType = fileType;
    }

    public Long getFileSize() {
        return fileSize;
    }

    public void setFileSize(Long fileSize) {
        this.fileSize = fileSize;
    }

    public Integer getVideoDuration() {
        return videoDuration;
    }

    public void setVideoDuration(Integer videoDuration) {
        this.videoDuration = videoDuration;
    }
}
