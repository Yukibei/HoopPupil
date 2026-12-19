package hoop.ballshow.web.controller.training;

import java.util.List;
import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.training.domain.BballDailyTrainingGoal;
import hoop.ballshow.training.service.IBballDailyTrainingGoalService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * 每日训练目标Controller
 *
 * @author ballshow
 * @date 2026-04-03
 */
@RestController
@RequestMapping("/training")
public class BballDailyTrainingGoalController extends BaseController
{
    @Autowired
    private IBballDailyTrainingGoalService dailyGoalService;

    /**
     * 获取今日目标
     */
    @PreAuthorize("@ss.hasPermi('training:goal:query')")
    @GetMapping("/daily-goal")
    public AjaxResult today()
    {
        BballDailyTrainingGoal goal = dailyGoalService.getTodayGoal(getUserId());
        return AjaxResult.success(goal);
    }

    /**
     * 标记今日目标完成
     */
    @PreAuthorize("@ss.hasPermi('training:goal:edit')")
    @Log(title = "每日训练目标", businessType = BusinessType.UPDATE)
    @PostMapping("/daily-goal/complete")
    public AjaxResult complete(@RequestBody(required = false) java.util.Map<String, Long> params)
    {
        Long recordId = null;
        if (params != null)
        {
            recordId = params.get("recordId");
        }
        return toAjax(dailyGoalService.completeGoal(getUserId(), recordId));
    }

    /**
     * 打卡日历
     */
    @PreAuthorize("@ss.hasPermi('training:goal:query')")
    @GetMapping("/daily-goal/calendar")
    public AjaxResult calendar(@RequestParam String month)
    {
        List<BballDailyTrainingGoal> list = dailyGoalService.getCalendar(getUserId(), month);
        return AjaxResult.success(list);
    }
}
