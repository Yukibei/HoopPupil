package hoop.ballshow.market.mapper;

import java.util.Date;
import java.util.List;
import java.util.Map;
import hoop.ballshow.market.domain.BballShoeTrade;
import org.apache.ibatis.annotations.Param;

/**
 * 球鞋交易Mapper接口
 *
 * @author ballshow
 * @date 2026-03-10
 */
public interface BballShoeTradeMapper
{
    /**
     * 查询球鞋交易
     */
    public BballShoeTrade selectBballShoeTradeByTradeId(Long tradeId);

    /**
     * 查询球鞋交易列表
     */
    public List<BballShoeTrade> selectBballShoeTradeList(BballShoeTrade bballShoeTrade);

    /**
     * 新增球鞋交易
     */
    public int insertBballShoeTrade(BballShoeTrade bballShoeTrade);

    /**
     * 修改球鞋交易
     */
    public int updateBballShoeTrade(BballShoeTrade bballShoeTrade);

    /**
     * 查询用户参与的交易(买家或卖家)
     */
    public List<BballShoeTrade> selectMyTradeList(Long userId);

    /**
     * 根据订单号查询交易
     */
    BballShoeTrade selectByOrderNo(String orderNo);

    /**
     * 支付成功后更新交易状态
     */
    int updateTradeAfterPay(BballShoeTrade trade);

    /**
     * CAS 更新交易状态
     */
    int updateTradeStatusCas(@Param("tradeId") Long tradeId,
                             @Param("fromStatus") String fromStatus,
                             @Param("toStatus") String toStatus,
                             @Param("updateBy") String updateBy,
                             @Param("shipNo") String shipNo);

    /**
     * 超时关单 CAS（附带 expire_time 条件，早到消息不会提前关单）
     */
    int updateTradeTimeoutCas(@Param("tradeId") Long tradeId, @Param("updateBy") String updateBy);

    /**
     * 查询超时未支付交易
     */
    List<BballShoeTrade> selectExpiredTrades(@Param("now") Date now);

    /**
     * 统计总交易数
     */
    int countAll();

    /**
     * 统计已完成交易数
     */
    int countCompleted();

    /**
     * 统计已完成交易总金额
     */
    Double sumCompletedAmount();

    /**
     * 查询近 N 天交易趋势
     */
    List<Map<String, Object>> selectTradeTrend(@Param("days") int days);

    /**
     * 查询球鞋市场价格趋势
     */
    List<Map<String, Object>> selectShoePriceTrend(@Param("shoeId") Long shoeId,
                                                   @Param("brand") String brand,
                                                   @Param("days") int days);
}
