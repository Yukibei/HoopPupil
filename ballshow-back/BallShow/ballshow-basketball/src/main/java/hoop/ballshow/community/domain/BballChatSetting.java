package hoop.ballshow.community.domain;

import java.io.Serializable;
import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

/**
 * 社区私信聊天设置（免打扰/置顶） bball_chat_setting
 *
 * @author yuki
 * @date 2026-03-15
 */
public class BballChatSetting implements Serializable
{
    private static final long serialVersionUID = 1L;

    private Long id;
    private Long userId;
    private Long targetId;
    /** 0正常 1免打扰 */
    private Integer isMuted;
    /** 0普通 1置顶 */
    private Integer isPinned;
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date pinTime;
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date createTime;
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date updateTime;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public Long getTargetId() { return targetId; }
    public void setTargetId(Long targetId) { this.targetId = targetId; }
    public Integer getIsMuted() { return isMuted; }
    public void setIsMuted(Integer isMuted) { this.isMuted = isMuted; }
    public Integer getIsPinned() { return isPinned; }
    public void setIsPinned(Integer isPinned) { this.isPinned = isPinned; }
    public Date getPinTime() { return pinTime; }
    public void setPinTime(Date pinTime) { this.pinTime = pinTime; }
    public Date getCreateTime() { return createTime; }
    public void setCreateTime(Date createTime) { this.createTime = createTime; }
    public Date getUpdateTime() { return updateTime; }
    public void setUpdateTime(Date updateTime) { this.updateTime = updateTime; }

    @Override
    public String toString() {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
                .append("id", getId())
                .append("userId", getUserId())
                .append("targetId", getTargetId())
                .append("isMuted", getIsMuted())
                .append("isPinned", getIsPinned())
                .toString();
    }
}
