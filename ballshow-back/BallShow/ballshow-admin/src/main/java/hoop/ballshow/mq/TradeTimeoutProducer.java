package hoop.ballshow.mq;

import hoop.ballshow.market.domain.BballTradeTimeoutEvent;
import hoop.ballshow.market.service.trade.TradeTimeoutEventSender;
import hoop.ballshow.market.service.trade.TradeTimeoutOutboxService;
import org.apache.rocketmq.spring.core.RocketMQTemplate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.Message;
import org.springframework.messaging.support.MessageBuilder;
import org.springframework.stereotype.Component;

import java.util.Date;

/**
 * 超时关单消息生产者。
 * 发送失败不抛出：创建交易事务不因 MQ 故障回滚，失败落回 Outbox 由 Relay 重试。
 *
 * @author ballshow
 * @date 2026-08-08
 */
@Component
public class TradeTimeoutProducer implements TradeTimeoutEventSender
{
    private static final Logger log = LoggerFactory.getLogger(TradeTimeoutProducer.class);

    private static final long SEND_TIMEOUT_MS = 3000;

    @Autowired
    private RocketMQTemplate rocketMQTemplate;

    @Autowired
    private TradeTimeoutMqConfig mqConfig;

    @Autowired
    private TradeTimeoutOutboxService outboxService;

    @Override
    public void sendQuietly(BballTradeTimeoutEvent outboxEvent)
    {
        long startMs = System.currentTimeMillis();
        try
        {
            int delayLevel = resolveDelayLevel(outboxEvent.getExpireTime());
            Message<TradeTimeoutEvent> message = buildMessage(outboxEvent);
            if (delayLevel > 0)
            {
                rocketMQTemplate.syncSend(mqConfig.getTopic(), message, SEND_TIMEOUT_MS, delayLevel);
            }
            else
            {
                rocketMQTemplate.syncSend(mqConfig.getTopic(), message, SEND_TIMEOUT_MS);
            }
            outboxService.markSent(outboxEvent.getEventId());
            log.info("超时事件发送成功 eventId={} tradeId={} orderNo={} shoeId={} delayLevel={} costMs={}",
                outboxEvent.getEventId(), outboxEvent.getTradeId(), outboxEvent.getOrderNo(),
                outboxEvent.getShoeId(), delayLevel, System.currentTimeMillis() - startMs);
        }
        catch (Exception e)
        {
            outboxService.markSendFailed(outboxEvent, e.getMessage());
        }
    }

    /**
     * 已过期返回 0（即时消息）；未过期选择不早于剩余时间的延迟级别
     */
    private int resolveDelayLevel(Date expireTime)
    {
        if (expireTime == null)
        {
            return mqConfig.getDefaultDelayLevel();
        }
        long remainSeconds = (expireTime.getTime() - System.currentTimeMillis()) / 1000;
        if (remainSeconds <= 0)
        {
            return 0;
        }
        return mqConfig.chooseDelayLevelNotEarlierThan(remainSeconds);
    }

    private Message<TradeTimeoutEvent> buildMessage(BballTradeTimeoutEvent outboxEvent)
    {
        TradeTimeoutEvent payload = new TradeTimeoutEvent();
        payload.setEventId(outboxEvent.getEventId());
        payload.setEventVersion(outboxEvent.getEventVersion());
        payload.setTradeId(outboxEvent.getTradeId());
        payload.setOrderNo(outboxEvent.getOrderNo());
        payload.setShoeId(outboxEvent.getShoeId());
        payload.setExpireAt(outboxEvent.getExpireTime());
        return MessageBuilder.withPayload(payload)
            .setHeader(org.apache.rocketmq.spring.support.RocketMQHeaders.KEYS, outboxEvent.getEventId())
            .build();
    }
}
