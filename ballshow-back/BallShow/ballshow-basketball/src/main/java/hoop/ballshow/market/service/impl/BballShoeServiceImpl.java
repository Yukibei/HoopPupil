package hoop.ballshow.market.service.impl;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import hoop.ballshow.common.core.redis.RedisCache;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.market.service.ITradePaymentService;
import hoop.ballshow.market.service.support.TradeNotificationService;
import hoop.ballshow.market.service.trade.TradeCloseCommand;
import hoop.ballshow.market.service.trade.TradeCloseResult;
import hoop.ballshow.market.service.trade.TradeCloseService;
import hoop.ballshow.market.service.trade.TradeTimeoutEventSender;
import hoop.ballshow.market.service.trade.TradeTimeoutOutboxService;
import hoop.ballshow.market.domain.BballTradeTimeoutEvent;
import hoop.ballshow.payment.domain.BballOrder;
import hoop.ballshow.payment.service.IOrderService;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import hoop.ballshow.market.mapper.BballShoeMapper;
import hoop.ballshow.market.mapper.BballShoeTradeMapper;
import hoop.ballshow.market.domain.BballShoe;
import hoop.ballshow.market.domain.BballShoeTrade;
import hoop.ballshow.market.service.IBballShoeService;

/**
 * 球鞋交易市场Service业务层处理
 *
 * @author ballshow
 * @date 2026-03-10
 */
@Service
public class BballShoeServiceImpl implements IBballShoeService
{
    private static final String SHOE_CACHE_KEY = "market:shoe:";

    private static final String SHOE_STOCK_KEY = "market:stock:";

    private static final int SHOE_CACHE_TTL_MINUTES = 10;

    /**
     * 库存预扣 key 存活时间，必须大于订单超时时间。
     * 与商品详情缓存 TTL 分离：详情缓存过期只是回源查库，
     * 而库存 key 提前过期会让预扣凭空消失，导致超卖。
     */
    @Value("${trade.timeout.stock-ttl-minutes:40}")
    private int stockTtlMinutes;

    @Autowired
    private BballShoeMapper bballShoeMapper;

    @Autowired
    private BballShoeTradeMapper bballShoeTradeMapper;

    @Autowired
    private IOrderService orderService;

    @Autowired
    private ITradePaymentService tradePaymentService;

    @Autowired
    private RedisCache redisCache;

    @Autowired
    private TradeNotificationService tradeNotificationService;

    @Autowired
    private TradeTimeoutOutboxService tradeTimeoutOutboxService;

    @Autowired
    private TradeCloseService tradeCloseService;

    /** ObjectProvider：MQ 实现在 ballshow-admin，测试或无 MQ 环境下允许缺失 */
    @Autowired
    private ObjectProvider<TradeTimeoutEventSender> timeoutEventSenderProvider;

    @Override
    public BballShoe selectBballShoeByShoeId(Long shoeId)
    {
        String cacheKey = buildShoeCacheKey(shoeId);
        BballShoe cached = redisCache.getCacheObject(cacheKey);
        if (cached != null)
        {
            return withDefaultStock(cached);
        }
        BballShoe shoe = withDefaultStock(bballShoeMapper.selectBballShoeByShoeId(shoeId));
        if (shoe != null)
        {
            redisCache.setCacheObject(cacheKey, shoe, SHOE_CACHE_TTL_MINUTES, TimeUnit.MINUTES);
        }
        return shoe;
    }

    @Override
    public List<BballShoe> selectBballShoeList(BballShoe bballShoe)
    {
        List<BballShoe> shoes = bballShoeMapper.selectBballShoeList(bballShoe);
        if (shoes != null)
        {
            for (BballShoe shoe : shoes)
            {
                withDefaultStock(shoe);
            }
        }
        return shoes;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int insertBballShoe(BballShoe bballShoe)
    {
        bballShoe.setSellerId(SecurityUtils.getUserId());
        bballShoe.setCreateBy(SecurityUtils.getUsername());
        bballShoe.setCreateTime(DateUtils.getNowDate());
        return bballShoeMapper.insertBballShoe(bballShoe);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int updateBballShoe(BballShoe bballShoe)
    {
        bballShoe.setUpdateBy(SecurityUtils.getUsername());
        bballShoe.setUpdateTime(DateUtils.getNowDate());
        int rows = bballShoeMapper.updateBballShoe(bballShoe);
        if (rows > 0)
        {
            evictShoeCache(bballShoe.getShoeId());
            clearTradeStockCache(bballShoe.getShoeId());
        }
        return rows;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int deleteBballShoeByShoeIds(Long[] shoeIds)
    {
        int rows = bballShoeMapper.deleteBballShoeByShoeIds(shoeIds);
        if (rows > 0 && shoeIds != null)
        {
            for (Long shoeId : shoeIds)
            {
                evictShoeCache(shoeId);
                clearTradeStockCache(shoeId);
            }
        }
        return rows;
    }

    /**
     * 发起交易
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public int createTrade(BballShoeTrade trade)
    {
        BballShoe shoe = bballShoeMapper.selectBballShoeByShoeId(trade.getShoeId());
        if (shoe == null)
        {
            throw new ServiceException("球鞋不存在", 9005);
        }
        Long currentUserId = SecurityUtils.getUserId();
        if (shoe.getSellerId().equals(currentUserId))
        {
            throw new ServiceException("不能购买自己的商品", 9006);
        }
        if (!"0".equals(shoe.getStatus()))
        {
            throw new ServiceException("商品已下架", 9007);
        }

        reserveTradeStock(shoe);
        try
        {
            if (bballShoeMapper.lockShoeForTrade(trade.getShoeId()) <= 0)
            {
                throw new ServiceException("商品已被其他交易占用，请稍后重试", 9008);
            }

            BballOrder order = orderService.createOrder(
                currentUserId,
                BballOrder.TYPE_SINGLE,
                String.valueOf(shoe.getShoeId()),
                shoe.getShoeName(),
                shoe.getPrice(),
                normalizeChannel(trade.getPayChannel())
            );

            trade.setSellerId(shoe.getSellerId());
            trade.setBuyerId(currentUserId);
            trade.setPrice(shoe.getPrice());
            trade.setTradeType("sell");
            trade.setStatus("0");
            trade.setOrderNo(order.getOrderNo());
            trade.setPayChannel(order.getPayChannel());
            trade.setExpireTime(order.getExpireTime());
            trade.setVersion(0);
            trade.setCreateBy(SecurityUtils.getUsername());
            trade.setCreateTime(DateUtils.getNowDate());

            int rows = bballShoeTradeMapper.insertBballShoeTrade(trade);
            if (rows <= 0)
            {
                throw new ServiceException("创建交易失败");
            }
            // Outbox 与订单/交易同事务落库；提交后发延迟消息，MQ 故障由 Relay 补发
            BballTradeTimeoutEvent timeoutEvent = tradeTimeoutOutboxService.createForTrade(trade);
            registerTimeoutMessageDispatch(timeoutEvent, trade.getShoeId());
            evictShoeCache(trade.getShoeId());
            return rows;
        }
        catch (RuntimeException ex)
        {
            rollbackTradeStock(trade.getShoeId());
            throw ex;
        }
    }

    /**
     * 查询我的交易列表(买家+卖家)
     */
    @Override
    public List<BballShoeTrade> selectMyTradeList(Long userId)
    {
        return bballShoeTradeMapper.selectMyTradeList(userId);
    }

    /**
     * 交易状态流转
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public int updateTradeStatus(Long tradeId, String action)
    {
        return updateTradeStatus(tradeId, action, null);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int updateTradeStatus(Long tradeId, String action, String shipNo)
    {
        BballShoeTrade trade = bballShoeTradeMapper.selectBballShoeTradeByTradeId(tradeId);
        if (trade == null)
        {
            throw new ServiceException("交易不存在");
        }
        Long currentUserId = SecurityUtils.getUserId();
        String currentStatus = trade.getStatus();

        switch (action)
        {
            case "pay":
                validateBuyer(trade, currentUserId);
                validateStatus(currentStatus, "0", "待付款");
                tradePaymentService.preparePayment(tradeId, trade.getPayChannel());
                return 1;
            case "ship":
                validateSeller(trade, currentUserId);
                validateStatus(currentStatus, "1", "已付款");
                String normalizedShipNo = normalizeText(shipNo);
                if (normalizedShipNo == null || normalizedShipNo.isEmpty())
                {
                    throw new ServiceException("物流单号不能为空");
                }
                int shipRows = updateTradeStatusCas(trade, "1", "2", normalizedShipNo);
                if (shipRows > 0)
                {
                    tradeNotificationService.notifyTradeStatusChange(trade, "ship", getShoeName(trade.getShoeId()));
                }
                return shipRows;
            case "confirm":
                validateBuyer(trade, currentUserId);
                validateStatus(currentStatus, "2", "已发货");
                int confirmRows = updateTradeStatusCas(trade, "2", "3", null);
                if (confirmRows > 0)
                {
                    markShoeAsSold(trade.getShoeId());
                    tradeNotificationService.notifyTradeStatusChange(trade, "confirm", getShoeName(trade.getShoeId()));
                }
                return confirmRows;
            case "cancel":
                validateBuyer(trade, currentUserId);
                validateStatus(currentStatus, "0", "待付款");
                TradeCloseResult closeResult = tradeCloseService.close(new TradeCloseCommand(
                    trade.getTradeId(), TradeCloseCommand.REASON_MANUAL_CANCEL,
                    SecurityUtils.getUsername(), "manual-cancel-" + trade.getTradeId()));
                if (closeResult != TradeCloseResult.CLOSED)
                {
                    return 0;
                }
                // 手动取消额外恢复 Redis 预扣库存（超时链路走缓存删除补偿，语义不同）
                restoreTradeStock(trade.getShoeId());
                clearTradeStockCache(trade.getShoeId());
                evictShoeCache(trade.getShoeId());
                return 1;
            default:
                throw new ServiceException("不支持的操作: " + action);
        }
    }

    /**
     * 上架/下架球鞋
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public int toggleShoeStatus(Long shoeId, String status)
    {
        BballShoe shoe = bballShoeMapper.selectBballShoeByShoeId(shoeId);
        if (shoe == null)
        {
            throw new ServiceException("球鞋不存在");
        }
        Long currentUserId = SecurityUtils.getUserId();
        if (!shoe.getSellerId().equals(currentUserId))
        {
            throw new ServiceException("只能操作自己发布的球鞋");
        }
        if ("2".equals(shoe.getStatus()))
        {
            throw new ServiceException("已售商品无法操作");
        }
        BballShoe update = new BballShoe();
        update.setShoeId(shoeId);
        update.setStatus(status);
        update.setUpdateBy(SecurityUtils.getUsername());
        update.setUpdateTime(DateUtils.getNowDate());
        int rows = bballShoeMapper.updateBballShoe(update);
        if (rows > 0)
        {
            evictShoeCache(shoeId);
            clearTradeStockCache(shoeId);
        }
        return rows;
    }

    /**
     * 查询卖家在售数量（用户信息由Controller层从system模块获取）
     */
    @Override
    public Map<String, Object> selectSellerInfo(Long sellerId)
    {
        Map<String, Object> info = new HashMap<String, Object>();
        BballShoe query = new BballShoe();
        query.setSellerId(sellerId);
        query.setStatus("0");
        List<BballShoe> onSale = bballShoeMapper.selectBballShoeList(query);
        info.put("onSaleCount", onSale != null ? onSale.size() : 0);
        return info;
    }

    @Override
    public List<Map<String, Object>> selectShoePriceTrend(Long shoeId, String brand, int days)
    {
        int normalizedDays = days <= 7 ? 7 : days <= 30 ? 30 : 90;
        String normalizedBrand = brand == null ? null : brand.trim();
        if (normalizedBrand != null && normalizedBrand.isEmpty())
        {
            normalizedBrand = null;
        }
        return bballShoeTradeMapper.selectShoePriceTrend(shoeId, normalizedBrand, normalizedDays);
    }

    /**
     * 事务提交后发送延迟消息快路径；提交阶段失败时删除 Redis 预扣 key，
     * 覆盖 Java catch 捕获不到事务提交失败的场景
     */
    private void registerTimeoutMessageDispatch(BballTradeTimeoutEvent timeoutEvent, Long shoeId)
    {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization()
        {
            @Override
            public void afterCompletion(int status)
            {
                if (status == TransactionSynchronization.STATUS_COMMITTED)
                {
                    TradeTimeoutEventSender sender = timeoutEventSenderProvider.getIfAvailable();
                    if (sender != null)
                    {
                        sender.sendQuietly(timeoutEvent);
                    }
                }
                else
                {
                    clearTradeStockCache(shoeId);
                }
            }
        });
    }

    private void validateBuyer(BballShoeTrade trade, Long userId)
    {
        if (!trade.getBuyerId().equals(userId))
        {
            throw new ServiceException("只有买家可以执行此操作");
        }
    }

    private void validateSeller(BballShoeTrade trade, Long userId)
    {
        if (!trade.getSellerId().equals(userId))
        {
            throw new ServiceException("只有卖家可以执行此操作");
        }
    }

    private void validateStatus(String current, String expected, String label)
    {
        if (!expected.equals(current))
        {
            throw new ServiceException("当前状态不是" + label + "，无法操作");
        }
    }

    private void markShoeAsSold(Long shoeId)
    {
        BballShoe update = new BballShoe();
        update.setShoeId(shoeId);
        update.setStatus("2");
        update.setUpdateBy(SecurityUtils.getUsername());
        update.setUpdateTime(DateUtils.getNowDate());
        if (bballShoeMapper.updateBballShoe(update) > 0)
        {
            clearTradeStockCache(shoeId);
            evictShoeCache(shoeId);
        }
    }

    private int updateTradeStatusCas(BballShoeTrade trade, String fromStatus, String toStatus, String shipNo)
    {
        return bballShoeTradeMapper.updateTradeStatusCas(
            trade.getTradeId(),
            fromStatus,
            toStatus,
            SecurityUtils.getUsername(),
            shipNo
        );
    }

    private String normalizeChannel(String payChannel)
    {
        if (payChannel == null || payChannel.trim().isEmpty())
        {
            return "mock";
        }
        return payChannel.trim().toLowerCase();
    }

    private String normalizeText(String text)
    {
        return text == null ? null : text.trim();
    }

    private void reserveTradeStock(BballShoe shoe)
    {
        String stockKey = buildStockKey(shoe.getShoeId());
        // 原子初始化：setIfAbsent 保证并发下只有一个线程成功设置初值
        // TTL 用 stockTtlMinutes 而非商品缓存 TTL：库存 key 必须活过订单超时窗口，
        // 否则预扣在订单仍待支付时消失，超时关单前就会被其他交易重复占用
        redisCache.setIfAbsent(stockKey, resolveStock(shoe), stockTtlMinutes, TimeUnit.MINUTES);
        long remain = redisCache.decrement(stockKey);
        if (remain < 0)
        {
            redisCache.increment(stockKey);
            throw new ServiceException("商品已被其他交易占用，请稍后重试", 9008);
        }
    }

    private void rollbackTradeStock(Long shoeId)
    {
        if (shoeId != null)
        {
            redisCache.increment(buildStockKey(shoeId));
        }
    }

    private void restoreTradeStock(Long shoeId)
    {
        if (shoeId != null)
        {
            redisCache.increment(buildStockKey(shoeId));
        }
    }

    private BballShoe withDefaultStock(BballShoe shoe)
    {
        if (shoe != null && shoe.getStock() == null)
        {
            shoe.setStock(1);
        }
        return shoe;
    }

    private String buildShoeCacheKey(Long shoeId)
    {
        return SHOE_CACHE_KEY + shoeId;
    }

    private String getShoeName(Long shoeId)
    {
        if (shoeId == null)
        {
            return "未知商品";
        }
        BballShoe shoe = selectBballShoeByShoeId(shoeId);
        return shoe != null && shoe.getShoeName() != null ? shoe.getShoeName() : "未知商品";
    }

    private String buildStockKey(Long shoeId)
    {
        return SHOE_STOCK_KEY + shoeId;
    }

    private void evictShoeCache(Long shoeId)
    {
        if (shoeId != null)
        {
            redisCache.deleteObject(buildShoeCacheKey(shoeId));
        }
    }

    private void clearTradeStockCache(Long shoeId)
    {
        if (shoeId != null)
        {
            redisCache.deleteObject(buildStockKey(shoeId));
        }
    }

    private int resolveStock(BballShoe shoe)
    {
        BballShoe safeShoe = withDefaultStock(shoe);
        return safeShoe == null ? 1 : safeShoe.getStock();
    }
}
