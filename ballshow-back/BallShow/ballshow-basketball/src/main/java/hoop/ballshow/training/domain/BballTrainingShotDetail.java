package hoop.ballshow.training.domain;

import java.math.BigDecimal;
import hoop.ballshow.common.core.domain.BaseEntity;

/**
 * 训练投篮明细对象 bball_training_shot_detail
 *
 * @author ballshow
 * @date 2026-04-08
 */
public class BballTrainingShotDetail extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 主键ID */
    private Long id;

    /** 关联训练记录ID */
    private Long recordId;

    /** 第几球(从1开始) */
    private Integer seq;

    /** 投篮结果: make / miss */
    private String result;

    /** 球场坐标X(米) */
    private BigDecimal courtX;

    /** 球场坐标Y(米) */
    private BigDecimal courtY;

    /** 区域: restricted/paint/mid_range/three_point/corner_three */
    private String zone;

    /** 弧线高度(归一化) */
    private BigDecimal arcHeight;

    /** 出手点X(归一化0-1) */
    private BigDecimal releasePointX;

    /** 出手点Y(归一化0-1) */
    private BigDecimal releasePointY;

    /** 投篮时间戳(毫秒) */
    private Long shotTimestamp;

    /** 数据来源: court_aware / local_projection */
    private String source;

    public Long getId()
    {
        return id;
    }

    public void setId(Long id)
    {
        this.id = id;
    }

    public Long getRecordId()
    {
        return recordId;
    }

    public void setRecordId(Long recordId)
    {
        this.recordId = recordId;
    }

    public Integer getSeq()
    {
        return seq;
    }

    public void setSeq(Integer seq)
    {
        this.seq = seq;
    }

    public String getResult()
    {
        return result;
    }

    public void setResult(String result)
    {
        this.result = result;
    }

    public BigDecimal getCourtX()
    {
        return courtX;
    }

    public void setCourtX(BigDecimal courtX)
    {
        this.courtX = courtX;
    }

    public BigDecimal getCourtY()
    {
        return courtY;
    }

    public void setCourtY(BigDecimal courtY)
    {
        this.courtY = courtY;
    }

    public String getZone()
    {
        return zone;
    }

    public void setZone(String zone)
    {
        this.zone = zone;
    }

    public BigDecimal getArcHeight()
    {
        return arcHeight;
    }

    public void setArcHeight(BigDecimal arcHeight)
    {
        this.arcHeight = arcHeight;
    }

    public BigDecimal getReleasePointX()
    {
        return releasePointX;
    }

    public void setReleasePointX(BigDecimal releasePointX)
    {
        this.releasePointX = releasePointX;
    }

    public BigDecimal getReleasePointY()
    {
        return releasePointY;
    }

    public void setReleasePointY(BigDecimal releasePointY)
    {
        this.releasePointY = releasePointY;
    }

    public Long getShotTimestamp()
    {
        return shotTimestamp;
    }

    public void setShotTimestamp(Long shotTimestamp)
    {
        this.shotTimestamp = shotTimestamp;
    }

    public String getSource()
    {
        return source;
    }

    public void setSource(String source)
    {
        this.source = source;
    }
}
