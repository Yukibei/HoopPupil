package hoop.ballshow.web.controller.community;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.community.service.IBballFollowService;

@RestController
@RequestMapping("/community/follow")
public class BballFollowController extends BaseController
{
    @Autowired
    private IBballFollowService bballFollowService;

    /** 关注/取消关注（toggle） */
    @PreAuthorize("isAuthenticated()")
    @PostMapping("/{userId}")
    public AjaxResult toggle(@PathVariable("userId") Long followeeId)
    {
        boolean followed = bballFollowService.toggleFollow(followeeId);
        AjaxResult ajax = AjaxResult.success(followed ? "关注成功" : "已取消关注");
        ajax.put("followed", followed);
        return ajax;
    }

    /** 我的关注列表 */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/following")
    public AjaxResult following()
    {
        return success(bballFollowService.selectFollowingList(SecurityUtils.getUserId()));
    }

    /** 我的粉丝列表 */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/followers")
    public AjaxResult followers()
    {
        return success(bballFollowService.selectFollowerList(SecurityUtils.getUserId()));
    }

    /** 查询关注/粉丝数 */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/count/{userId}")
    public AjaxResult count(@PathVariable("userId") Long userId)
    {
        AjaxResult ajax = AjaxResult.success();
        ajax.put("followingCount", bballFollowService.selectFollowingCount(userId));
        ajax.put("followerCount", bballFollowService.selectFollowerCount(userId));
        ajax.put("isFollowing", bballFollowService.isFollowing(SecurityUtils.getUserId(), userId));
        return ajax;
    }
}
