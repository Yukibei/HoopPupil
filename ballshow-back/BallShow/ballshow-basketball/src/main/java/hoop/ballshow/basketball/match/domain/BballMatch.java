package hoop.ballshow.basketball.match.domain;

import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;
import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;

/**
 * 比赛管理对象 bball_match
 * 
 * @author yuki
 * @date 2026-03-03
 */
public class BballMatch extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 比赛ID */
    private Long matchId;

    /** NBA官方比赛ID（如0022500123） */
    private String nbaGameId;

    /** 比赛名称 */
    @Excel(name = "比赛名称")
    private String matchName;

    /** 比赛时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @Excel(name = "比赛时间", width = 30, dateFormat = "yyyy-MM-dd HH:mm:ss")
    private Date matchDate;

    /** 比赛时间（字符串，用于日期筛选） */
    private String matchDateStr;

    /** 比赛场地 */
    @Excel(name = "比赛场地")
    private String venue;

    /** 主队ID */
    @Excel(name = "主队ID")
    private Long homeTeamId;

    /** 客队ID */
    @Excel(name = "客队ID")
    private Long awayTeamId;

    /** 主队得分 */
    @Excel(name = "主队得分")
    private Long homeScore;

    /** 客队得分 */
    @Excel(name = "客队得分")
    private Long awayScore;

    /** 状态（0未开始 1进行中 2已结束） */
    @Excel(name = "状态", readConverterExp = "0=未开始,1=进行中,2=已结束")
    private String status;

    /** 比赛类型（友谊赛/联赛/季后赛） */
    @Excel(name = "比赛类型", readConverterExp = "友=谊赛/联赛/季后赛")
    private String matchType;

    /** 赛季（如2026春季） */
    @Excel(name = "赛季", readConverterExp = "如=2026春季")
    private String season;

    /** 比赛描述 */
    @Excel(name = "比赛描述")
    private String description;

    /** 封面图片 */
    @Excel(name = "封面图片")
    private String coverImg;

    /** 删除标志（0存在 2删除） */
    private String delFlag;

    public void setMatchId(Long matchId) 
    {
        this.matchId = matchId;
    }

    public Long getMatchId() 
    {
        return matchId;
    }

    public void setNbaGameId(String nbaGameId)
    {
        this.nbaGameId = nbaGameId;
    }

    public String getNbaGameId()
    {
        return nbaGameId;
    }

    public void setMatchName(String matchName) 
    {
        this.matchName = matchName;
    }

    public String getMatchName() 
    {
        return matchName;
    }

    public void setMatchDate(Date matchDate) 
    {
        this.matchDate = matchDate;
    }

    public Date getMatchDate() 
    {
        return matchDate;
    }

    public void setMatchDateStr(String matchDateStr)
    {
        this.matchDateStr = matchDateStr;
    }

    public String getMatchDateStr()
    {
        return matchDateStr;
    }

    public void setVenue(String venue) 
    {
        this.venue = venue;
    }

    public String getVenue() 
    {
        return venue;
    }

    public void setHomeTeamId(Long homeTeamId) 
    {
        this.homeTeamId = homeTeamId;
    }

    public Long getHomeTeamId() 
    {
        return homeTeamId;
    }

    public void setAwayTeamId(Long awayTeamId) 
    {
        this.awayTeamId = awayTeamId;
    }

    public Long getAwayTeamId() 
    {
        return awayTeamId;
    }

    public void setHomeScore(Long homeScore) 
    {
        this.homeScore = homeScore;
    }

    public Long getHomeScore() 
    {
        return homeScore;
    }

    public void setAwayScore(Long awayScore) 
    {
        this.awayScore = awayScore;
    }

    public Long getAwayScore() 
    {
        return awayScore;
    }

    public void setStatus(String status) 
    {
        this.status = status;
    }

    public String getStatus() 
    {
        return status;
    }

    public void setMatchType(String matchType) 
    {
        this.matchType = matchType;
    }

    public String getMatchType() 
    {
        return matchType;
    }

    public void setSeason(String season) 
    {
        this.season = season;
    }

    public String getSeason() 
    {
        return season;
    }

    public void setDescription(String description) 
    {
        this.description = description;
    }

    public String getDescription() 
    {
        return description;
    }

    public void setCoverImg(String coverImg) 
    {
        this.coverImg = coverImg;
    }

    public String getCoverImg() 
    {
        return coverImg;
    }

    public void setDelFlag(String delFlag) 
    {
        this.delFlag = delFlag;
    }

    public String getDelFlag() 
    {
        return delFlag;
    }

    @Override
    public String toString() {
        return new ToStringBuilder(this,ToStringStyle.MULTI_LINE_STYLE)
            .append("matchId", getMatchId())
            .append("matchName", getMatchName())
            .append("matchDate", getMatchDate())
            .append("venue", getVenue())
            .append("homeTeamId", getHomeTeamId())
            .append("awayTeamId", getAwayTeamId())
            .append("homeScore", getHomeScore())
            .append("awayScore", getAwayScore())
            .append("status", getStatus())
            .append("matchType", getMatchType())
            .append("season", getSeason())
            .append("description", getDescription())
            .append("coverImg", getCoverImg())
            .append("remark", getRemark())
            .append("createBy", getCreateBy())
            .append("createTime", getCreateTime())
            .append("updateBy", getUpdateBy())
            .append("updateTime", getUpdateTime())
            .append("delFlag", getDelFlag())
            .toString();
    }
}
