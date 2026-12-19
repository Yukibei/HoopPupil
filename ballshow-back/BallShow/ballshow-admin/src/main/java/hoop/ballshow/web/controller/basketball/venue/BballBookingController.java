package hoop.ballshow.web.controller.basketball.venue;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.basketball.venue.domain.BballBooking;
import hoop.ballshow.basketball.venue.domain.BballCourt;
import hoop.ballshow.basketball.venue.service.IBballBookingService;
import hoop.ballshow.basketball.venue.service.IBballCourtService;
import hoop.ballshow.basketball.venue.vo.BookingSlotVO;
import hoop.ballshow.common.core.page.TableDataInfo;

/**
 * 场地预约Controller
 *
 * @author ballshow
 * @date 2026-03-10
 */
@RestController
@RequestMapping("/basketball/booking")
public class BballBookingController extends BaseController
{
    @Autowired
    private IBballBookingService bballBookingService;

    @Autowired
    private IBballCourtService bballCourtService;

    /**
     * 查询我的预约列表
     */
    @PreAuthorize("@ss.hasPermi('basketball:booking:list')")
    @GetMapping("/list")
    public TableDataInfo list(BballBooking bballBooking)
    {
        bballBooking.setUserId(SecurityUtils.getUserId());
        startPage();
        List<BballBooking> list = bballBookingService.selectBballBookingList(bballBooking);
        return getDataTable(list);
    }

    /**
     * 查询可用时段
     *
     * @param courtId 球场ID(必填)
     * @param date    日期(必填, yyyy-MM-dd)
     */
    @PreAuthorize("@ss.hasPermi('basketball:booking:list')")
    @GetMapping("/available")
    public AjaxResult available(
            @RequestParam("courtId") Long courtId,
            @RequestParam("date") String date)
    {
        BballCourt court = bballCourtService.selectBballCourtByCourtId(courtId);
        List<BookingSlotVO> slots = bballBookingService.selectAvailableSlots(courtId, date);

        Map<String, Object> data = new HashMap<>();
        data.put("courtId", courtId);
        data.put("date", date);
        data.put("courtCount", court != null ? court.getCourtCount() : 0);
        data.put("slots", slots);
        return success(data);
    }

    /**
     * 创建预约
     */
    @PreAuthorize("@ss.hasPermi('basketball:booking:add')")
    @Log(title = "场地预约", businessType = BusinessType.INSERT)
    @PostMapping
    public AjaxResult add(@RequestBody BballBooking bballBooking)
    {
        bballBooking.setUserId(SecurityUtils.getUserId());
        return toAjax(bballBookingService.insertBballBooking(bballBooking));
    }

    /**
     * 取消预约
     */
    @PreAuthorize("@ss.hasPermi('basketball:booking:edit')")
    @Log(title = "场地预约", businessType = BusinessType.UPDATE)
    @PutMapping("/cancel/{bookingId}")
    public AjaxResult cancel(@PathVariable("bookingId") Long bookingId)
    {
        return toAjax(bballBookingService.cancelBooking(bookingId, SecurityUtils.getUserId()));
    }
}
