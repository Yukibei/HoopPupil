package hoop.ballshow.basketball.player.domain;

import java.math.BigDecimal;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;
import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;

/**
 * 球员管理对象 bball_player
 *
 * @author yuki
 * @date 2026-03-03
 */
public class BballPlayer extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 球员ID */
    private Long playerId;

    /** 球员姓名 */
    @Excel(name = "球员姓名")
    private String playerName;

    /** 所属球队ID */
    @Excel(name = "所属球队ID")
    private Long teamId;

    /** 所属球队名称 */
    @Excel(name = "所属球队")
    private String teamName;

    /** 外部数据源球员ID */
    @Excel(name = "外部球员ID")
    private Long externalPlayerId;

    /** 球衣号码 */
    @Excel(name = "球衣号码")
    private String jerseyNumber;

    /** 位置(PG/SG/SF/PF/C) */
    @Excel(name = "位置(PG/SG/SF/PF/C)")
    private String position;

    /** 身高(cm) */
    @Excel(name = "身高(cm)")
    private BigDecimal height;

    /** 体重(kg) */
    @Excel(name = "体重(kg)")
    private BigDecimal weight;

    /** 头像路径 */
    @Excel(name = "头像路径")
    private String avatarUrl;

    /** ReID特征向量(JSON格式，用于快速匹配) */
    @Excel(name = "ReID特征向量(JSON格式，用于快速匹配)")
    private String reidFeature;

    /** 状态（0活跃 1离队） */
    @Excel(name = "状态", readConverterExp = "0=活跃,1=离队")
    private String status;

    /** 数据来源 */
    @Excel(name = "数据来源")
    private String dataSource;

    /** 最近同步时间 */
    private java.util.Date lastSyncTime;

    /** 删除标志（0存在 2删除） */
    private String delFlag;

    public void setPlayerId(Long playerId)
    {
        this.playerId = playerId;
    }

    public Long getPlayerId()
    {
        return playerId;
    }

    public void setPlayerName(String playerName)
    {
        this.playerName = playerName;
    }

    public String getPlayerName()
    {
        return playerName;
    }

    public void setTeamId(Long teamId)
    {
        this.teamId = teamId;
    }

    public Long getTeamId()
    {
        return teamId;
    }

    public void setTeamName(String teamName)
    {
        this.teamName = teamName;
    }

    public String getTeamName()
    {
        return teamName;
    }

    public Long getExternalPlayerId()
    {
        return externalPlayerId;
    }

    public void setExternalPlayerId(Long externalPlayerId)
    {
        this.externalPlayerId = externalPlayerId;
    }

    public void setJerseyNumber(String jerseyNumber)
    {
        this.jerseyNumber = jerseyNumber;
    }

    public String getJerseyNumber()
    {
        return jerseyNumber;
    }

    public void setPosition(String position)
    {
        this.position = position;
    }

    public String getPosition()
    {
        return position;
    }

    public void setHeight(BigDecimal height)
    {
        this.height = height;
    }

    public BigDecimal getHeight()
    {
        return height;
    }

    public void setWeight(BigDecimal weight)
    {
        this.weight = weight;
    }

    public BigDecimal getWeight()
    {
        return weight;
    }

    public void setAvatarUrl(String avatarUrl)
    {
        this.avatarUrl = avatarUrl;
    }

    public String getAvatarUrl()
    {
        return avatarUrl;
    }

    public void setReidFeature(String reidFeature)
    {
        this.reidFeature = reidFeature;
    }

    public String getReidFeature()
    {
        return reidFeature;
    }

    public void setStatus(String status)
    {
        this.status = status;
    }

    public String getStatus()
    {
        return status;
    }

    public String getDataSource()
    {
        return dataSource;
    }

    public void setDataSource(String dataSource)
    {
        this.dataSource = dataSource;
    }

    public java.util.Date getLastSyncTime()
    {
        return lastSyncTime;
    }

    public void setLastSyncTime(java.util.Date lastSyncTime)
    {
        this.lastSyncTime = lastSyncTime;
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
            .append("playerId", getPlayerId())
            .append("playerName", getPlayerName())
            .append("teamId", getTeamId())
            .append("teamName", getTeamName())
            .append("externalPlayerId", getExternalPlayerId())
            .append("jerseyNumber", getJerseyNumber())
            .append("position", getPosition())
            .append("height", getHeight())
            .append("weight", getWeight())
            .append("avatarUrl", getAvatarUrl())
            .append("reidFeature", getReidFeature())
            .append("status", getStatus())
            .append("dataSource", getDataSource())
            .append("lastSyncTime", getLastSyncTime())
            .append("remark", getRemark())
            .append("createBy", getCreateBy())
            .append("createTime", getCreateTime())
            .append("updateBy", getUpdateBy())
            .append("updateTime", getUpdateTime())
            .append("delFlag", getDelFlag())
            .toString();
    }
}
