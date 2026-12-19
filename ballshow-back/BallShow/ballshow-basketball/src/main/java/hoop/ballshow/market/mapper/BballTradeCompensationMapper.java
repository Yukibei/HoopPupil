package hoop.ballshow.market.mapper;

import hoop.ballshow.market.domain.BballTradeCompensation;
import org.apache.ibatis.annotations.Param;

import java.util.Date;
import java.util.List;

/**
 * 交易缓存补偿任务 Mapper
 *
 * @author ballshow
 * @date 2026-08-08
 */
public interface BballTradeCompensationMapper
{
    int insertCompensation(BballTradeCompensation compensation);

    List<BballTradeCompensation> selectPendingCompensations(@Param("now") Date now, @Param("limit") int limit);

    int markSuccess(@Param("compensationId") Long compensationId);

    int markFailed(@Param("compensationId") Long compensationId,
                   @Param("lastError") String lastError,
                   @Param("nextRetryTime") Date nextRetryTime);

    int markManual(@Param("compensationId") Long compensationId, @Param("lastError") String lastError);
}
