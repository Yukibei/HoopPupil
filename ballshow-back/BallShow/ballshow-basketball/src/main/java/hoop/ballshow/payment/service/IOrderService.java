package hoop.ballshow.payment.service;

import java.util.List;
import hoop.ballshow.payment.domain.BballOrder;

/**
 * 订单服务接口
 *
 * @author yuki
 */
public interface IOrderService
{
    /** 创建订单，返回订单编号 */
    BballOrder createOrder(Long userId, String orderType, String productCode,
                           String productName, java.math.BigDecimal amount, String payChannel);

    /** 按订单号查询 */
    BballOrder getByOrderNo(String orderNo);

    /** 用户订单列表（分页由 Controller startPage 控制） */
    List<BballOrder> listByUser(BballOrder query);

    /** 用户主动关闭订单 */
    int closeOrder(String orderNo, Long userId);

    /** 支付成功回调处理（幂等） */
    boolean handlePaySuccess(String orderNo, String payTradeNo, java.math.BigDecimal payAmount);

    /** 定时关闭超时订单 */
    int closeExpiredOrders();
}
