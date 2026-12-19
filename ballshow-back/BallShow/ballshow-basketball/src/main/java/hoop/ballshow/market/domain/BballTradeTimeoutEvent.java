package hoop.ballshow.market.domain;

import java.util.Date;

/**
 * 交易超时事件 Outbox 记录 bball_trade_timeout_event
 *
 * @author ballshow
 * @date 2026-08-08
 */
public class BballTradeTimeoutEvent
{
    public static final String SEND_STATUS_PENDING = "PENDING";
    public static final String SEND_STATUS_SENT = "SENT";
    public static final String SEND_STATUS_MANUAL = "MANUAL";

    /** 事件唯一 ID */
    private String eventId;

    /** 事件版本，初始为 1 */
    private Integer eventVersion;

    /** 交易 ID */
    private Long tradeId;

    /** 订单号 */
    private String orderNo;

    /** 球鞋 ID */
    private Long shoeId;

    /** 业务到期时间 */
    private Date expireTime;

    /** 发送状态 PENDING/SENT/MANUAL */
    private String sendStatus;

    /** 发送重试次数 */
    private Integer retryCount;

    /** 下次允许重试时间 */
    private Date nextRetryTime;

    /** 最近一次失败摘要 */
    private String lastError;

    /** 最近一次成功发送时间 */
    private Date sentTime;

    private Date createTime;

    private Date updateTime;

    public String getEventId()
    {
        return eventId;
    }

    public void setEventId(String eventId)
    {
        this.eventId = eventId;
    }

    public Integer getEventVersion()
    {
        return eventVersion;
    }

    public void setEventVersion(Integer eventVersion)
    {
        this.eventVersion = eventVersion;
    }

    public Long getTradeId()
    {
        return tradeId;
    }

    public void setTradeId(Long tradeId)
    {
        this.tradeId = tradeId;
    }

    public String getOrderNo()
    {
        return orderNo;
    }

    public void setOrderNo(String orderNo)
    {
        this.orderNo = orderNo;
    }

    public Long getShoeId()
    {
        return shoeId;
    }

    public void setShoeId(Long shoeId)
    {
        this.shoeId = shoeId;
    }

    public Date getExpireTime()
    {
        return expireTime;
    }

    public void setExpireTime(Date expireTime)
    {
        this.expireTime = expireTime;
    }

    public String getSendStatus()
    {
        return sendStatus;
    }

    public void setSendStatus(String sendStatus)
    {
        this.sendStatus = sendStatus;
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

    public Date getSentTime()
    {
        return sentTime;
    }

    public void setSentTime(Date sentTime)
    {
        this.sentTime = sentTime;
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
