package hoop.ballshow.market.service;

import java.math.BigDecimal;
import java.util.Map;

public interface ITradePaymentService
{
    /**
     * 发起交易支付
     */
    Map<String, Object> preparePayment(Long tradeId, String payChannel);

    /**
     * 查询支付状态
     */
    Map<String, Object> queryPayStatus(Long tradeId);

    /**
     * 处理支付成功回调
     */
    boolean handlePayCallback(String orderNo, String payTradeNo, BigDecimal payAmount);
}
