package hoop.ballshow.basketball.venue.service;

import java.util.List;
import hoop.ballshow.basketball.venue.domain.BballBooking;
import hoop.ballshow.basketball.venue.vo.BookingSlotVO;

/**
 * 场地预约Service接口
 *
 * @author ballshow
 * @date 2026-03-10
 */
public interface IBballBookingService
{
    /**
     * 查询场地预约列表
     */
    public List<BballBooking> selectBballBookingList(BballBooking bballBooking);

    /**
     * 查询可用时段
     *
     * @param courtId 球场ID
     * @param date    日期(yyyy-MM-dd)
     * @return 各时段可用情况
     */
    public List<BookingSlotVO> selectAvailableSlots(Long courtId, String date);

    /**
     * 创建预约
     */
    public int insertBballBooking(BballBooking bballBooking);

    /**
     * 取消预约
     */
    public int cancelBooking(Long bookingId, Long userId);
}
