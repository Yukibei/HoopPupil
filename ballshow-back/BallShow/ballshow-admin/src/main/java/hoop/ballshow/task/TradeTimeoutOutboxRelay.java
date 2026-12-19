package hoop.ballshow.task;

import hoop.ballshow.market.domain.BballTradeTimeoutEvent;
import hoop.ballshow.market.service.trade.TradeTimeoutOutboxService;
import hoop.ballshow.mq.TradeTimeoutProducer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Outbox 发送补偿：重试 PENDING 事件。
 * 过期事件由 Producer 自动改用即时消息，未过期事件选不早于到期时间的延迟级别。
 *
 * @author ballshow
 * @date 2026-08-08
 */
@Component
public class TradeTimeoutOutboxRelay
{
    private static final Logger log = LoggerFactory.getLogger(TradeTimeoutOutboxRelay.class);

    private static final int BATCH_LIMIT = 100;

    @Autowired
    private TradeTimeoutOutboxService outboxService;

    @Autowired
    private TradeTimeoutProducer producer;

    @Scheduled(fixedDelayString = "${trade.timeout.relay-interval-ms:30000}")
    public void relayPendingEvents()
    {
        List<BballTradeTimeoutEvent> pendings = outboxService.listPending(BATCH_LIMIT);
        if (pendings.isEmpty())
        {
            return;
        }
        for (BballTradeTimeoutEvent event : pendings)
        {
            producer.sendQuietly(event);
        }
        log.info("Outbox 补发处理 {} 条待发送超时事件", pendings.size());
    }
}
