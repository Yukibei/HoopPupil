package hoop.ballshow.market.service.impl;

import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.common.core.domain.model.LoginUser;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.market.domain.BballShoeTrade;
import hoop.ballshow.market.domain.BballTradeRefund;
import hoop.ballshow.market.mapper.BballShoeMapper;
import hoop.ballshow.market.mapper.BballShoeTradeMapper;
import hoop.ballshow.market.mapper.BballTradeRefundMapper;
import hoop.ballshow.payment.domain.BballOrder;
import hoop.ballshow.payment.mapper.BballOrderMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.util.Collections;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TradeRefundServiceImplTest
{
    @Mock
    private BballTradeRefundMapper refundMapper;

    @Mock
    private BballShoeTradeMapper tradeMapper;

    @Mock
    private BballOrderMapper orderMapper;

    @Mock
    private BballShoeMapper shoeMapper;

    @InjectMocks
    private TradeRefundServiceImpl service;

    @AfterEach
    void tearDown()
    {
        SecurityContextHolder.clearContext();
    }

    @Test
    void applyRefund_shouldCreatePendingRefundForPaidTrade()
    {
        setLoginUser(100L, "buyer");

        BballShoeTrade trade = new BballShoeTrade();
        trade.setTradeId(11L);
        trade.setBuyerId(100L);
        trade.setSellerId(200L);
        trade.setOrderNo("BS_REFUND_001");
        trade.setPrice(new BigDecimal("899.00"));
        trade.setStatus("1");
        when(tradeMapper.selectBballShoeTradeByTradeId(11L)).thenReturn(trade);
        when(refundMapper.selectLatestByTradeId(11L)).thenReturn(null);

        BballOrder order = new BballOrder();
        order.setOrderNo("BS_REFUND_001");
        order.setStatus(BballOrder.STATUS_PAID);
        when(orderMapper.selectByOrderNo("BS_REFUND_001")).thenReturn(order);

        when(refundMapper.insertRefund(any(BballTradeRefund.class))).thenAnswer(invocation -> {
            BballTradeRefund refund = invocation.getArgument(0);
            refund.setRefundId(9L);
            return 1;
        });

        BballTradeRefund refund = new BballTradeRefund();
        refund.setTradeId(11L);
        refund.setReason("尺码不合适");

        int rows = service.applyRefund(refund);

        assertEquals(1, rows);
        assertEquals("0", refund.getStatus());
        assertEquals("BS_REFUND_001", refund.getOrderNo());
        assertEquals(100L, refund.getBuyerId());
        assertEquals(200L, refund.getSellerId());
        assertEquals(new BigDecimal("899.00"), refund.getAmount());

        ArgumentCaptor<BballTradeRefund> captor = ArgumentCaptor.forClass(BballTradeRefund.class);
        verify(refundMapper).insertRefund(captor.capture());
        assertEquals("尺码不合适", captor.getValue().getReason());
    }

    @Test
    void applyRefund_shouldRejectWhenPendingRefundAlreadyExists()
    {
        setLoginUser(100L, "buyer");

        BballShoeTrade trade = new BballShoeTrade();
        trade.setTradeId(11L);
        trade.setBuyerId(100L);
        trade.setSellerId(200L);
        trade.setOrderNo("BS_REFUND_001");
        trade.setPrice(new BigDecimal("899.00"));
        trade.setStatus("1");
        when(tradeMapper.selectBballShoeTradeByTradeId(11L)).thenReturn(trade);

        BballTradeRefund existing = new BballTradeRefund();
        existing.setRefundId(5L);
        existing.setStatus("0");
        when(refundMapper.selectLatestByTradeId(11L)).thenReturn(existing);

        BballTradeRefund refund = new BballTradeRefund();
        refund.setTradeId(11L);
        refund.setReason("重复申请");

        assertThrows(ServiceException.class, () -> service.applyRefund(refund));
        verify(refundMapper, never()).insertRefund(any(BballTradeRefund.class));
    }

    @Test
    void auditRefund_shouldApproveAndSyncTradeOrderAndShoe()
    {
        setLoginUser(200L, "seller");

        BballTradeRefund refund = new BballTradeRefund();
        refund.setRefundId(9L);
        refund.setTradeId(11L);
        refund.setOrderNo("BS_REFUND_001");
        refund.setBuyerId(100L);
        refund.setSellerId(200L);
        refund.setStatus("0");
        when(refundMapper.selectByRefundId(9L)).thenReturn(refund);

        BballShoeTrade trade = new BballShoeTrade();
        trade.setTradeId(11L);
        trade.setShoeId(88L);
        trade.setStatus("1");
        when(tradeMapper.selectBballShoeTradeByTradeId(11L)).thenReturn(trade);

        when(refundMapper.approveRefund(9L, "同意退款", "seller")).thenReturn(1);
        when(orderMapper.updateStatus("BS_REFUND_001", BballOrder.STATUS_PAID, BballOrder.STATUS_REFUNDED)).thenReturn(1);
        when(tradeMapper.updateTradeStatusCas(11L, "1", "4", "seller", null)).thenReturn(1);
        when(refundMapper.completeRefund(9L, "seller")).thenReturn(1);

        int rows = service.auditRefund(9L, "approve", "同意退款");

        assertEquals(1, rows);
        verify(refundMapper).approveRefund(9L, "同意退款", "seller");
        verify(orderMapper).updateStatus("BS_REFUND_001", BballOrder.STATUS_PAID, BballOrder.STATUS_REFUNDED);
        verify(tradeMapper).updateTradeStatusCas(11L, "1", "4", "seller", null);
        verify(shoeMapper).releaseShoeForTrade(88L);
        verify(refundMapper).completeRefund(9L, "seller");
    }

    @Test
    void auditRefund_shouldRejectPendingRefund()
    {
        setLoginUser(200L, "seller");

        BballTradeRefund refund = new BballTradeRefund();
        refund.setRefundId(10L);
        refund.setTradeId(12L);
        refund.setSellerId(200L);
        refund.setStatus("0");
        when(refundMapper.selectByRefundId(10L)).thenReturn(refund);
        when(refundMapper.rejectRefund(10L, "不符合退款条件", "seller")).thenReturn(1);

        int rows = service.auditRefund(10L, "reject", "不符合退款条件");

        assertEquals(1, rows);
        verify(refundMapper).rejectRefund(10L, "不符合退款条件", "seller");
        verify(orderMapper, never()).updateStatus(any(), any(), any());
        verify(tradeMapper, never()).updateTradeStatusCas(any(), any(), any(), any(), any());
    }

    private void setLoginUser(Long userId, String username)
    {
        SysUser user = new SysUser();
        user.setUserId(userId);
        user.setUserName(username);
        LoginUser loginUser = new LoginUser(userId, 1L, user, Collections.emptySet());
        UsernamePasswordAuthenticationToken authentication =
            new UsernamePasswordAuthenticationToken(loginUser, null, loginUser.getAuthorities());
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }
}
