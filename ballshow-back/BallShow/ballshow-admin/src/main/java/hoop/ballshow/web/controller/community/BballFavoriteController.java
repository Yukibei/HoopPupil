package hoop.ballshow.web.controller.community;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.community.domain.BballFavorite;
import hoop.ballshow.community.service.IBballFavoriteService;

/**
 * 社区收藏 Controller
 *
 * @author yuki
 * @date 2026-03-14
 */
@RestController
@RequestMapping("/community/favorite")
public class BballFavoriteController extends BaseController
{
    @Autowired
    private IBballFavoriteService favoriteService;

    /**
     * 收藏/取消收藏
     */
    @PreAuthorize("isAuthenticated()")
    @PostMapping("/{targetType}/{targetId}")
    public AjaxResult toggleFavorite(
            @PathVariable("targetType") String targetType,
            @PathVariable("targetId") Long targetId,
            @RequestParam(required = false) String targetContent,
            @RequestParam(required = false) Long targetUserId,
            @RequestParam(required = false) String targetUserName,
            @RequestParam(required = false) String targetUserAvatar)
    {
        Long userId = SecurityUtils.getUserId();
        boolean result = favoriteService.toggleFavorite(userId, targetType, targetId, targetContent, targetUserId, targetUserName, targetUserAvatar);
        return success(result);
    }

    /**
     * 收藏列表
     */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/list")
    public AjaxResult list(@RequestParam(required = false) String targetType)
    {
        Long userId = SecurityUtils.getUserId();
        List<BballFavorite> list = favoriteService.selectFavoriteList(userId, targetType);
        return success(list);
    }

    /**
     * 检查是否已收藏
     */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/check/{targetType}/{targetId}")
    public AjaxResult checkFavorite(
            @PathVariable("targetType") String targetType,
            @PathVariable("targetId") Long targetId)
    {
        Long userId = SecurityUtils.getUserId();
        boolean favorited = favoriteService.checkFavorite(userId, targetType, targetId);
        return success(favorited);
    }
}
