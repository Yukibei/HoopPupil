package hoop.ballshow.market.service.trade;

import hoop.ballshow.market.domain.BballTradeTimeoutEvent;

/**
 * 超时事件发送端口：业务模块只依赖该接口，
 * RocketMQ 实现位于 ballshow-admin，保持业务层与 MQ 客户端解耦。
 *
 * @author ballshow
 * @date 2026-08-08
 */
public interface TradeTimeoutEventSender
{
    /**
     * 发送延迟关单消息；失败时由实现负责回写 Outbox 重试信息，不得向调用方抛出
     */
    void sendQuietly(BballTradeTimeoutEvent event);
}
