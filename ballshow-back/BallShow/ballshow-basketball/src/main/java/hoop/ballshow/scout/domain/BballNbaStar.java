package hoop.ballshow.scout.domain;

import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

import java.math.BigDecimal;

/**
 * NBA球星模板对象 bball_nba_star
 *
 * @author ballshow
 * @date 2026-03-15
 */
public class BballNbaStar extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 球星ID */
    private Long starId;

    /** 球员英文名 */
    @Excel(name = "球员英文名")
    private String playerName;

    /** 球员中文名 */
    @Excel(name = "球员中文名")
    private String playerNameZh;

    /** 位置: PG/SG/SF/PF/C */
    @Excel(name = "位置")
    private String position;

    /** 所属球队 */
    @Excel(name = "球队")
    private String team;

    /** 头像URL */
    private String avatarUrl;

    /** 海报URL */
    private String posterUrl;

    /** 身高(cm) */
    @Excel(name = "身高(cm)")
    private BigDecimal heightCm;

    /** 体重(kg) */
    @Excel(name = "体重(kg)")
    private BigDecimal weightKg;

    /** 臂展(cm) */
    @Excel(name = "臂展(cm)")
    private BigDecimal wingspanCm;

    /** 站立摸高(cm) */
    private BigDecimal standingReachCm;

    /** 体脂率(%) */
    private BigDecimal bodyFatPct;

    /** 垂直弹跳(cm) */
    private BigDecimal verticalLeapCm;

    /** 3/4场冲刺(秒) */
    private BigDecimal sprintSec;

    /** 灵敏度测试(秒) */
    private BigDecimal agilitySec;

    /** 场均得分 */
    @Excel(name = "场均得分")
    private BigDecimal ppg;

    /** 场均篮板 */
    @Excel(name = "场均篮板")
    private BigDecimal rpg;

    /** 场均助攻 */
    @Excel(name = "场均助攻")
    private BigDecimal apg;

    /** 真实命中率(%) */
    private BigDecimal tsPct;

    /** 球员效率值 */
    private BigDecimal per;

    /** 使用率(%) */
    private BigDecimal usgPct;

    /** 正负效率值 */
    private BigDecimal bpm;

    /** 球风标签JSON */
    private String styleTags;

    /** 技术特征JSON */
    private String techFeatures;

    /** 动作模板JSON */
    private String motionTemplates;

    /** 姿态模板JSON(action_type -> keypoints/features) */
    private String poseTemplates;

    /** 球探报告文本 */
    private String scoutReport;

    /** 状态（0正常 1停用） */
    @Excel(name = "状态", readConverterExp = "0=正常,1=停用")
    private String status;

    /** 删除标志（0存在 2删除） */
    private String delFlag;

    public Long getStarId()
    {
        return starId;
    }

    public void setStarId(Long starId)
    {
        this.starId = starId;
    }
    public String getPlayerName()
    {
        return playerName;
    }

    public void setPlayerName(String playerName)
    {
        this.playerName = playerName;
    }
    public String getPlayerNameZh()
    {
        return playerNameZh;
    }

    public void setPlayerNameZh(String playerNameZh)
    {
        this.playerNameZh = playerNameZh;
    }
    public String getPosition()
    {
        return position;
    }

    public void setPosition(String position)
    {
        this.position = position;
    }
    public String getTeam()
    {
        return team;
    }

    public void setTeam(String team)
    {
        this.team = team;
    }
    public String getAvatarUrl()
    {
        return avatarUrl;
    }

    public void setAvatarUrl(String avatarUrl)
    {
        this.avatarUrl = avatarUrl;
    }
    public String getPosterUrl()
    {
        return posterUrl;
    }

    public void setPosterUrl(String posterUrl)
    {
        this.posterUrl = posterUrl;
    }
    public BigDecimal getHeightCm()
    {
        return heightCm;
    }

    public void setHeightCm(BigDecimal heightCm)
    {
        this.heightCm = heightCm;
    }
    public BigDecimal getWeightKg()
    {
        return weightKg;
    }

    public void setWeightKg(BigDecimal weightKg)
    {
        this.weightKg = weightKg;
    }
    public BigDecimal getWingspanCm()
    {
        return wingspanCm;
    }

    public void setWingspanCm(BigDecimal wingspanCm)
    {
        this.wingspanCm = wingspanCm;
    }
    public BigDecimal getStandingReachCm()
    {
        return standingReachCm;
    }

    public void setStandingReachCm(BigDecimal standingReachCm)
    {
        this.standingReachCm = standingReachCm;
    }
    public BigDecimal getBodyFatPct()
    {
        return bodyFatPct;
    }

    public void setBodyFatPct(BigDecimal bodyFatPct)
    {
        this.bodyFatPct = bodyFatPct;
    }
    public BigDecimal getVerticalLeapCm()
    {
        return verticalLeapCm;
    }

    public void setVerticalLeapCm(BigDecimal verticalLeapCm)
    {
        this.verticalLeapCm = verticalLeapCm;
    }
    public BigDecimal getSprintSec()
    {
        return sprintSec;
    }

    public void setSprintSec(BigDecimal sprintSec)
    {
        this.sprintSec = sprintSec;
    }
    public BigDecimal getAgilitySec()
    {
        return agilitySec;
    }

    public void setAgilitySec(BigDecimal agilitySec)
    {
        this.agilitySec = agilitySec;
    }
    public BigDecimal getPpg()
    {
        return ppg;
    }

    public void setPpg(BigDecimal ppg)
    {
        this.ppg = ppg;
    }
    public BigDecimal getRpg()
    {
        return rpg;
    }

    public void setRpg(BigDecimal rpg)
    {
        this.rpg = rpg;
    }

    public BigDecimal getApg()
    {
        return apg;
    }

    public void setApg(BigDecimal apg)
    {
        this.apg = apg;
    }

    public BigDecimal getTsPct()
    {
        return tsPct;
    }

    public void setTsPct(BigDecimal tsPct)
    {
        this.tsPct = tsPct;
    }

    public BigDecimal getPer()
    {
        return per;
    }

    public void setPer(BigDecimal per)
    {
        this.per = per;
    }

    public BigDecimal getUsgPct()
    {
        return usgPct;
    }

    public void setUsgPct(BigDecimal usgPct)
    {
        this.usgPct = usgPct;
    }

    public BigDecimal getBpm()
    {
        return bpm;
    }

    public void setBpm(BigDecimal bpm)
    {
        this.bpm = bpm;
    }

    public String getStyleTags()
    {
        return styleTags;
    }

    public void setStyleTags(String styleTags)
    {
        this.styleTags = styleTags;
    }

    public String getTechFeatures()
    {
        return techFeatures;
    }

    public void setTechFeatures(String techFeatures)
    {
        this.techFeatures = techFeatures;
    }

    public String getMotionTemplates()
    {
        return motionTemplates;
    }

    public void setMotionTemplates(String motionTemplates)
    {
        this.motionTemplates = motionTemplates;
    }

    public String getPoseTemplates()
    {
        return poseTemplates;
    }

    public void setPoseTemplates(String poseTemplates)
    {
        this.poseTemplates = poseTemplates;
    }

    public String getScoutReport()
    {
        return scoutReport;
    }

    public void setScoutReport(String scoutReport)
    {
        this.scoutReport = scoutReport;
    }

    public String getStatus()
    {
        return status;
    }

    public void setStatus(String status)
    {
        this.status = status;
    }

    public String getDelFlag()
    {
        return delFlag;
    }

    public void setDelFlag(String delFlag)
    {
        this.delFlag = delFlag;
    }

    @Override
    public String toString()
    {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
                .append("starId", getStarId())
                .append("playerName", getPlayerName())
                .append("playerNameZh", getPlayerNameZh())
                .append("position", getPosition())
                .append("team", getTeam())
                .append("heightCm", getHeightCm())
                .append("weightKg", getWeightKg())
                .append("ppg", getPpg())
                .append("rpg", getRpg())
                .append("apg", getApg())
                .append("status", getStatus())
                .append("delFlag", getDelFlag())
                .append("createBy", getCreateBy())
                .append("createTime", getCreateTime())
                .toString();
    }
}
