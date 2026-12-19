package hoop.ballshow.market.domain;

import java.util.Date;

/**
 * 交易缓存失效补偿任务 bball_trade_compensation
 *
 * @author ballshow
 * @date 2026-08-08
 */
public class BballTradeCompensation
{
    public static final String TYPE_EVICT_TRADE_CACHE = "EVICT_TRADE_CACHE";

    public static final String STATUS_PENDING = "PENDING";
    public static final String STATUS_SUCCESS = "SUCCESS";
    public static final String STATUS_MANUAL = "MANUAL";

    /** 主键 */
    private Long compensationId;

    /** 来源事件 ID；手动取消使用生成的命令 ID */
    private String sourceEventId;

    /** 交易 ID */
    private Long tradeId;

    /** 球鞋 ID */
    private Long shoeId;

    /** 补偿类型 EVICT_TRADE_CACHE */
    private String compensationType;

    /** 状态 PENDING/SUCCESS/MANUAL */
    private String status;

    /** 补偿重试次数 */
    private Integer retryCount;

    /** 下次允许重试时间 */
    private Date nextRetryTime;

    /** 最近一次失败摘要 */
    private String lastError;

    private Date createTime;

    private Date updateTime;

    public Long getCompensationId()
    {
        return compensationId;
    }

    public void setCompensationId(Long compensationId)
    {
        this.compensationId = compensationId;
    }

    public String getSourceEventId()
    {
        return sourceEventId;
    }

    public void setSourceEventId(String sourceEventId)
    {
        this.sourceEventId = sourceEventId;
    }

    public Long getTradeId()
    {
        return tradeId;
    }

    public void setTradeId(Long tradeId)
    {
        this.tradeId = tradeId;
    }

    public Long getShoeId()
    {
        return shoeId;
    }

    public void setShoeId(Long shoeId)
    {
        this.shoeId = shoeId;
    }

    public String getCompensationType()
    {
        return compensationType;
    }

    public void setCompensationType(String compensationType)
    {
        this.compensationType = compensationType;
    }

    public String getStatus()
    {
        return status;
    }

    public void setStatus(String status)
    {
        this.status = status;
    }

    public Integer getRetryCount()
    {
        return retryCount;
    }

    public void setRetryCount(Integer retryCount)
    {
        this.retryCount = retryCount;
    }

    public Date getNextRetryTime()
    {
        return nextRetryTime;
    }

    public void setNextRetryTime(Date nextRetryTime)
    {
        this.nextRetryTime = nextRetryTime;
    }

    public String getLastError()
    {
        return lastError;
    }

    public void setLastError(String lastError)
    {
        this.lastError = lastError;
    }

    public Date getCreateTime()
    {
        return createTime;
    }

    public void setCreateTime(Date createTime)
    {
        this.createTime = createTime;
    }

    public Date getUpdateTime()
    {
        return updateTime;
    }

    public void setUpdateTime(Date updateTime)
    {
        this.updateTime = updateTime;
    }
}
