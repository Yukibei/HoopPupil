package hoop.ballshow.payment.service.impl;

import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.payment.domain.BballOrder;
import hoop.ballshow.payment.service.IOrderService;
import hoop.ballshow.system.service.ISysUserService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Date;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class VipMemberServiceImplTest
{
    @Mock
    private ISysUserService userService;

    @Mock
    private IOrderService orderService;

    @InjectMocks
    private VipMemberServiceImpl service;

    @Test
    void subscribe_shouldCreateMockOrderAndExtendVipExpiry()
    {
        SysUser user = new SysUser();
        user.setUserId(7L);
        user.setVipLevel(1);
        user.setVipExpireTime(new Date(System.currentTimeMillis() + 86400000L));
        Date originalExpireTime = user.getVipExpireTime();
        when(userService.selectUserById(7L)).thenReturn(user);

        BballOrder order = new BballOrder();
        order.setOrderNo("BSVIP001");
        order.setAmount(new BigDecimal("79.90"));
        when(orderService.createOrder(eq(7L), eq(BballOrder.TYPE_SUBSCRIBE), eq("quarter"), eq("季卡会员"), eq(new BigDecimal("79.90")), eq("mock")))
            .thenReturn(order);
        when(orderService.handlePaySuccess(eq("BSVIP001"), any(String.class), eq(new BigDecimal("79.90"))))
            .thenReturn(true);

        Map<String, Object> result = service.subscribe(7L, "quarter", "mock");

        assertTrue(Boolean.TRUE.equals(result.get("paid")));
        Map<?, ?> status = (Map<?, ?>) result.get("status");
        assertEquals(2, status.get("vipLevel"));

        ArgumentCaptor<SysUser> captor = ArgumentCaptor.forClass(SysUser.class);
        verify(userService).updateUserProfile(captor.capture());
        assertEquals(2, captor.getValue().getVipLevel());
        assertTrue(captor.getValue().getVipExpireTime().after(originalExpireTime));
    }

    @Test
    void listPlans_shouldReturnThreeDefaultPlans()
    {
        assertEquals(3, service.listPlans().size());
        assertEquals("month", service.listPlans().get(0).get("code"));
    }
}
