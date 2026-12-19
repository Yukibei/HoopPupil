package hoop.ballshow.market.mapper;

import hoop.ballshow.market.domain.BballTradeTimeoutEvent;
import org.apache.ibatis.annotations.Param;

import java.util.Date;
import java.util.List;

/**
 * 交易超时事件 Outbox Mapper
 *
 * @author ballshow
 * @date 2026-08-08
 */
public interface BballTradeTimeoutEventMapper
{
    int insertEvent(BballTradeTimeoutEvent event);

    BballTradeTimeoutEvent selectByEventId(@Param("eventId") String eventId);

    BballTradeTimeoutEvent selectByTradeIdAndVersion(@Param("tradeId") Long tradeId,
                                                     @Param("eventVersion") Integer eventVersion);

    /** 查询到达重试时间的待发送事件 */
    List<BballTradeTimeoutEvent> selectPendingEvents(@Param("now") Date now, @Param("limit") int limit);

    int markSent(@Param("eventId") String eventId, @Param("sentTime") Date sentTime);

    int markSendFailed(@Param("eventId") String eventId,
                       @Param("lastError") String lastError,
                       @Param("nextRetryTime") Date nextRetryTime);

    int markManual(@Param("eventId") String eventId, @Param("lastError") String lastError);

    /** 对账：已过期待支付但缺少 Outbox 事件的交易 ID 列表 */
    List<Long> selectExpiredTradeIdsWithoutEvent(@Param("now") Date now, @Param("limit") int limit);
}
