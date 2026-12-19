package hoop.ballshow.market.service.impl;

import hoop.ballshow.market.domain.BballShoe;
import hoop.ballshow.market.domain.BballShoeTrade;
import hoop.ballshow.market.mapper.BballShoeMapper;
import hoop.ballshow.market.mapper.BballShoeTradeMapper;
import hoop.ballshow.market.service.support.TradeNotificationService;
import hoop.ballshow.payment.domain.BballOrder;
import hoop.ballshow.payment.service.IOrderService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TradePaymentServiceImplTest
{
    @Mock
    private IOrderService orderService;

    @Mock
    private BballShoeTradeMapper tradeMapper;

    @Mock
    private BballShoeMapper shoeMapper;

    @Mock
    private TradeNotificationService tradeNotificationService;

    @InjectMocks
    private TradePaymentServiceImpl service;

    @Test
    void handlePayCallback_shouldSyncTradeAfterOrderIsPaidAndNotifyUsers()
    {
        BballShoeTrade trade = new BballShoeTrade();
        trade.setTradeId(10L);
        trade.setShoeId(1L);
        trade.setOrderNo("BS202603170001");
        trade.setStatus("0");
        BballShoe shoe = new BballShoe();
        shoe.setShoeId(1L);
        shoe.setShoeName("Kobe 6");
        BballOrder order = new BballOrder();
        order.setOrderNo("BS202603170001");
        order.setPayChannel("mock");
        when(orderService.handlePaySuccess("BS202603170001", "ALI_001", new BigDecimal("899.00"))).thenReturn(true);
        when(tradeMapper.selectByOrderNo("BS202603170001")).thenReturn(trade);
        when(orderService.getByOrderNo("BS202603170001")).thenReturn(order);
        when(tradeMapper.updateTradeAfterPay(any(BballShoeTrade.class))).thenReturn(1);
        when(shoeMapper.selectBballShoeByShoeId(1L)).thenReturn(shoe);

        boolean ok = service.handlePayCallback("BS202603170001", "ALI_001", new BigDecimal("899.00"));

        assertTrue(ok);
        verify(orderService).handlePaySuccess("BS202603170001", "ALI_001", new BigDecimal("899.00"));
        verify(tradeMapper).updateTradeAfterPay(any(BballShoeTrade.class));
        verify(tradeMapper).selectByOrderNo(eq("BS202603170001"));
        verify(tradeNotificationService).notifyTradeStatusChange(trade, "pay", "Kobe 6");
    }
}
