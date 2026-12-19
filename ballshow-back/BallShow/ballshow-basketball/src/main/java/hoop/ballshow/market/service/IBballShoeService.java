package hoop.ballshow.market.service;

import java.util.List;
import java.util.Map;
import hoop.ballshow.market.domain.BballShoe;
import hoop.ballshow.market.domain.BballShoeTrade;

/**
 * 球鞋交易市场Service接口
 *
 * @author ballshow
 * @date 2026-03-10
 */
public interface IBballShoeService
{
    /**
     * 查询球鞋商品
     */
    public BballShoe selectBballShoeByShoeId(Long shoeId);

    /**
     * 查询球鞋商品列表
     */
    public List<BballShoe> selectBballShoeList(BballShoe bballShoe);

    /**
     * 新增球鞋商品
     */
    public int insertBballShoe(BballShoe bballShoe);

    /**
     * 修改球鞋商品
     */
    public int updateBballShoe(BballShoe bballShoe);

    /**
     * 批量删除球鞋商品(逻辑删除)
     */
    public int deleteBballShoeByShoeIds(Long[] shoeIds);

    /**
     * 发起交易
     */
    public int createTrade(BballShoeTrade trade);

    /**
     * 查询我的交易列表(买家+卖家)
     */
    public List<BballShoeTrade> selectMyTradeList(Long userId);

    /**
     * 交易状态流转
     * @param tradeId 交易ID
     * @param action  操作: pay/ship/confirm/cancel
     */
    public default int updateTradeStatus(Long tradeId, String action)
    {
        return updateTradeStatus(tradeId, action, null);
    }

    /**
     * 交易状态流转
     * @param tradeId 交易ID
     * @param action  操作: pay/ship/confirm/cancel
     * @param shipNo  物流单号，仅发货时使用
     */
    public int updateTradeStatus(Long tradeId, String action, String shipNo);

    /**
     * 上架/下架球鞋
     */
    public int toggleShoeStatus(Long shoeId, String status);

    /**
     * 查询卖家信息
     */
    public Map<String, Object> selectSellerInfo(Long sellerId);

    /**
     * 查询真实成交价格趋势
     */
    public List<Map<String, Object>> selectShoePriceTrend(Long shoeId, String brand, int days);
}
