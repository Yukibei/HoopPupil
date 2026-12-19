package hoop.ballshow.training.domain;

import java.math.BigDecimal;
import java.util.List;
import hoop.ballshow.common.annotation.Excel;
import hoop.ballshow.common.core.domain.BaseEntity;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

/**
 * 训练记录对象 bball_training_record
 *
 * @author ballshow
 * @date 2026-04-03
 */
public class BballTrainingRecord extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 记录ID */
    private Long recordId;

    /** 用户ID */
    private Long userId;

    /** 训练模式 */
    @Excel(name = "训练模式")
    private String mode;

    /** 难度等级 1-3 */
    @Excel(name = "难度等级")
    private Integer difficulty;

    /** 得分 */
    @Excel(name = "得分")
    private Integer score;

    /** 最高连击 */
    @Excel(name = "最高连击")
    private Integer maxCombo;

    /** 命中目标数 */
    @Excel(name = "命中目标数")
    private Integer targetsHit;

    /** 总目标数 */
    @Excel(name = "总目标数")
    private Integer targetsTotal;

    /** 准确率(%) */
    @Excel(name = "准确率(%)")
    private BigDecimal accuracy;

    /** 训练时长(秒) */
    @Excel(name = "训练时长(秒)")
    private Integer durationSec;

    /** 投篮命中数(投篮模式) */
    private Integer shotsMade;

    /** 投篮总数(投篮模式) */
    private Integer shotsTotal;

    /** 投篮命中率(%) */
    private BigDecimal shotPct;

    /** 平均出手角度(°) */
    private BigDecimal avgReleaseAngle;

    /** 平均肘关节角度(°) */
    private BigDecimal avgElbowAngle;

    /** 获得称号key */
    @Excel(name = "称号")
    private String titleKey;

    /** 是否破纪录 0否 1是 */
    private Integer isRecord;

    /** 删除标志（0存在 2删除） */
    private String delFlag;

    /** 投篮明细（非数据库字段，仅用于接收前端提交） */
    private transient List<BballTrainingShotDetail> shotDetails;

    public Long getRecordId()
    {
        return recordId;
    }

    public void setRecordId(Long recordId)
    {
        this.recordId = recordId;
    }

    public Long getUserId()
    {
        return userId;
    }

    public void setUserId(Long userId)
    {
        this.userId = userId;
    }

    public String getMode()
    {
        return mode;
    }

    public void setMode(String mode)
    {
        this.mode = mode;
    }

    public Integer getDifficulty()
    {
        return difficulty;
    }

    public void setDifficulty(Integer difficulty)
    {
        this.difficulty = difficulty;
    }

    public Integer getScore()
    {
        return score;
    }

    public void setScore(Integer score)
    {
        this.score = score;
    }

    public Integer getMaxCombo()
    {
        return maxCombo;
    }

    public void setMaxCombo(Integer maxCombo)
    {
        this.maxCombo = maxCombo;
    }

    public Integer getTargetsHit()
    {
        return targetsHit;
    }

    public void setTargetsHit(Integer targetsHit)
    {
        this.targetsHit = targetsHit;
    }

    public Integer getTargetsTotal()
    {
        return targetsTotal;
    }

    public void setTargetsTotal(Integer targetsTotal)
    {
        this.targetsTotal = targetsTotal;
    }

    public BigDecimal getAccuracy()
    {
        return accuracy;
    }

    public void setAccuracy(BigDecimal accuracy)
    {
        this.accuracy = accuracy;
    }

    public Integer getDurationSec()
    {
        return durationSec;
    }

    public void setDurationSec(Integer durationSec)
    {
        this.durationSec = durationSec;
    }

    public Integer getShotsMade()
    {
        return shotsMade;
    }

    public void setShotsMade(Integer shotsMade)
    {
        this.shotsMade = shotsMade;
    }

    public Integer getShotsTotal()
    {
        return shotsTotal;
    }

    public void setShotsTotal(Integer shotsTotal)
    {
        this.shotsTotal = shotsTotal;
    }

    public BigDecimal getShotPct()
    {
        return shotPct;
    }

    public void setShotPct(BigDecimal shotPct)
    {
        this.shotPct = shotPct;
    }

    public BigDecimal getAvgReleaseAngle()
    {
        return avgReleaseAngle;
    }

    public void setAvgReleaseAngle(BigDecimal avgReleaseAngle)
    {
        this.avgReleaseAngle = avgReleaseAngle;
    }

    public BigDecimal getAvgElbowAngle()
    {
        return avgElbowAngle;
    }

    public void setAvgElbowAngle(BigDecimal avgElbowAngle)
    {
        this.avgElbowAngle = avgElbowAngle;
    }

    public String getTitleKey()
    {
        return titleKey;
    }

    public void setTitleKey(String titleKey)
    {
        this.titleKey = titleKey;
    }

    public Integer getIsRecord()
    {
        return isRecord;
    }

    public void setIsRecord(Integer isRecord)
    {
        this.isRecord = isRecord;
    }

    public String getDelFlag()
    {
        return delFlag;
    }

    public void setDelFlag(String delFlag)
    {
        this.delFlag = delFlag;
    }

    public List<BballTrainingShotDetail> getShotDetails()
    {
        return shotDetails;
    }

    public void setShotDetails(List<BballTrainingShotDetail> shotDetails)
    {
        this.shotDetails = shotDetails;
    }

    @Override
    public String toString()
    {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
                .append("recordId", getRecordId())
                .append("userId", getUserId())
                .append("mode", getMode())
                .append("difficulty", getDifficulty())
                .append("score", getScore())
                .append("maxCombo", getMaxCombo())
                .append("accuracy", getAccuracy())
                .append("durationSec", getDurationSec())
                .append("titleKey", getTitleKey())
                .append("isRecord", getIsRecord())
                .append("delFlag", getDelFlag())
                .append("createBy", getCreateBy())
                .append("createTime", getCreateTime())
                .toString();
    }
}
