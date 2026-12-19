package hoop.ballshow.market.service.support;

import hoop.ballshow.market.domain.BballShoeTrade;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.util.Map;

import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class TradeNotificationServiceTest
{
    @Mock
    private SimpMessagingTemplate messagingTemplate;

    @InjectMocks
    private TradeNotificationService service;

    @Test
    void notifyTradeStatusChange_pay_shouldPushToBuyerAndSeller()
    {
        BballShoeTrade trade = buildTrade();

        service.notifyTradeStatusChange(trade, "pay", "Kobe 6");

        verify(messagingTemplate).convertAndSendToUser(eq("100"), eq("/queue/notify"),
            argThat(payload -> hasPayload(payload, "您已成功支付")));
        verify(messagingTemplate).convertAndSendToUser(eq("200"), eq("/queue/notify"),
            argThat(payload -> hasPayload(payload, "买家已支付")));
    }

    @Test
    void notifyTradeStatusChange_ship_shouldOnlyPushToBuyer()
    {
        BballShoeTrade trade = buildTrade();

        service.notifyTradeStatusChange(trade, "ship", "Kobe 6");

        verify(messagingTemplate, times(1)).convertAndSendToUser(eq("100"), eq("/queue/notify"),
            argThat(payload -> hasPayload(payload, "已发货")));
    }

    private boolean hasPayload(Object payload, String contentPart)
    {
        if (!(payload instanceof Map))
        {
            return false;
        }
        Map<?, ?> data = (Map<?, ?>) payload;
        return "trade_status".equals(data.get("type"))
            && String.valueOf(data.get("content")).contains(contentPart)
            && String.valueOf(data.get("tradeId")).equals("10")
            && data.get("time") != null;
    }

    private BballShoeTrade buildTrade()
    {
        BballShoeTrade trade = new BballShoeTrade();
        trade.setTradeId(10L);
        trade.setBuyerId(100L);
        trade.setSellerId(200L);
        return trade;
    }
}
