package hoop.ballshow.market.mapper;

import java.util.List;
import hoop.ballshow.market.domain.BballShoe;
import org.apache.ibatis.annotations.Param;

/**
 * 球鞋商品Mapper接口
 *
 * @author ballshow
 * @date 2026-03-10
 */
public interface BballShoeMapper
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
     * 批量逻辑删除球鞋商品
     */
    public int deleteBballShoeByShoeIds(Long[] shoeIds);

    /**
     * 锁定球鞋，避免重复下单
     */
    int lockShoeForTrade(@Param("shoeId") Long shoeId);

    /**
     * 释放交易锁定
     */
    int releaseShoeForTrade(@Param("shoeId") Long shoeId);
}
