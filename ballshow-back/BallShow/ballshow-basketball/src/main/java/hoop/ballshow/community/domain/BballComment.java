package hoop.ballshow.community.domain;

import hoop.ballshow.common.core.domain.BaseEntity;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

import java.util.List;

public class BballComment extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    private Long commentId;
    private Long postId;
    private Long userId;
    private Long parentId;
    private String content;
    private Integer likeCount;
    private String delFlag;

    /** 请求期附件 URL JSON，入库后绑定到 file_record */
    private String mediaUrls;

    /** 非数据库字段 */
    private String nickName;
    private String avatar;
    private Boolean liked;
    private List<BballFileRecord> attachments;

    public void setCommentId(Long commentId) { this.commentId = commentId; }
    public Long getCommentId() { return commentId; }
    public void setPostId(Long postId) { this.postId = postId; }
    public Long getPostId() { return postId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public Long getUserId() { return userId; }
    public void setParentId(Long parentId) { this.parentId = parentId; }
    public Long getParentId() { return parentId; }
    public void setContent(String content) { this.content = content; }
    public String getContent() { return content; }
    public void setLikeCount(Integer likeCount) { this.likeCount = likeCount; }
    public Integer getLikeCount() { return likeCount; }
    public void setDelFlag(String delFlag) { this.delFlag = delFlag; }
    public String getDelFlag() { return delFlag; }
    public void setMediaUrls(String mediaUrls) { this.mediaUrls = mediaUrls; }
    public String getMediaUrls() { return mediaUrls; }
    public void setNickName(String nickName) { this.nickName = nickName; }
    public String getNickName() { return nickName; }
    public void setAvatar(String avatar) { this.avatar = avatar; }
    public String getAvatar() { return avatar; }
    public void setLiked(Boolean liked) { this.liked = liked; }
    public Boolean getLiked() { return liked; }
    public void setAttachments(List<BballFileRecord> attachments) { this.attachments = attachments; }
    public List<BballFileRecord> getAttachments() { return attachments; }

    @Override
    public String toString() {
        return new ToStringBuilder(this,ToStringStyle.MULTI_LINE_STYLE)
                .append("commentId", getCommentId()).append("postId", getPostId())
                .append("userId", getUserId()).append("content", getContent())
                .append("createTime", getCreateTime()).toString();
    }
}
