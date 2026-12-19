package hoop.ballshow.community.domain;

import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;
import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;

/**
 * 专栏文章对象 bball_article
 *
 * @author yuki
 * @date 2026-03-13
 */
public class BballArticle extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    private Long articleId;

    @Excel(name = "标题")
    private String title;

    private String coverImg;

    private String summary;

    private String content;

    @Excel(name = "作者ID")
    private Long authorId;

    @Excel(name = "分类")
    private String category;

    @Excel(name = "阅读数")
    private Integer viewCount;

    @Excel(name = "点赞数")
    private Integer likeCount;

    private String status;

    private String delFlag;

    /** 非数据库字段：作者昵称 */
    private String authorName;
    /** 非数据库字段：作者头像 */
    private String authorAvatar;

    public void setArticleId(Long articleId) { this.articleId = articleId; }
    public Long getArticleId() { return articleId; }
    public void setTitle(String title) { this.title = title; }
    public String getTitle() { return title; }
    public void setCoverImg(String coverImg) { this.coverImg = coverImg; }
    public String getCoverImg() { return coverImg; }
    public void setSummary(String summary) { this.summary = summary; }
    public String getSummary() { return summary; }
    public void setContent(String content) { this.content = content; }
    public String getContent() { return content; }
    public void setAuthorId(Long authorId) { this.authorId = authorId; }
    public Long getAuthorId() { return authorId; }
    public void setCategory(String category) { this.category = category; }
    public String getCategory() { return category; }
    public void setViewCount(Integer viewCount) { this.viewCount = viewCount; }
    public Integer getViewCount() { return viewCount; }
    public void setLikeCount(Integer likeCount) { this.likeCount = likeCount; }
    public Integer getLikeCount() { return likeCount; }
    public void setStatus(String status) { this.status = status; }
    public String getStatus() { return status; }
    public void setDelFlag(String delFlag) { this.delFlag = delFlag; }
    public String getDelFlag() { return delFlag; }
    public void setAuthorName(String authorName) { this.authorName = authorName; }
    public String getAuthorName() { return authorName; }
    public void setAuthorAvatar(String authorAvatar) { this.authorAvatar = authorAvatar; }
    public String getAuthorAvatar() { return authorAvatar; }

    @Override
    public String toString() {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
                .append("articleId", getArticleId())
                .append("title", getTitle())
                .append("authorId", getAuthorId())
                .append("category", getCategory())
                .append("viewCount", getViewCount())
                .append("createTime", getCreateTime())
                .toString();
    }
}
