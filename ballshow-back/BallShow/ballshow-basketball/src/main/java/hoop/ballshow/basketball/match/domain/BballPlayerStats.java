package hoop.ballshow.basketball.match.domain;

import java.math.BigDecimal;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;
import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;

/**
 * 球员技术统计对象 bball_player_stats
 *
 * @author yuki
 * @date 2026-03-03
 */
public class BballPlayerStats extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 统计ID */
    private Long statId;

    /** 球员ID */
    @Excel(name = "球员ID")
    private Long playerId;

    /** 比赛ID */
    @Excel(name = "比赛ID")
    private Long matchId;

    /** 赛季 */
    @Excel(name = "赛季")
    private String season;

    /** 得分 */
    @Excel(name = "得分")
    private Integer points;

    /** 篮板 */
    @Excel(name = "篮板")
    private Integer rebounds;

    /** 助攻 */
    @Excel(name = "助攻")
    private Integer assists;

    /** 抢断 */
    @Excel(name = "抢断")
    private Integer steals;

    /** 盖帽 */
    @Excel(name = "盖帽")
    private Integer blocks;

    /** 失误 */
    @Excel(name = "失误")
    private Integer turnovers;

    /** 上场时间(分钟) */
    @Excel(name = "上场时间")
    private BigDecimal minutesPlayed;

    /** 投篮命中数 */
    @Excel(name = "投篮命中")
    private Integer fgMade;

    /** 投篮出手数 */
    @Excel(name = "投篮出手")
    private Integer fgAttempted;

    /** 三分命中数 */
    @Excel(name = "三分命中")
    private Integer threeMade;

    /** 三分出手数 */
    @Excel(name = "三分出手")
    private Integer threeAttempted;

    /** 罚球命中数 */
    @Excel(name = "罚球命中")
    private Integer ftMade;

    /** 罚球出手数 */
    @Excel(name = "罚球出手")
    private Integer ftAttempted;

    /** 犯规数 */
    @Excel(name = "犯规")
    private Integer fouls;

    /** 正负值 */
    @Excel(name = "正负值")
    private Integer plusMinus;

    /** 删除标志（0存在 2删除） */
    private String delFlag;

    public void setStatId(Long statId)
    {
        this.statId = statId;
    }

    public Long getStatId()
    {
        return statId;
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

    public void setPoints(Integer points)
    {
        this.points = points;
    }

    public Integer getPoints()
    {
        return points;
    }

    public void setRebounds(Integer rebounds)
    {
        this.rebounds = rebounds;
    }

    public Integer getRebounds()
    {
        return rebounds;
    }

    public void setAssists(Integer assists)
    {
        this.assists = assists;
    }

    public Integer getAssists()
    {
        return assists;
    }

    public void setSteals(Integer steals)
    {
        this.steals = steals;
    }

    public Integer getSteals()
    {
        return steals;
    }

    public void setBlocks(Integer blocks)
    {
        this.blocks = blocks;
    }

    public Integer getBlocks()
    {
        return blocks;
    }

    public void setTurnovers(Integer turnovers)
    {
        this.turnovers = turnovers;
    }

    public Integer getTurnovers()
    {
        return turnovers;
    }

    public void setMinutesPlayed(BigDecimal minutesPlayed)
    {
        this.minutesPlayed = minutesPlayed;
    }

    public BigDecimal getMinutesPlayed()
    {
        return minutesPlayed;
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

    public void setThreeMade(Integer threeMade)
    {
        this.threeMade = threeMade;
    }

    public Integer getThreeMade()
    {
        return threeMade;
    }

    public void setThreeAttempted(Integer threeAttempted)
    {
        this.threeAttempted = threeAttempted;
    }

    public Integer getThreeAttempted()
    {
        return threeAttempted;
    }

    public void setFtMade(Integer ftMade)
    {
        this.ftMade = ftMade;
    }

    public Integer getFtMade()
    {
        return ftMade;
    }

    public void setFtAttempted(Integer ftAttempted)
    {
        this.ftAttempted = ftAttempted;
    }

    public Integer getFtAttempted()
    {
        return ftAttempted;
    }

    public void setFouls(Integer fouls)
    {
        this.fouls = fouls;
    }

    public Integer getFouls()
    {
        return fouls;
    }

    public void setPlusMinus(Integer plusMinus)
    {
        this.plusMinus = plusMinus;
    }

    public Integer getPlusMinus()
    {
        return plusMinus;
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
                .append("statId", getStatId())
                .append("playerId", getPlayerId())
                .append("matchId", getMatchId())
                .append("season", getSeason())
                .append("points", getPoints())
                .append("rebounds", getRebounds())
                .append("assists", getAssists())
                .append("steals", getSteals())
                .append("blocks", getBlocks())
                .append("turnovers", getTurnovers())
                .append("minutesPlayed", getMinutesPlayed())
                .append("fgMade", getFgMade())
                .append("fgAttempted", getFgAttempted())
                .append("threeMade", getThreeMade())
                .append("threeAttempted", getThreeAttempted())
                .append("ftMade", getFtMade())
                .append("ftAttempted", getFtAttempted())
                .append("fouls", getFouls())
                .append("plusMinus", getPlusMinus())
                .append("remark", getRemark())
                .append("createBy", getCreateBy())
                .append("createTime", getCreateTime())
                .append("updateBy", getUpdateBy())
                .append("updateTime", getUpdateTime())
                .append("delFlag", getDelFlag())
                .toString();
    }
}