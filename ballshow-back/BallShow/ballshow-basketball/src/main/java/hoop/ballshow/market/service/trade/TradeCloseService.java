package hoop.ballshow.market.service.trade;

import hoop.ballshow.market.domain.BballShoe;
import hoop.ballshow.market.domain.BballShoeTrade;
import hoop.ballshow.market.mapper.BballShoeMapper;
import hoop.ballshow.market.mapper.BballShoeTradeMapper;
import hoop.ballshow.market.service.support.TradeNotificationService;
import hoop.ballshow.payment.domain.BballOrder;
import hoop.ballshow.payment.mapper.BballOrderMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.Date;

/**
 * 统一交易关闭服务：手动取消与 MQ 超时取消共用同一状态流转。
 * CAS 顺序固定为订单 0→2 再交易 0→4，两步同事务，第二步失败整体回滚，
 * 避免跨表状态分裂并降低相反锁顺序死锁风险。
 *
 * @author ballshow
 * @date 2026-08-08
 */
@Service
public class TradeCloseService
{
    private static final Logger log = LoggerFactory.getLogger(TradeCloseService.class);

    @Autowired
    private BballShoeTradeMapper tradeMapper;

    @Autowired
    private BballShoeMapper shoeMapper;

    @Autowired
    private BballOrderMapper orderMapper;

    @Autowired
    private TransactionTemplate transactionTemplate;

    @Autowired
    private TradeCacheCompensationService cacheCompensationService;

    @Autowired
    private TradeNotificationService tradeNotificationService;

    public TradeCloseResult close(TradeCloseCommand command)
    {
        long startMs = System.currentTimeMillis();
        BballShoeTrade trade = tradeMapper.selectBballShoeTradeByTradeId(command.getTradeId());
        if (trade == null)
        {
            log.warn("关单目标交易不存在 tradeId={} sourceEventId={}", command.getTradeId(), command.getSourceEventId());
            return TradeCloseResult.ALREADY_FINAL;
        }
        if (!"0".equals(trade.getStatus()))
        {
            return TradeCloseResult.ALREADY_FINAL;
        }

        Boolean closed = transactionTemplate.execute(status -> {
            if (trade.getOrderNo() != null)
            {
                int orderRows = orderMapper.updateStatus(trade.getOrderNo(),
                    BballOrder.STATUS_PENDING, BballOrder.STATUS_CLOSED);
                if (orderRows <= 0 && orderExistsInFinalConflict(trade.getOrderNo()))
                {
                    // 订单已支付等冲突状态：整体放弃，由交易状态复查决定语义
                    status.setRollbackOnly();
                    return Boolean.FALSE;
                }
            }
            int tradeRows = casTrade(command);
            if (tradeRows <= 0)
            {
                status.setRollbackOnly();
                return Boolean.FALSE;
            }
            shoeMapper.releaseShoeForTrade(trade.getShoeId());
            cacheCompensationService.registerEviction(command.getSourceEventId(),
                trade.getTradeId(), trade.getShoeId());
            return Boolean.TRUE;
        });

        if (Boolean.TRUE.equals(closed))
        {
            afterClosed(command, trade, startMs);
            return TradeCloseResult.CLOSED;
        }
        return evaluateMissedCas(command);
    }

    private int casTrade(TradeCloseCommand command)
    {
        // 超时关单必须附带数据库到期条件，早到消息不能提前关闭交易
        if (command.isTimeout())
        {
            return tradeMapper.updateTradeTimeoutCas(command.getTradeId(), command.getOperator());
        }
        return tradeMapper.updateTradeStatusCas(command.getTradeId(), "0", "4", command.getOperator(), null);
    }

    private boolean orderExistsInFinalConflict(String orderNo)
    {
        BballOrder order = orderMapper.selectByOrderNo(orderNo);
        // 订单缺失或已关闭视为幂等；已支付/已退款为冲突，必须放弃关单
        return order != null && order.getStatus() != null
            && order.getStatus() != BballOrder.STATUS_CLOSED;
    }

    private TradeCloseResult evaluateMissedCas(TradeCloseCommand command)
    {
        BballShoeTrade latest = tradeMapper.selectBballShoeTradeByTradeId(command.getTradeId());
        if (latest == null || !"0".equals(latest.getStatus()))
        {
            return TradeCloseResult.ALREADY_FINAL;
        }
        if (command.isTimeout() && latest.getExpireTime() != null
            && latest.getExpireTime().after(new Date()))
        {
            return TradeCloseResult.NOT_DUE;
        }
        // 仍待支付但 CAS 未命中：并发竞争或订单状态冲突，交给重试
        return TradeCloseResult.NOT_DUE;
    }

    private void afterClosed(TradeCloseCommand command, BballShoeTrade trade, long startMs)
    {
        cacheCompensationService.tryEvictQuietly(trade.getTradeId(), trade.getShoeId());
        try
        {
            tradeNotificationService.notifyTradeStatusChange(trade, "cancel", resolveShoeName(trade.getShoeId()));
        }
        catch (Exception e)
        {
            log.warn("关单通知发送失败 tradeId={}，不影响已完成的关单: {}", trade.getTradeId(), e.getMessage());
        }
        log.info("交易关闭完成 tradeId={} orderNo={} shoeId={} reason={} sourceEventId={} costMs={}",
            trade.getTradeId(), trade.getOrderNo(), trade.getShoeId(),
            command.getCloseReason(), command.getSourceEventId(), System.currentTimeMillis() - startMs);
    }

    private String resolveShoeName(Long shoeId)
    {
        if (shoeId == null)
        {
            return "未知商品";
        }
        BballShoe shoe = shoeMapper.selectBballShoeByShoeId(shoeId);
        return shoe != null && shoe.getShoeName() != null ? shoe.getShoeName() : "未知商品";
    }
}
