package hoop.ballshow.market.service.impl;

import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.market.domain.BballShoe;
import hoop.ballshow.market.domain.BballShoeTrade;
import hoop.ballshow.market.mapper.BballShoeMapper;
import hoop.ballshow.market.mapper.BballShoeTradeMapper;
import hoop.ballshow.market.service.ITradePaymentService;
import hoop.ballshow.market.service.support.TradeNotificationService;
import hoop.ballshow.payment.domain.BballOrder;
import hoop.ballshow.payment.mapper.BballOrderMapper;
import hoop.ballshow.payment.service.IOrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;

@Service
public class TradePaymentServiceImpl implements ITradePaymentService
{
    @Autowired
    private BballShoeTradeMapper tradeMapper;

    @Autowired
    private BballShoeMapper shoeMapper;

    @Autowired
    private IOrderService orderService;

    @Autowired
    private BballOrderMapper orderMapper;

    @Autowired
    private TradeNotificationService tradeNotificationService;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Map<String, Object> preparePayment(Long tradeId, String payChannel)
    {
        BballShoeTrade trade = getTrade(tradeId);
        Long currentUserId = SecurityUtils.getUserId();
        if (!currentUserId.equals(trade.getBuyerId()))
        {
            throw new ServiceException("只有买家可以发起支付");
        }
        if (!"0".equals(trade.getStatus()))
        {
            throw new ServiceException("当前交易状态不支持付款");
        }
        BballOrder order = getOrder(trade.getOrderNo());
        String channel = normalizeChannel(payChannel);

        BballOrder orderUpdate = new BballOrder();
        orderUpdate.setOrderId(order.getOrderId());
        orderUpdate.setPayChannel(channel);
        orderMapper.updateOrder(orderUpdate);

        BballShoeTrade tradeUpdate = new BballShoeTrade();
        tradeUpdate.setTradeId(trade.getTradeId());
        tradeUpdate.setPayChannel(channel);
        tradeUpdate.setUpdateBy(SecurityUtils.getUsername());
        tradeUpdate.setUpdateTime(DateUtils.getNowDate());
        tradeMapper.updateBballShoeTrade(tradeUpdate);

        if ("mock".equals(channel))
        {
            boolean paid = handlePayCallback(order.getOrderNo(),
                "MOCK_" + System.currentTimeMillis(), order.getAmount());
            BballShoeTrade latestTrade = getTrade(tradeId);
            BballOrder latestOrder = getOrder(order.getOrderNo());
            Map<String, Object> data = buildPayStatus(latestTrade, latestOrder);
            data.put("payChannel", channel);
            data.put("paid", paid);
            data.put("message", paid ? "模拟支付成功" : "模拟支付失败");
            return data;
        }

        Map<String, Object> data = buildPayStatus(trade, order);
        data.put("payChannel", channel);

        if ("alipay".equals(channel))
        {
            data.put("paid", false);
            data.put("message", "当前环境未接入支付宝网关，请使用模拟支付或回调接口联调");
            return data;
        }

        data.put("paid", false);
        data.put("message", "请线下转账后由卖家确认，当前版本仅完成订单桥接");
        return data;
    }

    @Override
    public Map<String, Object> queryPayStatus(Long tradeId)
    {
        BballShoeTrade trade = getTrade(tradeId);
        BballOrder order = getOrder(trade.getOrderNo());
        return buildPayStatus(trade, order);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean handlePayCallback(String orderNo, String payTradeNo, BigDecimal payAmount)
    {
        boolean ok = orderService.handlePaySuccess(orderNo, payTradeNo, payAmount);
        if (!ok)
        {
            return false;
        }

        BballShoeTrade trade = tradeMapper.selectByOrderNo(orderNo);
        if (trade == null)
        {
            return true;
        }

        BballOrder order = orderService.getByOrderNo(orderNo);
        BballShoeTrade update = new BballShoeTrade();
        update.setTradeId(trade.getTradeId());
        update.setPayChannel(order != null ? order.getPayChannel() : trade.getPayChannel());
        update.setPayTime(DateUtils.getNowDate());
        update.setUpdateBy("payment-callback");
        update.setUpdateTime(DateUtils.getNowDate());
        int rows = tradeMapper.updateTradeAfterPay(update);
        if (rows > 0)
        {
            tradeNotificationService.notifyTradeStatusChange(trade, "pay", getShoeName(trade.getShoeId()));
            return true;
        }
        return !"0".equals(trade.getStatus());
    }

    private BballShoeTrade getTrade(Long tradeId)
    {
        BballShoeTrade trade = tradeMapper.selectBballShoeTradeByTradeId(tradeId);
        if (trade == null)
        {
            throw new ServiceException("交易不存在");
        }
        return trade;
    }

    private BballOrder getOrder(String orderNo)
    {
        BballOrder order = orderService.getByOrderNo(orderNo);
        if (order == null)
        {
            throw new ServiceException("订单不存在");
        }
        return order;
    }

    private Map<String, Object> buildPayStatus(BballShoeTrade trade, BballOrder order)
    {
        Map<String, Object> data = new HashMap<String, Object>();
        data.put("tradeId", trade.getTradeId());
        data.put("orderNo", trade.getOrderNo());
        data.put("tradeStatus", trade.getStatus());
        data.put("orderStatus", order.getStatus());
        data.put("payChannel", trade.getPayChannel() != null ? trade.getPayChannel() : order.getPayChannel());
        data.put("payTime", trade.getPayTime() != null ? trade.getPayTime() : order.getPayTime());
        data.put("expireTime", trade.getExpireTime() != null ? trade.getExpireTime() : order.getExpireTime());
        data.put("amount", order.getAmount());
        data.put("address", trade.getAddress());
        data.put("paid", Integer.valueOf(BballOrder.STATUS_PAID).equals(order.getStatus()) || "1".equals(trade.getStatus()));
        return data;
    }

    private String normalizeChannel(String payChannel)
    {
        if (payChannel == null || payChannel.trim().isEmpty())
        {
            return "mock";
        }
        return payChannel.trim().toLowerCase();
    }

    private String getShoeName(Long shoeId)
    {
        if (shoeId == null)
        {
            return "未知商品";
        }
        BballShoe shoe = shoeMapper.selectBballShoeByShoeId(shoeId);
        return shoe != null && shoe.getShoeName() != null ? shoe.getShoeName() : "未知商品";
    }
}
