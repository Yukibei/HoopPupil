package hoop.ballshow.payment.mapper;

import java.util.List;
import hoop.ballshow.payment.domain.BballOrder;
import org.apache.ibatis.annotations.Param;

/**
 * 订单Mapper接口
 *
 * @author yuki
 */
public interface BballOrderMapper
{
    BballOrder selectByOrderId(Long orderId);

    BballOrder selectByOrderNo(String orderNo);

    List<BballOrder> selectOrderList(BballOrder query);

    int insertOrder(BballOrder order);

    int updateOrder(BballOrder order);

    /** 关闭超时未支付订单 */
    int closeExpiredOrders();

    /** CAS 更新订单状态（防并发） */
    int updateStatus(@Param("orderNo") String orderNo, @Param("fromStatus") Integer fromStatus, @Param("toStatus") Integer toStatus);
}
