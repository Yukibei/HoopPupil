package hoop.ballshow.community.domain;

import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

import java.util.List;

/**
 * 社区帖子对象 bball_post
 *
 * @author yuki
 * @date 2026-03-04
 */
public class BballPost extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    private Long postId;

    @Excel(name = "用户ID")
    private Long userId;

    /** 帖子内容 */
    private String content;

    /** 图片/视频URL列表(JSON数组) */
    private String mediaUrls;

    /** 类型(text/image/video/reid_share) */
    @Excel(name = "类型")
    private String postType;

    /** 分类(deep:深度专栏/realtime:实时动态) */
    @Excel(name = "分类")
    private String postCategory;

    private Long relatedPlayerId;
    private Long relatedMatchId;
    private Long relatedVideoId;
    /** 关联NBA赛程gameId */
    private String relatedGameId;

    @Excel(name = "浏览数")
    private Integer viewCount;
    @Excel(name = "点赞数")
    private Integer likeCount;
    @Excel(name = "评论数")
    private Integer commentCount;

    private String delFlag;

    /** 非数据库字段：发布者昵称 */
    private String nickName;
    /** 非数据库字段：发布者头像 */
    private String avatar;
    /** 非数据库字段：当前用户是否已点赞 */
    private Boolean liked;
    /** 附件完整信息 */
    private List<BballFileRecord> attachments;
    /** 列表缩略图地址 */
    private String thumbnailUrl;

    /** 审核状态 0=已发布 1=待审核 */
    @Excel(name = "审核状态")
    private Integer auditStatus;

    public void setPostId(Long postId) { this.postId = postId; }
    public Long getPostId() { return postId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public Long getUserId() { return userId; }
    public void setContent(String content) { this.content = content; }
    public String getContent() { return content; }
    public void setMediaUrls(String mediaUrls) { this.mediaUrls = mediaUrls; }
    public String getMediaUrls() { return mediaUrls; }
    public void setPostType(String postType) { this.postType = postType; }
    public String getPostType() { return postType; }
    public void setPostCategory(String postCategory) { this.postCategory = postCategory; }
    public String getPostCategory() { return postCategory; }
    public void setRelatedPlayerId(Long relatedPlayerId) { this.relatedPlayerId = relatedPlayerId; }
    public Long getRelatedPlayerId() { return relatedPlayerId; }
    public void setRelatedMatchId(Long relatedMatchId) { this.relatedMatchId = relatedMatchId; }
    public Long getRelatedMatchId() { return relatedMatchId; }
    public void setRelatedVideoId(Long relatedVideoId) { this.relatedVideoId = relatedVideoId; }
    public Long getRelatedVideoId() { return relatedVideoId; }
    public void setRelatedGameId(String relatedGameId) { this.relatedGameId = relatedGameId; }
    public String getRelatedGameId() { return relatedGameId; }
    public void setViewCount(Integer viewCount) { this.viewCount = viewCount; }
    public Integer getViewCount() { return viewCount; }
    public void setLikeCount(Integer likeCount) { this.likeCount = likeCount; }
    public Integer getLikeCount() { return likeCount; }
    public void setCommentCount(Integer commentCount) { this.commentCount = commentCount; }
    public Integer getCommentCount() { return commentCount; }
    public void setDelFlag(String delFlag) { this.delFlag = delFlag; }
    public String getDelFlag() { return delFlag; }
    public void setNickName(String nickName) { this.nickName = nickName; }
    public String getNickName() { return nickName; }
    public void setAvatar(String avatar) { this.avatar = avatar; }
    public String getAvatar() { return avatar; }
    public void setLiked(Boolean liked) { this.liked = liked; }
    public Boolean getLiked() { return liked; }
    public void setAttachments(List<BballFileRecord> attachments) { this.attachments = attachments; }
    public List<BballFileRecord> getAttachments() { return attachments; }
    public void setThumbnailUrl(String thumbnailUrl) { this.thumbnailUrl = thumbnailUrl; }
    public String getThumbnailUrl() { return thumbnailUrl; }
    public void setAuditStatus(Integer auditStatus) { this.auditStatus = auditStatus; }
    public Integer getAuditStatus() { return auditStatus; }

    @Override
    public String toString()
    {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
            .append("postId", getPostId())
            .append("userId", getUserId())
            .append("postType", getPostType())
            .append("postCategory", getPostCategory())
            .append("auditStatus", getAuditStatus())
            .append("likeCount", getLikeCount())
            .append("commentCount", getCommentCount())
            .append("createTime", getCreateTime())
            .toString();
    }
}
