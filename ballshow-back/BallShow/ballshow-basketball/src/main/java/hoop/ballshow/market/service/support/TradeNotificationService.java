package hoop.ballshow.market.service.support;

import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.market.domain.BballShoeTrade;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Service
public class TradeNotificationService
{
    private static final Logger log = LoggerFactory.getLogger(TradeNotificationService.class);

    @Autowired(required = false)
    private SimpMessagingTemplate messagingTemplate;

    public void notifyTradeStatusChange(BballShoeTrade trade, String action, String shoeName)
    {
        if (trade == null || messagingTemplate == null)
        {
            return;
        }

        String resolvedShoeName = resolveShoeName(shoeName);
        String buyerContent = null;
        String sellerContent = null;

        switch (action)
        {
            case "pay":
                buyerContent = "您已成功支付「" + resolvedShoeName + "」的订单";
                sellerContent = "买家已支付「" + resolvedShoeName + "」的订单，请尽快发货";
                break;
            case "ship":
                buyerContent = "您购买的「" + resolvedShoeName + "」已发货，请注意查收";
                break;
            case "confirm":
                buyerContent = "您已确认收货「" + resolvedShoeName + "」，交易完成";
                sellerContent = "买家已确认收货「" + resolvedShoeName + "」，交易完成";
                break;
            case "cancel":
                buyerContent = "您已取消「" + resolvedShoeName + "」的交易";
                sellerContent = "买家取消了「" + resolvedShoeName + "」的交易";
                break;
            default:
                return;
        }

        if (buyerContent != null && trade.getBuyerId() != null)
        {
            pushNotification(trade.getBuyerId(), buyerContent, trade.getTradeId());
        }
        if (sellerContent != null && trade.getSellerId() != null)
        {
            pushNotification(trade.getSellerId(), sellerContent, trade.getTradeId());
        }
    }

    private void pushNotification(Long userId, String content, Long tradeId)
    {
        try
        {
            Map<String, Object> notification = new HashMap<String, Object>();
            notification.put("type", "trade_status");
            notification.put("title", "交易状态更新");
            notification.put("content", content);
            notification.put("tradeId", tradeId);
            notification.put("time", DateUtils.dateTimeNow());
            messagingTemplate.convertAndSendToUser(String.valueOf(userId), "/queue/notify", notification);
        }
        catch (Exception ex)
        {
            log.error("推送交易通知失败: userId={}, tradeId={}", userId, tradeId, ex);
        }
    }

    private String resolveShoeName(String shoeName)
    {
        if (shoeName == null || shoeName.trim().isEmpty())
        {
            return "未知商品";
        }
        return shoeName.trim();
    }
}
