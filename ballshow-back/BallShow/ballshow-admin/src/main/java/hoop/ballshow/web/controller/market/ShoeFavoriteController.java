package hoop.ballshow.web.controller.market;

import java.util.List;
import java.util.HashMap;
import java.util.Map;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.market.domain.BballShoe;
import hoop.ballshow.market.service.IBballShoeFavoriteService;

/**
 * 球鞋收藏Controller
 *
 * @author ballshow
 * @date 2026-03-15
 */
@RestController
@RequestMapping("/market/shoe/favorite")
public class ShoeFavoriteController extends BaseController
{
    @Autowired
    private IBballShoeFavoriteService favoriteService;

    /**
     * 收藏/取消收藏
     */
    @PreAuthorize("@ss.hasPermi('market:shoe:query')")
    @PostMapping("/{shoeId}")
    public AjaxResult toggle(@PathVariable Long shoeId)
    {
        boolean favorited = favoriteService.toggleFavorite(SecurityUtils.getUserId(), shoeId);
        Map<String, Object> result = new HashMap<String, Object>();
        result.put("favorited", favorited);
        return success(result);
    }

    /**
     * 检查收藏状态
     */
    @PreAuthorize("@ss.hasPermi('market:shoe:query')")
    @GetMapping("/check/{shoeId}")
    public AjaxResult check(@PathVariable Long shoeId)
    {
        boolean favorited = favoriteService.checkFavorite(SecurityUtils.getUserId(), shoeId);
        Map<String, Object> result = new HashMap<String, Object>();
        result.put("favorited", favorited);
        return success(result);
    }

    /**
     * 我的收藏列表
     */
    @PreAuthorize("@ss.hasPermi('market:shoe:list')")
    @GetMapping("/list")
    public AjaxResult list()
    {
        List<BballShoe> list = favoriteService.getMyFavorites(SecurityUtils.getUserId());
        return success(list);
    }

    /**
     * 收藏数
     */
    @PreAuthorize("@ss.hasPermi('market:shoe:query')")
    @GetMapping("/count/{shoeId}")
    public AjaxResult count(@PathVariable Long shoeId)
    {
        return success(favoriteService.getFavoriteCount(shoeId));
    }
}
