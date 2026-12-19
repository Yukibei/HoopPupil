package hoop.ballshow.market.service.impl;

import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.market.domain.BballShoeTrade;
import hoop.ballshow.market.domain.BballTradeRefund;
import hoop.ballshow.market.mapper.BballShoeMapper;
import hoop.ballshow.market.mapper.BballShoeTradeMapper;
import hoop.ballshow.market.mapper.BballTradeRefundMapper;
import hoop.ballshow.market.service.ITradeRefundService;
import hoop.ballshow.payment.domain.BballOrder;
import hoop.ballshow.payment.mapper.BballOrderMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TradeRefundServiceImpl implements ITradeRefundService
{
    @Autowired
    private BballTradeRefundMapper refundMapper;

    @Autowired
    private BballShoeTradeMapper tradeMapper;

    @Autowired
    private BballOrderMapper orderMapper;

    @Autowired
    private BballShoeMapper shoeMapper;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int applyRefund(BballTradeRefund refund)
    {
        if (refund == null || refund.getTradeId() == null)
        {
            throw new ServiceException("交易ID不能为空");
        }

        BballShoeTrade trade = getTrade(refund.getTradeId());
        Long currentUserId = SecurityUtils.getUserId();
        if (!currentUserId.equals(trade.getBuyerId()))
        {
            throw new ServiceException("只有买家可以申请退款");
        }
        if (!"1".equals(trade.getStatus()))
        {
            throw new ServiceException("当前仅支持已付款未发货订单退款");
        }

        BballTradeRefund latestRefund = refundMapper.selectLatestByTradeId(trade.getTradeId());
        if (latestRefund != null && isActiveRefund(latestRefund.getStatus()))
        {
            throw new ServiceException("当前交易已存在退款申请，请勿重复提交");
        }

        BballOrder order = orderMapper.selectByOrderNo(trade.getOrderNo());
        if (order == null)
        {
            throw new ServiceException("关联订单不存在");
        }
        if (order.getStatus() == null || !Integer.valueOf(BballOrder.STATUS_PAID).equals(order.getStatus()))
        {
            throw new ServiceException("当前订单状态不支持退款");
        }

        refund.setOrderNo(trade.getOrderNo());
        refund.setBuyerId(trade.getBuyerId());
        refund.setSellerId(trade.getSellerId());
        refund.setAmount(trade.getPrice());
        refund.setStatus("0");
        refund.setReason(normalizeText(refund.getReason()));
        refund.setCreateBy(SecurityUtils.getUsername());
        refund.setCreateTime(DateUtils.getNowDate());
        return refundMapper.insertRefund(refund);
    }

    @Override
    public List<BballTradeRefund> selectMyRefundList(Long userId, Long tradeId)
    {
        return refundMapper.selectMyRefundList(userId, tradeId);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int auditRefund(Long refundId, String action, String auditRemark)
    {
        BballTradeRefund refund = getRefund(refundId);
        Long currentUserId = SecurityUtils.getUserId();
        if (!currentUserId.equals(refund.getSellerId()))
        {
            throw new ServiceException("只有卖家可以审核退款");
        }
        if (!"0".equals(refund.getStatus()))
        {
            throw new ServiceException("当前退款申请已处理");
        }

        String normalizedAction = normalizeAction(action);
        String normalizedRemark = normalizeText(auditRemark);
        String username = SecurityUtils.getUsername();

        if ("reject".equals(normalizedAction))
        {
            return refundMapper.rejectRefund(refundId, normalizedRemark, username);
        }

        BballShoeTrade trade = getTrade(refund.getTradeId());
        if (!"1".equals(trade.getStatus()))
        {
            throw new ServiceException("当前交易状态不支持退款通过");
        }

        if (refundMapper.approveRefund(refundId, normalizedRemark, username) <= 0)
        {
            throw new ServiceException("退款审核失败，请稍后重试");
        }
        if (orderMapper.updateStatus(refund.getOrderNo(), BballOrder.STATUS_PAID, BballOrder.STATUS_REFUNDED) <= 0)
        {
            throw new ServiceException("订单退款状态更新失败");
        }
        if (tradeMapper.updateTradeStatusCas(trade.getTradeId(), "1", "4", username, null) <= 0)
        {
            throw new ServiceException("交易退款状态更新失败");
        }

        shoeMapper.releaseShoeForTrade(trade.getShoeId());

        if (refundMapper.completeRefund(refundId, username) <= 0)
        {
            throw new ServiceException("退款完成状态回写失败");
        }
        return 1;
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

    private BballTradeRefund getRefund(Long refundId)
    {
        BballTradeRefund refund = refundMapper.selectByRefundId(refundId);
        if (refund == null)
        {
            throw new ServiceException("退款申请不存在");
        }
        return refund;
    }

    private boolean isActiveRefund(String status)
    {
        return "0".equals(status) || "1".equals(status) || "3".equals(status);
    }

    private String normalizeText(String text)
    {
        return text == null ? "" : text.trim();
    }

    private String normalizeAction(String action)
    {
        String normalized = action == null ? "" : action.trim().toLowerCase();
        if (!"approve".equals(normalized) && !"reject".equals(normalized))
        {
            throw new ServiceException("不支持的退款审核动作: " + action);
        }
        return normalized;
    }
}
