package hoop.ballshow.mq;

import java.io.Serializable;
import java.util.Date;

/**
 * 交易超时关单消息体
 *
 * @author ballshow
 * @date 2026-08-08
 */
public class TradeTimeoutEvent implements Serializable
{
    private static final long serialVersionUID = 1L;

    /** 支持的事件版本，不匹配的消息拒绝处理 */
    public static final int SUPPORTED_VERSION = 1;

    private String eventId;

    private Integer eventVersion;

    private Long tradeId;

    private String orderNo;

    private Long shoeId;

    private Date expireAt;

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

    public Date getExpireAt()
    {
        return expireAt;
    }

    public void setExpireAt(Date expireAt)
    {
        this.expireAt = expireAt;
    }
}
