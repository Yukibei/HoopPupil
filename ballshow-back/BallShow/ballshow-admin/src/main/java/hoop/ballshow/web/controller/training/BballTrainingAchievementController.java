package hoop.ballshow.web.controller.training;

import java.util.List;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.training.service.IBballTrainingAchievementService;
import hoop.ballshow.training.vo.AchievementVO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * 训练成就Controller
 *
 * @author ballshow
 * @date 2026-04-03
 */
@RestController
@RequestMapping("/training")
public class BballTrainingAchievementController extends BaseController
{
    @Autowired
    private IBballTrainingAchievementService achievementService;

    /**
     * 查询用户成就列表（已解锁+未解锁+进度）
     */
    @PreAuthorize("@ss.hasPermi('training:achievement:list')")
    @GetMapping("/achievements")
    public AjaxResult list()
    {
        List<AchievementVO> list = achievementService.getAchievements(getUserId());
        return AjaxResult.success(list);
    }

    /**
     * 检查并解锁成就（训练结束后调用）
     */
    @PreAuthorize("@ss.hasPermi('training:achievement:add')")
    @PostMapping("/achievements/check")
    public AjaxResult check(@RequestBody java.util.Map<String, Long> params)
    {
        Long recordId = params.get("recordId");
        if (recordId == null)
        {
            return AjaxResult.error("recordId不能为空");
        }
        List<AchievementVO> newlyUnlocked = achievementService.checkAndUnlock(getUserId(), recordId);
        return AjaxResult.success(newlyUnlocked);
    }
}
