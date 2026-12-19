package hoop.ballshow.basketball.venue.service.impl;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import hoop.ballshow.basketball.venue.mapper.BballBookingMapper;
import hoop.ballshow.basketball.venue.mapper.BballCourtMapper;
import hoop.ballshow.basketball.venue.domain.BballBooking;
import hoop.ballshow.basketball.venue.domain.BballCourt;
import hoop.ballshow.basketball.venue.service.IBballBookingService;
import hoop.ballshow.basketball.venue.vo.BookingSlotVO;

/**
 * 场地预约Service业务层处理
 *
 * @author ballshow
 * @date 2026-03-10
 */
@Service
public class BballBookingServiceImpl implements IBballBookingService
{
    @Autowired
    private BballBookingMapper bballBookingMapper;

    @Autowired
    private BballCourtMapper bballCourtMapper;

    @Override
    public List<BballBooking> selectBballBookingList(BballBooking bballBooking)
    {
        return bballBookingMapper.selectBballBookingList(bballBooking);
    }

    /**
     * 查询可用时段
     * 根据球场的营业时间生成每小时时段，并查询每个时段的已预约数
     */
    @Override
    public List<BookingSlotVO> selectAvailableSlots(Long courtId, String date)
    {
        BballCourt court = bballCourtMapper.selectBballCourtByCourtId(courtId);
        if (court == null)
        {
            throw new ServiceException("球场不存在", 9001);
        }
        if (!"0".equals(court.getStatus()))
        {
            throw new ServiceException("球场暂停开放，暂不可预约", 9005);
        }

        int openHour = parseHour(court.getOpenTime());
        int closeHour = parseHour(court.getCloseTime());
        int totalCourts = court.getCourtCount() != null ? court.getCourtCount() : 1;
        boolean today = LocalDate.now().toString().equals(date);

        List<BookingSlotVO> slots = new ArrayList<>();
        for (int h = openHour; h < closeHour; h++)
        {
            String startTime = String.format("%02d:00", h);
            int booked = bballBookingMapper.countBookingBySlot(courtId, date, startTime);
            int available = today && h <= LocalTime.now().getHour() ? 0 : Math.max(0, totalCourts - booked);
            String timeLabel = String.format("%02d:00-%02d:00", h, h + 1);
            slots.add(new BookingSlotVO(timeLabel, available, totalCourts));
        }
        return slots;
    }

    /**
     * 创建预约
     * 校验: 日期不能是过去、时段不能已满
     */
    @Override
    public int insertBballBooking(BballBooking bballBooking)
    {
        Date bookingDate = bballBooking.getBookingDate();
        if (bookingDate == null || bballBooking.getStartTime() == null || bballBooking.getEndTime() == null)
        {
            throw new ServiceException("请选择预约日期和时段", 9003);
        }
        String dateStr = new SimpleDateFormat("yyyy-MM-dd").format(bookingDate);
        String todayStr = new SimpleDateFormat("yyyy-MM-dd").format(new Date());
        if (dateStr.compareTo(todayStr) < 0)
        {
            throw new ServiceException("不能预约过去日期", 9003);
        }

        // 校验球场是否存在
        BballCourt court = bballCourtMapper.selectBballCourtByCourtId(bballBooking.getCourtId());
        if (court == null)
        {
            throw new ServiceException("球场不存在", 9001);
        }
        if (!"0".equals(court.getStatus()))
        {
            throw new ServiceException("球场暂停开放，暂不可预约", 9005);
        }
        try
        {
            LocalTime start = LocalTime.parse(bballBooking.getStartTime());
            String endTimeText = bballBooking.getEndTime();
            LocalTime end = "24:00".equals(endTimeText) ? LocalTime.MIDNIGHT : LocalTime.parse(endTimeText);
            int endHour = "24:00".equals(endTimeText) ? 24 : end.getHour();
            if (start.getMinute() != 0 || !end.equals(start.plusHours(1))
                    || start.getHour() < parseHour(court.getOpenTime())
                    || endHour > parseHour(court.getCloseTime())
                    || (LocalDate.now().toString().equals(dateStr) && !start.isAfter(LocalTime.now())))
            {
                throw new ServiceException("预约时段不可用", 9003);
            }
        }
        catch (DateTimeParseException e)
        {
            throw new ServiceException("预约时段格式不正确", 9003);
        }

        // 校验时段是否已满
        String dateParam = dateStr;
        int booked = bballBookingMapper.countBookingBySlot(
                bballBooking.getCourtId(), dateParam, bballBooking.getStartTime());
        int totalCourts = court.getCourtCount() != null ? court.getCourtCount() : 1;
        if (booked >= totalCourts)
        {
            throw new ServiceException("该时段已满", 9002);
        }

        bballBooking.setStatus("0");
        bballBooking.setCreateBy(SecurityUtils.getUsername());
        bballBooking.setCreateTime(DateUtils.getNowDate());
        return bballBookingMapper.insertBballBooking(bballBooking);
    }

    /**
     * 取消预约
     */
    @Override
    public int cancelBooking(Long bookingId, Long userId)
    {
        BballBooking booking = bballBookingMapper.selectBballBookingByBookingId(bookingId);
        if (booking == null)
        {
            throw new ServiceException("预约不存在", 9004);
        }
        // 只能取消自己的预约
        if (!booking.getUserId().equals(userId))
        {
            throw new ServiceException("只能取消自己的预约");
        }

        BballBooking update = new BballBooking();
        update.setBookingId(bookingId);
        update.setStatus("2");
        update.setUpdateBy(SecurityUtils.getUsername());
        update.setUpdateTime(DateUtils.getNowDate());
        return bballBookingMapper.updateBballBooking(update);
    }

    /** 解析时间字符串中的小时数(如 "08:00" -> 8) */
    private int parseHour(String time)
    {
        if (time == null || time.isEmpty())
        {
            return 8;
        }
        try
        {
            return Integer.parseInt(time.split(":")[0]);
        }
        catch (NumberFormatException e)
        {
            return 8;
        }
    }
}
