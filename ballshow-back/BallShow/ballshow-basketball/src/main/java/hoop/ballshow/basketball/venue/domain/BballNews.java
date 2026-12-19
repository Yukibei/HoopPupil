package hoop.ballshow.basketball.venue.domain;

import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;
import com.fasterxml.jackson.annotation.JsonFormat;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

import java.util.Date;

/**
 * 赛事资讯对象 bball_news
 *
 * @author ballshow
 * @date 2026-03-10
 */
public class BballNews extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 资讯ID */
    private Long newsId;

    /** 标题 */
    @Excel(name = "标题")
    private String title;

    /** 正文(HTML) */
    private String content;

    /** 封面图 */
    private String coverImg;

    /** 类型: preview/result/transfer/general */
    @Excel(name = "类型")
    private String newsType;

    /** 关联球队ID */
    @Excel(name = "球队ID")
    private Long teamId;

    /** 关联球队名称 */
    private String teamName;

    /** 关联比赛ID */
    private Long matchId;

    /** 第三方资讯ID */
    private String externalNewsId;

    /** 资讯来源 */
    private String source;

    /** 原文地址 */
    private String url;

    /** 发布时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date publishedTime;

    /** 记录来源：manual/feed */
    private String recordSource;

    /** 是否置顶(0否 1是) */
    @Excel(name = "是否置顶")
    private String isTop;

    /** 浏览量 */
    @Excel(name = "浏览量")
    private Integer viewCount;

    /** 状态(0草稿 1发布) */
    @Excel(name = "状态", readConverterExp = "0=草稿,1=发布")
    private String status;

    /** 删除标志 */
    private String delFlag;

    public void setNewsId(Long newsId) { this.newsId = newsId; }
    public Long getNewsId() { return newsId; }
    public void setTitle(String title) { this.title = title; }
    public String getTitle() { return title; }
    public void setContent(String content) { this.content = content; }
    public String getContent() { return content; }
    public void setCoverImg(String coverImg) { this.coverImg = coverImg; }
    public String getCoverImg() { return coverImg; }
    public void setNewsType(String newsType) { this.newsType = newsType; }
    public String getNewsType() { return newsType; }
    public void setTeamId(Long teamId) { this.teamId = teamId; }
    public Long getTeamId() { return teamId; }
    public void setTeamName(String teamName) { this.teamName = teamName; }
    public String getTeamName() { return teamName; }
    public void setMatchId(Long matchId) { this.matchId = matchId; }
    public Long getMatchId() { return matchId; }
    public void setExternalNewsId(String externalNewsId) { this.externalNewsId = externalNewsId; }
    public String getExternalNewsId() { return externalNewsId; }
    public void setSource(String source) { this.source = source; }
    public String getSource() { return source; }
    public void setUrl(String url) { this.url = url; }
    public String getUrl() { return url; }
    public void setPublishedTime(Date publishedTime) { this.publishedTime = publishedTime; }
    public Date getPublishedTime() { return publishedTime; }
    public void setRecordSource(String recordSource) { this.recordSource = recordSource; }
    public String getRecordSource() { return recordSource; }
    public void setIsTop(String isTop) { this.isTop = isTop; }
    public String getIsTop() { return isTop; }
    public void setViewCount(Integer viewCount) { this.viewCount = viewCount; }
    public Integer getViewCount() { return viewCount; }
    public void setStatus(String status) { this.status = status; }
    public String getStatus() { return status; }
    public void setDelFlag(String delFlag) { this.delFlag = delFlag; }
    public String getDelFlag() { return delFlag; }

    @Override
    public String toString() {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
            .append("newsId", getNewsId())
            .append("title", getTitle())
            .append("newsType", getNewsType())
            .append("source", getSource())
            .append("url", getUrl())
            .append("teamId", getTeamId())
            .append("recordSource", getRecordSource())
            .append("status", getStatus())
            .append("viewCount", getViewCount())
            .append("publishedTime", getPublishedTime())
            .append("createTime", getCreateTime())
            .toString();
    }
}
