package hoop.ballshow.community.domain;

import java.io.Serializable;
import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;

public class BballLike implements Serializable
{
    private static final long serialVersionUID = 1L;

    private Long likeId;
    private Long userId;
    private String targetType;
    private Long targetId;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date createTime;

    public void setLikeId(Long likeId) { this.likeId = likeId; }
    public Long getLikeId() { return likeId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public Long getUserId() { return userId; }
    public void setTargetType(String targetType) { this.targetType = targetType; }
    public String getTargetType() { return targetType; }
    public void setTargetId(Long targetId) { this.targetId = targetId; }
    public Long getTargetId() { return targetId; }
    public void setCreateTime(Date createTime) { this.createTime = createTime; }
    public Date getCreateTime() { return createTime; }
}