package hoop.ballshow.basketball.player.domain;

import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;
import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;

/**
 * 球队管理对象 bball_team
 *
 * @author yuki
 * @date 2026-03-03
 */
public class BballTeam extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 球队ID */
    private Long teamId;

    /** 外部数据源球队ID */
    @Excel(name = "外部球队ID")
    private Long externalTeamId;

    /** 球队名称 */
    @Excel(name = "球队名称")
    private String teamName;

    /** 球队logo路径 */
    @Excel(name = "球队logo路径")
    private String teamLogo;

    /** 球衣主色调（用于识别辅助） */
    @Excel(name = "球衣主色调", readConverterExp = "用=于识别辅助")
    private String teamColor;

    /** 主场地名 */
    @Excel(name = "主场地名")
    private String homeVenue;

    /** 球队简介 */
    @Excel(name = "球队简介")
    private String description;

    /** 数据来源 */
    @Excel(name = "数据来源")
    private String dataSource;

    /** 最近同步时间 */
    private java.util.Date lastSyncTime;

    /** 状态（0正常 1停用） */
    @Excel(name = "状态", readConverterExp = "0=正常,1=停用")
    private String status;

    /** 删除标志（0存在 2删除） */
    private String delFlag;

    public void setTeamId(Long teamId)
    {
        this.teamId = teamId;
    }

    public Long getTeamId()
    {
        return teamId;
    }

    public Long getExternalTeamId()
    {
        return externalTeamId;
    }

    public void setExternalTeamId(Long externalTeamId)
    {
        this.externalTeamId = externalTeamId;
    }

    public void setTeamName(String teamName)
    {
        this.teamName = teamName;
    }

    public String getTeamName()
    {
        return teamName;
    }

    public void setTeamLogo(String teamLogo)
    {
        this.teamLogo = teamLogo;
    }

    public String getTeamLogo()
    {
        return teamLogo;
    }

    public void setTeamColor(String teamColor)
    {
        this.teamColor = teamColor;
    }

    public String getTeamColor()
    {
        return teamColor;
    }

    public void setHomeVenue(String homeVenue)
    {
        this.homeVenue = homeVenue;
    }

    public String getHomeVenue()
    {
        return homeVenue;
    }

    public void setDescription(String description)
    {
        this.description = description;
    }

    public String getDescription()
    {
        return description;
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

    public void setStatus(String status)
    {
        this.status = status;
    }

    public String getStatus()
    {
        return status;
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
            .append("teamId", getTeamId())
            .append("externalTeamId", getExternalTeamId())
            .append("teamName", getTeamName())
            .append("teamLogo", getTeamLogo())
            .append("teamColor", getTeamColor())
            .append("homeVenue", getHomeVenue())
            .append("description", getDescription())
            .append("dataSource", getDataSource())
            .append("lastSyncTime", getLastSyncTime())
            .append("status", getStatus())
            .append("remark", getRemark())
            .append("createBy", getCreateBy())
            .append("createTime", getCreateTime())
            .append("updateBy", getUpdateBy())
            .append("updateTime", getUpdateTime())
            .append("delFlag", getDelFlag())
            .toString();
    }
}
