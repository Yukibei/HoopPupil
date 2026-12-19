package hoop.ballshow.market.store.mapper;

import hoop.ballshow.market.store.StoreOrder;
import org.apache.ibatis.annotations.Param;
import java.util.List;

public interface StoreOrderMapper {
    int insertDetail(StoreOrder order);
    List<StoreOrder> selectByUser(@Param("userId") Long userId, @Param("status") Integer status);
    StoreOrder selectByOrderNo(@Param("orderNo") String orderNo, @Param("userId") Long userId);
    StoreOrder lockByOrderNo(@Param("orderNo") String orderNo, @Param("userId") Long userId);
}
