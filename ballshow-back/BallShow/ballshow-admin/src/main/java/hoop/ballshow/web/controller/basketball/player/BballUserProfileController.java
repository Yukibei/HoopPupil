package hoop.ballshow.web.controller.basketball.player;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.basketball.player.domain.BballUserProfile;
import hoop.ballshow.basketball.player.service.IBballUserProfileService;

/**
 * 用户画像Controller
 *
 * @author yuki
 * @date 2026-03-03
 */
@RestController
@RequestMapping("/basketball/profile")
public class BballUserProfileController extends BaseController
{
    @Autowired
    private IBballUserProfileService bballUserProfileService;

    /**
     * 获取当前用户画像（不存在则自动创建）
     */
    @PreAuthorize("@ss.hasPermi('basketball:profile:query')")
    @GetMapping
    public AjaxResult getProfile()
    {
        Long userId = SecurityUtils.getUserId();
        return success(bballUserProfileService.getOrCreateProfile(userId));
    }

    /**
     * 更新当前用户画像
     */
    @PreAuthorize("@ss.hasPermi('basketball:profile:edit')")
    @PutMapping
    public AjaxResult editProfile(@RequestBody BballUserProfile profile)
    {
        profile.setUserId(SecurityUtils.getUserId());
        profile.setUpdateBy(SecurityUtils.getUsername());
        return toAjax(bballUserProfileService.updateBballUserProfile(profile));
    }

    /**
     * 获取当前用户的检索统计
     */
    @PreAuthorize("@ss.hasPermi('basketball:profile:query')")
    @GetMapping("/stats")
    public AjaxResult getStats()
    {
        Long userId = SecurityUtils.getUserId();
        BballUserProfile profile = bballUserProfileService.getOrCreateProfile(userId);
        AjaxResult ajax = AjaxResult.success();
        ajax.put("totalSearches", profile.getTotalSearches());
        ajax.put("lastSearchTime", profile.getLastSearchTime());
        return ajax;
    }
}
