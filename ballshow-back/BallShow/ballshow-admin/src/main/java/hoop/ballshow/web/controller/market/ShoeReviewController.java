package hoop.ballshow.web.controller.market;

import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.market.domain.BballShoeReview;
import hoop.ballshow.market.service.IBballShoeReviewService;

/**
 * 球鞋评价Controller
 *
 * @author ballshow
 * @date 2026-03-15
 */
@RestController
@RequestMapping("/market/shoe/review")
public class ShoeReviewController extends BaseController
{
    @Autowired
    private IBballShoeReviewService reviewService;

    /**
     * 查询球鞋评价列表
     */
    @PreAuthorize("@ss.hasPermi('market:shoe:query')")
    @GetMapping("/list/{shoeId}")
    public AjaxResult list(@PathVariable Long shoeId)
    {
        List<BballShoeReview> list = reviewService.selectReviewListByShoeId(shoeId);
        return success(list);
    }

    /**
     * 提交评价
     */
    @PreAuthorize("@ss.hasPermi('market:trade:edit')")
    @PostMapping
    public AjaxResult add(@RequestBody BballShoeReview review)
    {
        review.setUserId(SecurityUtils.getUserId());
        return toAjax(reviewService.addReview(review));
    }

    /**
     * 获取球鞋平均评分
     */
    @PreAuthorize("@ss.hasPermi('market:shoe:query')")
    @GetMapping("/rating/{shoeId}")
    public AjaxResult rating(@PathVariable Long shoeId)
    {
        return success(reviewService.getShoeAvgRating(shoeId));
    }
}
