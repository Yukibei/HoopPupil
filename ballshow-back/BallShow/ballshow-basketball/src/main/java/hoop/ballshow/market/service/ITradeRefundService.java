package hoop.ballshow.market.service;

import hoop.ballshow.market.domain.BballTradeRefund;

import java.util.List;

/**
 * 交易退款服务
 */
public interface ITradeRefundService
{
    int applyRefund(BballTradeRefund refund);

    List<BballTradeRefund> selectMyRefundList(Long userId, Long tradeId);

    int auditRefund(Long refundId, String action, String auditRemark);
}
