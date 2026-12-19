package hoop.ballshow.mq;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

import javax.annotation.PostConstruct;

/**
 * 交易超时 MQ 配置。
 * 为什么在启动时校验：Redis 库存 TTL 必须大于订单超时时间，
 * 否则库存 key 会在订单存活期内过期，配置错误应尽早暴露而不是运行期出现库存漂移。
 *
 * @author ballshow
 * @date 2026-08-08
 */
@Configuration
public class TradeTimeoutMqConfig
{
    /** RocketMQ 4.x 固定延迟级别对应秒数（level 1 起）：1s 5s 10s 30s 1m 2m ... 2h */
    private static final long[] DELAY_LEVEL_SECONDS = {
        1, 5, 10, 30, 60, 120, 180, 240, 300, 360,
        420, 480, 540, 600, 1200, 1800, 3600, 7200
    };

    @Value("${trade.timeout.topic:ballshow-trade-timeout}")
    private String topic;

    @Value("${trade.timeout.consumer-group:ballshow-trade-timeout-close}")
    private String consumerGroup;

    /** 30 分钟对应 RocketMQ 延迟级别 16 */
    @Value("${trade.timeout.delay-level:16}")
    private int defaultDelayLevel;

    @Value("${trade.timeout.order-expire-minutes:30}")
    private int orderExpireMinutes;

    @Value("${trade.timeout.stock-ttl-minutes:40}")
    private int stockTtlMinutes;

    @PostConstruct
    public void validate()
    {
        if (stockTtlMinutes <= orderExpireMinutes)
        {
            throw new IllegalStateException(String.format(
                "配置错误：trade.timeout.stock-ttl-minutes(%d) 必须大于 trade.timeout.order-expire-minutes(%d)",
                stockTtlMinutes, orderExpireMinutes));
        }
        if (defaultDelayLevel < 1 || defaultDelayLevel > DELAY_LEVEL_SECONDS.length)
        {
            throw new IllegalStateException("配置错误：trade.timeout.delay-level 必须在 1-18 之间");
        }
    }

    /**
     * 选择不早于剩余时间的延迟级别；固定级别允许略晚到达，绝不允许提前
     */
    public int chooseDelayLevelNotEarlierThan(long remainSeconds)
    {
        for (int i = 0; i < DELAY_LEVEL_SECONDS.length; i++)
        {
            if (DELAY_LEVEL_SECONDS[i] >= remainSeconds)
            {
                return i + 1;
            }
        }
        return DELAY_LEVEL_SECONDS.length;
    }

    public String getTopic()
    {
        return topic;
    }

    public String getConsumerGroup()
    {
        return consumerGroup;
    }

    public int getDefaultDelayLevel()
    {
        return defaultDelayLevel;
    }

    public int getOrderExpireMinutes()
    {
        return orderExpireMinutes;
    }
}
