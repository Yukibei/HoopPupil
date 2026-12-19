package hoop.ballshow.mq;

import hoop.ballshow.market.service.trade.TradeCloseCommand;
import hoop.ballshow.market.service.trade.TradeCloseResult;
import hoop.ballshow.market.service.trade.TradeCloseService;
import org.apache.rocketmq.spring.annotation.RocketMQMessageListener;
import org.apache.rocketmq.spring.core.RocketMQListener;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * 超时关单消费者。
 * 早到消息（交易未到期）抛异常触发 RocketMQ 重投递，不能当成功 ack；
 * 已支付/已关闭视为幂等成功；最终幂等依据是业务状态 CAS。
 *
 * @author ballshow
 * @date 2026-08-08
 */
@Component
@ConditionalOnProperty(name = "trade.timeout.consumer-enabled", havingValue = "true", matchIfMissing = true)
@RocketMQMessageListener(
    topic = "${trade.timeout.topic:ballshow-trade-timeout}",
    consumerGroup = "${trade.timeout.consumer-group:ballshow-trade-timeout-close}")
public class TradeTimeoutConsumer implements RocketMQListener<TradeTimeoutEvent>
{
    private static final Logger log = LoggerFactory.getLogger(TradeTimeoutConsumer.class);

    private static final String TIMEOUT_OPERATOR = "trade-timeout-mq";

    @Autowired
    private TradeCloseService tradeCloseService;

    @Override
    public void onMessage(TradeTimeoutEvent event)
    {
        long startMs = System.currentTimeMillis();
        if (event == null || event.getTradeId() == null)
        {
            log.error("超时消息缺少 tradeId，丢弃: eventId={}", event == null ? null : event.getEventId());
            return;
        }
        if (event.getEventVersion() == null || event.getEventVersion() != TradeTimeoutEvent.SUPPORTED_VERSION)
        {
            // 不支持的版本不能修改业务状态；抛异常经重试后进入死信由人工处理
            throw new IllegalArgumentException(String.format(
                "不支持的超时事件版本 eventId=%s tradeId=%d version=%s",
                event.getEventId(), event.getTradeId(), event.getEventVersion()));
        }

        TradeCloseResult result = tradeCloseService.close(new TradeCloseCommand(
            event.getTradeId(), TradeCloseCommand.REASON_PAYMENT_TIMEOUT,
            TIMEOUT_OPERATOR, event.getEventId()));

        long costMs = System.currentTimeMillis() - startMs;
        log.info("超时消息处理 eventId={} tradeId={} orderNo={} shoeId={} result={} costMs={}",
            event.getEventId(), event.getTradeId(), event.getOrderNo(), event.getShoeId(), result, costMs);

        if (result == TradeCloseResult.NOT_DUE)
        {
            throw new IllegalStateException(String.format(
                "交易尚未到期或 CAS 未命中，等待重投递 eventId=%s tradeId=%d",
                event.getEventId(), event.getTradeId()));
        }
    }
}
