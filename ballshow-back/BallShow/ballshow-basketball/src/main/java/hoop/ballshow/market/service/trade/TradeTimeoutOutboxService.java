package hoop.ballshow.market.service.trade;

import hoop.ballshow.market.domain.BballShoeTrade;
import hoop.ballshow.market.domain.BballTradeTimeoutEvent;
import hoop.ballshow.market.mapper.BballTradeTimeoutEventMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Calendar;
import java.util.Date;
import java.util.List;
import java.util.UUID;

/**
 * 超时事件 Outbox：与创建交易同事务落库，把 MQ 故障转化为可恢复的数据库状态。
 * 发送采用至少一次语义，重复投递由消费端业务 CAS 吸收。
 *
 * @author ballshow
 * @date 2026-08-08
 */
@Service
public class TradeTimeoutOutboxService
{
    private static final Logger log = LoggerFactory.getLogger(TradeTimeoutOutboxService.class);

    private static final int INITIAL_EVENT_VERSION = 1;

    /** Outbox 发送重试初始间隔（秒） */
    @Value("${trade.timeout.outbox-retry-initial-seconds:30}")
    private int retryInitialSeconds;

    /** Outbox 发送重试最大间隔（秒） */
    @Value("${trade.timeout.outbox-retry-max-seconds:600}")
    private int retryMaxSeconds;

    /** 重试超过该次数转 MANUAL */
    @Value("${trade.timeout.manual-threshold:10}")
    private int manualThreshold;

    @Autowired
    private BballTradeTimeoutEventMapper eventMapper;

    /**
     * 在创建交易的本地事务内写入唯一事件；唯一约束 (trade_id, event_version) 防重复
     */
    public BballTradeTimeoutEvent createForTrade(BballShoeTrade trade)
    {
        BballTradeTimeoutEvent event = new BballTradeTimeoutEvent();
        event.setEventId(UUID.randomUUID().toString().replace("-", ""));
        event.setEventVersion(INITIAL_EVENT_VERSION);
        event.setTradeId(trade.getTradeId());
        event.setOrderNo(trade.getOrderNo());
        event.setShoeId(trade.getShoeId());
        event.setExpireTime(trade.getExpireTime());
        event.setSendStatus(BballTradeTimeoutEvent.SEND_STATUS_PENDING);
        event.setRetryCount(0);
        eventMapper.insertEvent(event);
        return event;
    }

    /**
     * 对账补建：历史交易缺失事件时使用；已存在则返回 null
     */
    public BballTradeTimeoutEvent createIfAbsent(BballShoeTrade trade)
    {
        BballTradeTimeoutEvent existing =
            eventMapper.selectByTradeIdAndVersion(trade.getTradeId(), INITIAL_EVENT_VERSION);
        if (existing != null)
        {
            return null;
        }
        try
        {
            return createForTrade(trade);
        }
        catch (org.springframework.dao.DuplicateKeyException e)
        {
            return null;
        }
    }

    public List<BballTradeTimeoutEvent> listPending(int limit)
    {
        return eventMapper.selectPendingEvents(new Date(), limit);
    }

    public void markSent(String eventId)
    {
        eventMapper.markSent(eventId, new Date());
    }

    /**
     * 记录发送失败；超过阈值转 MANUAL 等待对账或人工恢复
     */
    public void markSendFailed(BballTradeTimeoutEvent event, String error)
    {
        String truncated = truncate(error);
        int nextRetryCount = (event.getRetryCount() == null ? 0 : event.getRetryCount()) + 1;
        if (nextRetryCount >= manualThreshold)
        {
            eventMapper.markManual(event.getEventId(), truncated);
            log.error("超时事件发送转人工 eventId={} tradeId={} orderNo={} retry={}",
                event.getEventId(), event.getTradeId(), event.getOrderNo(), nextRetryCount);
            return;
        }
        eventMapper.markSendFailed(event.getEventId(), truncated, nextRetryTime(nextRetryCount));
        log.warn("超时事件发送失败待重试 eventId={} tradeId={} retry={} error={}",
            event.getEventId(), event.getTradeId(), nextRetryCount, truncated);
    }

    public List<Long> listExpiredTradeIdsWithoutEvent(int limit)
    {
        return eventMapper.selectExpiredTradeIdsWithoutEvent(new Date(), limit);
    }

    /** 指数退避：initial * 2^(n-1)，封顶 max */
    private Date nextRetryTime(int retryCount)
    {
        long delaySeconds = (long) retryInitialSeconds << Math.min(retryCount - 1, 20);
        delaySeconds = Math.min(delaySeconds, retryMaxSeconds);
        Calendar cal = Calendar.getInstance();
        cal.add(Calendar.SECOND, (int) delaySeconds);
        return cal.getTime();
    }

    private String truncate(String message)
    {
        if (message == null)
        {
            return "unknown";
        }
        return message.length() > 480 ? message.substring(0, 480) : message;
    }
}
