package hoop.ballshow.community.domain;

import java.io.Serializable;
import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

/**
 * 社区收藏对象 bball_favorite
 *
 * @author yuki
 * @date 2026-03-14
 */
public class BballFavorite implements Serializable
{
    private static final long serialVersionUID = 1L;

    private Long id;
    private Long userId;
    private String targetType;
    private Long targetId;
    private String targetContent;
    private Long targetUserId;
    private String targetUserName;
    private String targetUserAvatar;
    private String extraData;
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date createTime;

    public void setId(Long id) { this.id = id; }
    public Long getId() { return id; }
    public void setUserId(Long userId) { this.userId = userId; }
    public Long getUserId() { return userId; }
    public void setTargetType(String targetType) { this.targetType = targetType; }
    public String getTargetType() { return targetType; }
    public void setTargetId(Long targetId) { this.targetId = targetId; }
    public Long getTargetId() { return targetId; }
    public void setTargetContent(String targetContent) { this.targetContent = targetContent; }
    public String getTargetContent() { return targetContent; }
    public void setTargetUserId(Long targetUserId) { this.targetUserId = targetUserId; }
    public Long getTargetUserId() { return targetUserId; }
    public void setTargetUserName(String targetUserName) { this.targetUserName = targetUserName; }
    public String getTargetUserName() { return targetUserName; }
    public void setTargetUserAvatar(String targetUserAvatar) { this.targetUserAvatar = targetUserAvatar; }
    public String getTargetUserAvatar() { return targetUserAvatar; }
    public void setExtraData(String extraData) { this.extraData = extraData; }
    public String getExtraData() { return extraData; }
    public void setCreateTime(Date createTime) { this.createTime = createTime; }
    public Date getCreateTime() { return createTime; }

    @Override
    public String toString() {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
                .append("id", getId())
                .append("userId", getUserId())
                .append("targetType", getTargetType())
                .append("targetId", getTargetId())
                .append("targetContent", getTargetContent())
                .append("targetUserId", getTargetUserId())
                .append("targetUserName", getTargetUserName())
                .append("createTime", getCreateTime())
                .toString();
    }
}
