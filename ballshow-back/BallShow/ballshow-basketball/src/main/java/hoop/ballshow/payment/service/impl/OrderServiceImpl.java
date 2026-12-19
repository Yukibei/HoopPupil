package hoop.ballshow.payment.service.impl;

import java.math.BigDecimal;
import java.util.Calendar;
import java.util.Date;
import java.util.List;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.payment.domain.BballOrder;
import hoop.ballshow.payment.exception.PaymentException;
import hoop.ballshow.payment.mapper.BballOrderMapper;
import hoop.ballshow.payment.service.ICreditService;
import hoop.ballshow.payment.service.IOrderService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 订单服务实现
 *
 * @author yuki
 */
@Service
public class OrderServiceImpl implements IOrderService
{
    private static final Logger log = LoggerFactory.getLogger(OrderServiceImpl.class);

    /**
     * 订单超时时间（分钟）。与 trade.timeout.order-expire-minutes 同源，
     * 保证订单到期时间、MQ 延迟级别、库存 key TTL 三者基于同一配置推导，
     * 避免各处硬编码后互相漂移。
     */
    @Value("${trade.timeout.order-expire-minutes:30}")
    private int orderExpireMinutes;

    @Autowired
    private BballOrderMapper orderMapper;

    @Autowired
    private ICreditService creditService;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public BballOrder createOrder(Long userId, String orderType, String productCode,
                                  String productName, BigDecimal amount, String payChannel)
    {
        BballOrder order = new BballOrder();
        order.setOrderNo(generateOrderNo(userId));
        order.setUserId(userId);
        order.setOrderType(orderType);
        order.setProductCode(productCode);
        order.setProductName(productName);
        order.setAmount(amount);
        order.setPayAmount(amount);
        order.setStatus(BballOrder.STATUS_PENDING);
        order.setPayChannel(payChannel);

        // 按配置的超时窗口过期（默认 30 分钟）
        Calendar cal = Calendar.getInstance();
        cal.add(Calendar.MINUTE, orderExpireMinutes);
        order.setExpireTime(cal.getTime());

        orderMapper.insertOrder(order);
        log.info("创建订单 orderNo={}, userId={}, amount={}", order.getOrderNo(), userId, amount);
        return order;
    }

    @Override
    public BballOrder getByOrderNo(String orderNo)
    {
        return orderMapper.selectByOrderNo(orderNo);
    }

    @Override
    public List<BballOrder> listByUser(BballOrder query)
    {
        return orderMapper.selectOrderList(query);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int closeOrder(String orderNo, Long userId)
    {
        BballOrder order = orderMapper.selectByOrderNo(orderNo);
        if (order == null) {
            throw PaymentException.orderNotFound(orderNo);
        }
        if (!order.getUserId().equals(userId)) {
            throw new PaymentException(403, "无权操作此订单");
        }
        if (order.getStatus() != BballOrder.STATUS_PENDING) {
            throw PaymentException.orderStatusInvalid(orderNo, order.getStatus(), BballOrder.STATUS_PENDING);
        }
        return orderMapper.updateStatus(orderNo, BballOrder.STATUS_PENDING, BballOrder.STATUS_CLOSED);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean handlePaySuccess(String orderNo, String payTradeNo, BigDecimal payAmount)
    {
        // CAS 更新状态：待支付→已支付（幂等）
        int rows = orderMapper.updateStatus(orderNo, BballOrder.STATUS_PENDING, BballOrder.STATUS_PAID);
        if (rows == 0) {
            log.warn("订单{}状态更新失败（可能已处理或已关闭）", orderNo);
            return false;
        }

        BballOrder order = orderMapper.selectByOrderNo(orderNo);
        order.setPayTradeNo(payTradeNo);
        order.setPayAmount(payAmount != null ? payAmount : order.getAmount());
        order.setPayTime(DateUtils.getNowDate());
        orderMapper.updateOrder(order);

        // 充值类订单：发放积分
        if (BballOrder.TYPE_RECHARGE.equals(order.getOrderType())) {
            int credits = payAmount.multiply(new BigDecimal("10")).intValue();
            creditService.charge(order.getUserId(), credits, "recharge", orderNo, "充值" + payAmount + "元");
            log.info("订单{}充值成功，发放{}积分", orderNo, credits);
        }

        log.info("订单{}支付成功，tradeNo={}", orderNo, payTradeNo);
        return true;
    }

    @Override
    public int closeExpiredOrders()
    {
        int count = orderMapper.closeExpiredOrders();
        if (count > 0) {
            log.info("自动关闭{}个超时订单", count);
        }
        return count;
    }

    /** 生成订单编号：时间戳 + 用户ID后4位 + 4位随机数 */
    private String generateOrderNo(Long userId)
    {
        String ts = String.valueOf(System.currentTimeMillis());
        String uid = String.format("%04d", userId % 10000);
        String rand = String.format("%04d", (int) (Math.random() * 10000));
        return "BS" + ts + uid + rand;
    }
}
