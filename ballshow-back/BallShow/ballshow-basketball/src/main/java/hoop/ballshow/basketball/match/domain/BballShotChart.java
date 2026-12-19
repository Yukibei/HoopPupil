package hoop.ballshow.basketball.match.domain;

import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;
import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;

/**
 * 投篮热区对象 bball_shot_chart
 *
 * @author yuki
 * @date 2026-03-03
 */
public class BballShotChart extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 投篮记录ID */
    private Long shotId;

    /** 球员ID */
    @Excel(name = "球员ID")
    private Long playerId;

    /** 比赛ID */
    @Excel(name = "比赛ID")
    private Long matchId;

    /** 赛季 */
    @Excel(name = "赛季")
    private String season;

    /** 区域代码(left_corner/right_corner/left_wing/right_wing/top_key/left_elbow/right_elbow/paint/mid_left/mid_right) */
    @Excel(name = "区域代码")
    private String zoneCode;

    /** 命中数 */
    @Excel(name = "命中数")
    private Integer fgMade;

    /** 出手数 */
    @Excel(name = "出手数")
    private Integer fgAttempted;

    /** 删除标志（0存在 2删除） */
    private String delFlag;

    public void setShotId(Long shotId)
    {
        this.shotId = shotId;
    }

    public Long getShotId()
    {
        return shotId;
    }

    public void setPlayerId(Long playerId)
    {
        this.playerId = playerId;
    }

    public Long getPlayerId()
    {
        return playerId;
    }

    public void setMatchId(Long matchId)
    {
        this.matchId = matchId;
    }

    public Long getMatchId()
    {
        return matchId;
    }

    public void setSeason(String season)
    {
        this.season = season;
    }

    public String getSeason()
    {
        return season;
    }

    public void setZoneCode(String zoneCode)
    {
        this.zoneCode = zoneCode;
    }

    public String getZoneCode()
    {
        return zoneCode;
    }

    public void setFgMade(Integer fgMade)
    {
        this.fgMade = fgMade;
    }

    public Integer getFgMade()
    {
        return fgMade;
    }

    public void setFgAttempted(Integer fgAttempted)
    {
        this.fgAttempted = fgAttempted;
    }

    public Integer getFgAttempted()
    {
        return fgAttempted;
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
            .append("shotId", getShotId())
            .append("playerId", getPlayerId())
            .append("matchId", getMatchId())
            .append("season", getSeason())
            .append("zoneCode", getZoneCode())
            .append("fgMade", getFgMade())
            .append("fgAttempted", getFgAttempted())
            .append("delFlag", getDelFlag())
            .append("createBy", getCreateBy())
            .append("createTime", getCreateTime())
            .append("updateBy", getUpdateBy())
            .append("updateTime", getUpdateTime())
            .append("remark", getRemark())
            .toString();
    }
}
