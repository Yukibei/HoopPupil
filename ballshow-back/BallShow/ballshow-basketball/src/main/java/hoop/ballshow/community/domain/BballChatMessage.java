package hoop.ballshow.community.domain;

import java.io.Serializable;
import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

/**
 * 社区私信消息对象 bball_chat_message
 *
 * @author yuki
 * @date 2026-03-13
 */
public class BballChatMessage implements Serializable
{
    private static final long serialVersionUID = 1L;

    private Long id;
    private Long senderId;
    private String senderName;
    private String senderAvatar;
    private Long receiverId;
    private String content;
    /** 1文本 2图片 3文件 */
    private Integer msgType;
    /** 0未读 1已读 */
    private Integer isRead;
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date sendTime;

    /** 非数据库字段：联系人ID（对方userId） */
    private Long contactId;
    /** 非数据库字段：联系人昵称 */
    private String contactNickName;
    /** 非数据库字段：联系人头像 */
    private String contactAvatar;
    /** 非数据库字段：与该联系人的未读数 */
    private Integer unreadCount;
    /** 非数据库字段：免打扰 0/1 */
    private Integer isMuted;
    /** 非数据库字段：置顶 0/1 */
    private Integer isPinned;
    /** 非数据库字段：在线状态 0/1 */
    private Integer isOnline;

    public void setId(Long id) { this.id = id; }
    public Long getId() { return id; }
    public void setSenderId(Long senderId) { this.senderId = senderId; }
    public Long getSenderId() { return senderId; }
    public void setSenderName(String senderName) { this.senderName = senderName; }
    public String getSenderName() { return senderName; }
    public void setSenderAvatar(String senderAvatar) { this.senderAvatar = senderAvatar; }
    public String getSenderAvatar() { return senderAvatar; }
    public void setReceiverId(Long receiverId) { this.receiverId = receiverId; }
    public Long getReceiverId() { return receiverId; }
    public void setContent(String content) { this.content = content; }
    public String getContent() { return content; }
    public void setMsgType(Integer msgType) { this.msgType = msgType; }
    public Integer getMsgType() { return msgType; }
    public void setIsRead(Integer isRead) { this.isRead = isRead; }
    public Integer getIsRead() { return isRead; }
    public void setSendTime(Date sendTime) { this.sendTime = sendTime; }
    public Date getSendTime() { return sendTime; }
    public void setContactId(Long contactId) { this.contactId = contactId; }
    public Long getContactId() { return contactId; }
    public void setContactNickName(String contactNickName) { this.contactNickName = contactNickName; }
    public String getContactNickName() { return contactNickName; }
    public void setContactAvatar(String contactAvatar) { this.contactAvatar = contactAvatar; }
    public String getContactAvatar() { return contactAvatar; }
    public void setUnreadCount(Integer unreadCount) { this.unreadCount = unreadCount; }
    public Integer getUnreadCount() { return unreadCount; }
    public void setIsMuted(Integer isMuted) { this.isMuted = isMuted; }
    public Integer getIsMuted() { return isMuted; }
    public void setIsPinned(Integer isPinned) { this.isPinned = isPinned; }
    public Integer getIsPinned() { return isPinned; }
    public void setIsOnline(Integer isOnline) { this.isOnline = isOnline; }
    public Integer getIsOnline() { return isOnline; }

    @Override
    public String toString() {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
                .append("id", getId())
                .append("senderId", getSenderId())
                .append("receiverId", getReceiverId())
                .append("msgType", getMsgType())
                .append("isRead", getIsRead())
                .append("sendTime", getSendTime())
                .toString();
    }
}
