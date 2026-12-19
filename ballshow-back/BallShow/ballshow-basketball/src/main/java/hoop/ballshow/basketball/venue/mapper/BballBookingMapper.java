package hoop.ballshow.basketball.venue.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Param;
import hoop.ballshow.basketball.venue.domain.BballBooking;

/**
 * 场地预约Mapper接口
 *
 * @author ballshow
 * @date 2026-03-10
 */
public interface BballBookingMapper
{
    /**
     * 查询场地预约
     */
    public BballBooking selectBballBookingByBookingId(Long bookingId);

    /**
     * 查询场地预约列表
     */
    public List<BballBooking> selectBballBookingList(BballBooking bballBooking);

    /**
     * 查询某球场某日某时段的有效预约数
     *
     * @param courtId   球场ID
     * @param bookingDate 预约日期(yyyy-MM-dd)
     * @param startTime 开始时间(HH:mm)
     * @return 已预约数量
     */
    public int countBookingBySlot(@Param("courtId") Long courtId,
                                  @Param("bookingDate") String bookingDate,
                                  @Param("startTime") String startTime);

    /**
     * 新增场地预约
     */
    public int insertBballBooking(BballBooking bballBooking);

    /**
     * 修改场地预约
     */
    public int updateBballBooking(BballBooking bballBooking);
}
