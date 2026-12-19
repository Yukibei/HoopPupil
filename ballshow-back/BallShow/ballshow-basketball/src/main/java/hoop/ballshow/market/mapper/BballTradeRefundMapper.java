package hoop.ballshow.market.mapper;

import hoop.ballshow.market.domain.BballTradeRefund;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/**
 * 交易退款 Mapper
 */
public interface BballTradeRefundMapper
{
    BballTradeRefund selectByRefundId(Long refundId);

    BballTradeRefund selectLatestByTradeId(Long tradeId);

    List<BballTradeRefund> selectMyRefundList(@Param("userId") Long userId, @Param("tradeId") Long tradeId);

    int insertRefund(BballTradeRefund refund);

    int approveRefund(@Param("refundId") Long refundId,
                      @Param("auditRemark") String auditRemark,
                      @Param("updateBy") String updateBy);

    int completeRefund(@Param("refundId") Long refundId,
                       @Param("updateBy") String updateBy);

    int rejectRefund(@Param("refundId") Long refundId,
                     @Param("auditRemark") String auditRemark,
                     @Param("updateBy") String updateBy);
}
