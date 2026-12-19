package hoop.ballshow.task;

import hoop.ballshow.market.domain.BballShoeTrade;
import hoop.ballshow.market.domain.BballTradeTimeoutEvent;
import hoop.ballshow.market.mapper.BballShoeTradeMapper;
import hoop.ballshow.market.service.trade.TradeCacheCompensationService;
import hoop.ballshow.market.service.trade.TradeTimeoutOutboxService;
import hoop.ballshow.mq.TradeTimeoutProducer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * 低频对账：只补建缺失 Outbox、恢复缓存补偿任务，不直接关单。
 * 关单业务统一走 MQ 消费链路，避免形成第二条隐蔽的状态流转路径。
 *
 * @author ballshow
 * @date 2026-08-08
 */
@Component
public class TradeReconcileTask
{
    private static final Logger log = LoggerFactory.getLogger(TradeReconcileTask.class);

    private static final int BATCH_LIMIT = 100;

    @Autowired
    private TradeTimeoutOutboxService outboxService;

    @Autowired
    private BballShoeTradeMapper tradeMapper;

    @Autowired
    private TradeTimeoutProducer producer;

    @Autowired
    private TradeCacheCompensationService cacheCompensationService;

    @Scheduled(fixedDelayString = "${trade.timeout.reconcile-interval-ms:600000}", initialDelay = 120000)
    public void reconcile()
    {
        rebuildMissingOutboxEvents();
        int recovered = cacheCompensationService.retryPendingCompensations();
        if (recovered > 0)
        {
            log.info("对账恢复 {} 条缓存补偿任务", recovered);
        }
    }

    private void rebuildMissingOutboxEvents()
    {
        List<Long> tradeIds = outboxService.listExpiredTradeIdsWithoutEvent(BATCH_LIMIT);
        for (Long tradeId : tradeIds)
        {
            BballShoeTrade trade = tradeMapper.selectBballShoeTradeByTradeId(tradeId);
            if (trade == null)
            {
                continue;
            }
            BballTradeTimeoutEvent created = outboxService.createIfAbsent(trade);
            if (created != null)
            {
                producer.sendQuietly(created);
                log.info("对账补建超时事件 eventId={} tradeId={} orderNo={}",
                    created.getEventId(), created.getTradeId(), created.getOrderNo());
            }
        }
    }
}
