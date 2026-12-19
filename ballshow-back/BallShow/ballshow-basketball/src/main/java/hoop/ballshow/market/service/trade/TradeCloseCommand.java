package hoop.ballshow.market.service.trade;

/**
 * 交易关闭命令：手动取消与 MQ 超时取消共用的强类型入参
 *
 * @author ballshow
 * @date 2026-08-08
 */
public class TradeCloseCommand
{
    public static final String REASON_MANUAL_CANCEL = "MANUAL_CANCEL";
    public static final String REASON_PAYMENT_TIMEOUT = "PAYMENT_TIMEOUT";

    /** 交易 ID */
    private final Long tradeId;

    /** 关闭原因 MANUAL_CANCEL / PAYMENT_TIMEOUT */
    private final String closeReason;

    /** 操作人（MQ 场景为系统标识） */
    private final String operator;

    /** 来源事件 ID：MQ 事件 ID 或手动取消生成的命令 ID */
    private final String sourceEventId;

    public TradeCloseCommand(Long tradeId, String closeReason, String operator, String sourceEventId)
    {
        this.tradeId = tradeId;
        this.closeReason = closeReason;
        this.operator = operator;
        this.sourceEventId = sourceEventId;
    }

    public Long getTradeId()
    {
        return tradeId;
    }

    public String getCloseReason()
    {
        return closeReason;
    }

    public String getOperator()
    {
        return operator;
    }

    public String getSourceEventId()
    {
        return sourceEventId;
    }

    public boolean isTimeout()
    {
        return REASON_PAYMENT_TIMEOUT.equals(closeReason);
    }
}
