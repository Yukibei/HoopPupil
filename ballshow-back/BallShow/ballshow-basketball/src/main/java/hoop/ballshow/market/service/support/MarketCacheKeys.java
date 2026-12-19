package hoop.ballshow.market.service.support;

/**
 * 球鞋市场缓存 key 统一定义：交易创建、关单补偿共用同一份 key 规则
 *
 * @author ballshow
 * @date 2026-08-08
 */
public final class MarketCacheKeys
{
    private static final String SHOE_CACHE_KEY = "market:shoe:";

    private static final String SHOE_STOCK_KEY = "market:stock:";

    private MarketCacheKeys()
    {
    }

    public static String shoeCacheKey(Long shoeId)
    {
        return SHOE_CACHE_KEY + shoeId;
    }

    public static String stockKey(Long shoeId)
    {
        return SHOE_STOCK_KEY + shoeId;
    }
}
