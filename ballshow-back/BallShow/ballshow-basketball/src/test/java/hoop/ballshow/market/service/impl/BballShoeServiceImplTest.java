package hoop.ballshow.market.service.impl;

import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.common.core.domain.model.LoginUser;
import hoop.ballshow.common.core.redis.RedisCache;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.market.domain.BballShoe;
import hoop.ballshow.market.domain.BballShoeTrade;
import hoop.ballshow.market.mapper.BballShoeMapper;
import hoop.ballshow.market.mapper.BballShoeTradeMapper;
import hoop.ballshow.market.service.ITradePaymentService;
import hoop.ballshow.market.service.support.TradeNotificationService;
import hoop.ballshow.payment.domain.BballOrder;
import hoop.ballshow.payment.service.IOrderService;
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
import java.util.Date;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BballShoeServiceImplTest
{
    @Mock
    private BballShoeMapper bballShoeMapper;

    @Mock
    private BballShoeTradeMapper bballShoeTradeMapper;

    @Mock
    private IOrderService orderService;

    @Mock
    private ITradePaymentService tradePaymentService;

    @Mock
    private RedisCache redisCache;

    @Mock
    private TradeNotificationService tradeNotificationService;

    @InjectMocks
    private BballShoeServiceImpl service;

    @AfterEach
    void tearDown()
    {
        SecurityContextHolder.clearContext();
    }

    @Test
    void createTrade_shouldCreateOrderAndPersistOrderMetadata()
    {
        setLoginUser(100L, "buyer");

        BballShoe shoe = new BballShoe();
        shoe.setShoeId(1L);
        shoe.setSellerId(200L);
        shoe.setShoeName("Kobe 6");
        shoe.setPrice(new BigDecimal("899.00"));
        shoe.setStatus("0");
        shoe.setStock(1);
        when(bballShoeMapper.selectBballShoeByShoeId(1L)).thenReturn(shoe);
        when(redisCache.decrement("market:stock:1")).thenReturn(0L);
        when(bballShoeMapper.lockShoeForTrade(1L)).thenReturn(1);

        BballOrder order = new BballOrder();
        order.setOrderNo("BS202603170001");
        order.setExpireTime(new Date());
        when(orderService.createOrder(eq(100L), eq(BballOrder.TYPE_SINGLE), eq("1"),
            eq("Kobe 6"), eq(new BigDecimal("899.00")), any(String.class))).thenReturn(order);

        when(bballShoeTradeMapper.insertBballShoeTrade(any(BballShoeTrade.class))).thenAnswer(invocation -> {
            BballShoeTrade trade = invocation.getArgument(0);
            trade.setTradeId(10L);
            return 1;
        });

        BballShoeTrade trade = new BballShoeTrade();
        trade.setShoeId(1L);
        trade.setAddress("上海市徐汇区");

        int rows = service.createTrade(trade);

        assertEquals(1, rows);
        assertEquals("BS202603170001", trade.getOrderNo());
        assertNotNull(trade.getExpireTime());
        assertEquals("0", trade.getStatus());

        ArgumentCaptor<BballShoeTrade> captor = ArgumentCaptor.forClass(BballShoeTrade.class);
        verify(bballShoeTradeMapper).insertBballShoeTrade(captor.capture());
        assertEquals("BS202603170001", captor.getValue().getOrderNo());
        verify(redisCache).setIfAbsent("market:stock:1", 1, 10, TimeUnit.MINUTES);
        verify(redisCache).decrement("market:stock:1");
        verify(redisCache, never()).increment("market:stock:1");
        verify(orderService).createOrder(eq(100L), eq(BballOrder.TYPE_SINGLE), eq("1"),
            eq("Kobe 6"), eq(new BigDecimal("899.00")), any(String.class));
    }

    @Test
    void createTrade_shouldRollbackRedisStockWhenOrderCreationFails()
    {
        setLoginUser(100L, "buyer");

        BballShoe shoe = new BballShoe();
        shoe.setShoeId(1L);
        shoe.setSellerId(200L);
        shoe.setShoeName("Kobe 6");
        shoe.setPrice(new BigDecimal("899.00"));
        shoe.setStatus("0");
        when(bballShoeMapper.selectBballShoeByShoeId(1L)).thenReturn(shoe);
        when(redisCache.decrement("market:stock:1")).thenReturn(0L);
        when(bballShoeMapper.lockShoeForTrade(1L)).thenReturn(1);
        when(orderService.createOrder(eq(100L), eq(BballOrder.TYPE_SINGLE), eq("1"),
            eq("Kobe 6"), eq(new BigDecimal("899.00")), any(String.class)))
            .thenThrow(new ServiceException("mock order failed"));

        assertThrows(ServiceException.class, () -> service.createTrade(newTrade()));

        verify(redisCache).increment("market:stock:1");
    }

    @Test
    void updateTradeStatus_ship_shouldPersistShipNo()
    {
        setLoginUser(200L, "seller");

        BballShoeTrade trade = new BballShoeTrade();
        trade.setTradeId(10L);
        trade.setShoeId(1L);
        trade.setSellerId(200L);
        trade.setBuyerId(100L);
        trade.setStatus("1");
        BballShoe shoe = new BballShoe();
        shoe.setShoeId(1L);
        shoe.setShoeName("Kobe 6");
        when(bballShoeTradeMapper.selectBballShoeTradeByTradeId(10L)).thenReturn(trade);
        when(bballShoeTradeMapper.updateTradeStatusCas(10L, "1", "2", "seller", "SF123456789"))
            .thenReturn(1);
        when(redisCache.getCacheObject("market:shoe:1")).thenReturn(null);
        when(bballShoeMapper.selectBballShoeByShoeId(1L)).thenReturn(shoe);

        int rows = service.updateTradeStatus(10L, "ship", "SF123456789");

        assertEquals(1, rows);
        verify(bballShoeTradeMapper).updateTradeStatusCas(10L, "1", "2", "seller", "SF123456789");
        verify(tradeNotificationService).notifyTradeStatusChange(trade, "ship", "Kobe 6");
    }

    @Test
    void updateTradeStatus_confirm_shouldNotifyAfterTradeCompleted()
    {
        setLoginUser(100L, "buyer");

        BballShoeTrade trade = new BballShoeTrade();
        trade.setTradeId(10L);
        trade.setShoeId(1L);
        trade.setSellerId(200L);
        trade.setBuyerId(100L);
        trade.setStatus("2");
        BballShoe shoe = new BballShoe();
        shoe.setShoeId(1L);
        shoe.setShoeName("Kobe 6");
        when(bballShoeTradeMapper.selectBballShoeTradeByTradeId(10L)).thenReturn(trade);
        when(bballShoeTradeMapper.updateTradeStatusCas(10L, "2", "3", "buyer", null)).thenReturn(1);
        when(redisCache.getCacheObject("market:shoe:1")).thenReturn(null);
        when(bballShoeMapper.selectBballShoeByShoeId(1L)).thenReturn(shoe);
        when(bballShoeMapper.updateBballShoe(any(BballShoe.class))).thenReturn(1);

        int rows = service.updateTradeStatus(10L, "confirm");

        assertEquals(1, rows);
        verify(tradeNotificationService).notifyTradeStatusChange(trade, "confirm", "Kobe 6");
    }

    @Test
    void updateTradeStatus_cancel_shouldRestoreRedisStockWhenTradeReleased()
    {
        setLoginUser(100L, "buyer");

        BballShoeTrade trade = new BballShoeTrade();
        trade.setTradeId(10L);
        trade.setShoeId(1L);
        trade.setSellerId(200L);
        trade.setBuyerId(100L);
        trade.setStatus("0");
        trade.setOrderNo("BS202603170001");
        BballShoe shoe = new BballShoe();
        shoe.setShoeId(1L);
        shoe.setShoeName("Kobe 6");
        when(bballShoeTradeMapper.selectBballShoeTradeByTradeId(10L)).thenReturn(trade);
        when(bballShoeTradeMapper.updateTradeStatusCas(10L, "0", "4", "buyer", null)).thenReturn(1);
        when(redisCache.getCacheObject("market:shoe:1")).thenReturn(null);
        when(bballShoeMapper.selectBballShoeByShoeId(1L)).thenReturn(shoe);

        int rows = service.updateTradeStatus(10L, "cancel");

        assertEquals(1, rows);
        verify(orderService).closeOrder("BS202603170001", 100L);
        verify(bballShoeMapper).releaseShoeForTrade(1L);
        verify(redisCache).increment("market:stock:1");
        verify(tradeNotificationService).notifyTradeStatusChange(trade, "cancel", "Kobe 6");
    }

    @Test
    void selectBballShoeByShoeId_shouldReturnCachedValueBeforeQueryingMapper()
    {
        BballShoe cached = new BballShoe();
        cached.setShoeId(1L);
        cached.setShoeName("Cached Kobe");
        when(redisCache.getCacheObject("market:shoe:1")).thenReturn(cached);

        BballShoe result = service.selectBballShoeByShoeId(1L);

        assertEquals("Cached Kobe", result.getShoeName());
        verify(redisCache).getCacheObject("market:shoe:1");
    }

    @Test
    void selectBballShoeByShoeId_shouldCacheMapperResultOnMiss()
    {
        BballShoe shoe = new BballShoe();
        shoe.setShoeId(1L);
        shoe.setShoeName("Kobe 6");
        when(redisCache.getCacheObject("market:shoe:1")).thenReturn(null);
        when(bballShoeMapper.selectBballShoeByShoeId(1L)).thenReturn(shoe);

        service.selectBballShoeByShoeId(1L);

        verify(redisCache).setCacheObject("market:shoe:1", shoe, 10, TimeUnit.MINUTES);
    }

    @Test
    void updateBballShoe_shouldEvictDetailCacheWhenUpdateSucceeds()
    {
        setLoginUser(200L, "seller");
        BballShoe shoe = new BballShoe();
        shoe.setShoeId(8L);
        when(bballShoeMapper.updateBballShoe(shoe)).thenReturn(1);

        int rows = service.updateBballShoe(shoe);

        assertEquals(1, rows);
        verify(redisCache).deleteObject("market:shoe:8");
    }

    @Test
    void deleteBballShoeByShoeIds_shouldEvictEveryDetailCacheWhenDeleteSucceeds()
    {
        Long[] shoeIds = { 3L, 4L };
        when(bballShoeMapper.deleteBballShoeByShoeIds(shoeIds)).thenReturn(2);

        int rows = service.deleteBballShoeByShoeIds(shoeIds);

        assertEquals(2, rows);
        verify(redisCache).deleteObject("market:shoe:3");
        verify(redisCache).deleteObject("market:shoe:4");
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

    private BballShoeTrade newTrade()
    {
        BballShoeTrade trade = new BballShoeTrade();
        trade.setShoeId(1L);
        trade.setAddress("上海市徐汇区");
        return trade;
    }
}
