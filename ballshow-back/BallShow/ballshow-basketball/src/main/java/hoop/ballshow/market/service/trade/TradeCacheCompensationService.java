package hoop.ballshow.market.service.trade;

import hoop.ballshow.common.core.redis.RedisCache;
import hoop.ballshow.market.domain.BballTradeCompensation;
import hoop.ballshow.market.mapper.BballTradeCompensationMapper;
import hoop.ballshow.market.service.support.MarketCacheKeys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Calendar;
import java.util.Date;
import java.util.List;

/**
 * 缓存失效补偿：只做删除，天然幂等，可安全重复执行。
 * 核心关单事务不依赖 Redis 成功，失败任务由定时重试恢复。
 *
 * @author ballshow
 * @date 2026-08-08
 */
@Service
public class TradeCacheCompensationService
{
    private static final Logger log = LoggerFactory.getLogger(TradeCacheCompensationService.class);

    private static final int BATCH_LIMIT = 50;

    @Autowired
    private BballTradeCompensationMapper compensationMapper;

    @Autowired
    private RedisCache redisCache;

    /** 补偿重试初始间隔（秒） */
    @Value("${trade.timeout.compensation-retry-initial-seconds:30}")
    private int retryInitialSeconds;

    /** 补偿重试最大间隔（秒） */
    @Value("${trade.timeout.compensation-retry-max-seconds:600}")
    private int retryMaxSeconds;

    /** 重试超过该次数转 MANUAL */
    @Value("${trade.timeout.manual-threshold:10}")
    private int manualThreshold;

    /**
     * 在关单事务内登记补偿任务；唯一约束 (source_event_id, compensation_type) 防重复
     */
    public void registerEviction(String sourceEventId, Long tradeId, Long shoeId)
    {
        BballTradeCompensation compensation = new BballTradeCompensation();
        compensation.setSourceEventId(sourceEventId);
        compensation.setTradeId(tradeId);
        compensation.setShoeId(shoeId);
        compensation.setCompensationType(BballTradeCompensation.TYPE_EVICT_TRADE_CACHE);
        compensation.setStatus(BballTradeCompensation.STATUS_PENDING);
        compensation.setRetryCount(0);
        try
        {
            compensationMapper.insertCompensation(compensation);
        }
        catch (org.springframework.dao.DuplicateKeyException e)
        {
            log.info("补偿任务已存在 sourceEventId={} type=EVICT_TRADE_CACHE", sourceEventId);
        }
    }

    /**
     * 事务提交后立即尝试一次快路径补偿；失败不抛出，留给定时任务
     */
    public void tryEvictQuietly(Long compensationHintTradeId, Long shoeId)
    {
        try
        {
            evictCaches(shoeId);
        }
        catch (Exception e)
        {
            log.warn("关单缓存快路径失效失败 tradeId={} shoeId={}，等待补偿任务重试: {}",
                compensationHintTradeId, shoeId, e.getMessage());
        }
    }

    /**
     * 重试所有到期的 PENDING 补偿任务，返回成功条数
     */
    public int retryPendingCompensations()
    {
        List<BballTradeCompensation> pendings =
            compensationMapper.selectPendingCompensations(new Date(), BATCH_LIMIT);
        int success = 0;
        for (BballTradeCompensation item : pendings)
        {
            try
            {
                evictCaches(item.getShoeId());
                compensationMapper.markSuccess(item.getCompensationId());
                success++;
            }
            catch (Exception e)
            {
                handleFailure(item, e);
            }
        }
        return success;
    }

    private void evictCaches(Long shoeId)
    {
        if (shoeId == null)
        {
            return;
        }
        redisCache.deleteObject(MarketCacheKeys.stockKey(shoeId));
        redisCache.deleteObject(MarketCacheKeys.shoeCacheKey(shoeId));
    }

    private void handleFailure(BballTradeCompensation item, Exception e)
    {
        String error = truncate(e.getMessage());
        int nextRetryCount = (item.getRetryCount() == null ? 0 : item.getRetryCount()) + 1;
        if (nextRetryCount >= manualThreshold)
        {
            compensationMapper.markManual(item.getCompensationId(), error);
            log.error("缓存补偿转人工 compensationId={} tradeId={} shoeId={} retry={}",
                item.getCompensationId(), item.getTradeId(), item.getShoeId(), nextRetryCount);
            return;
        }
        compensationMapper.markFailed(item.getCompensationId(), error, nextRetryTime(nextRetryCount));
        log.warn("缓存补偿失败待重试 compensationId={} tradeId={} shoeId={} retry={} error={}",
            item.getCompensationId(), item.getTradeId(), item.getShoeId(), nextRetryCount, error);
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
