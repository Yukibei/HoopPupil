package hoop.ballshow.market.service.trade;

/**
 * 交易关闭结果：区分真正关闭、幂等成功和未到期，供 MQ 消费端决定 ack 或重试
 *
 * @author ballshow
 * @date 2026-08-08
 */
public enum TradeCloseResult
{
    /** 本次执行完成了关单 */
    CLOSED,

    /** 交易已支付、已关闭或不存在，视为幂等成功 */
    ALREADY_FINAL,

    /** 交易仍待支付且尚未到期，消息早到，必须重试而不能 ack */
    NOT_DUE
}
