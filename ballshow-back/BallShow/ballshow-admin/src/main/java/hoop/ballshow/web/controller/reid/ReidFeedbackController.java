package hoop.ballshow.web.controller.reid;

import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.reid.domain.BballReidFeedback;
import hoop.ballshow.reid.domain.ReidFeedbackVO;
import hoop.ballshow.reid.service.IBballReidFeedbackService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * ReID人工纠偏Controller
 *
 * @author ballshow
 * @date 2026-03-09
 */
@RestController
@RequestMapping("/reid/feedback")
public class ReidFeedbackController extends BaseController
{
    @Autowired
    private IBballReidFeedbackService feedbackService;

    /**
     * 提交纠偏记录
     */
    @Log(title = "人工纠偏", businessType = BusinessType.INSERT)
    @PreAuthorize("@ss.hasPermi('reid:feedback:add')")
    @PostMapping
    public AjaxResult add(@RequestBody BballReidFeedback feedback)
    {
        return toAjax(feedbackService.addFeedback(feedback));
    }

    /**
     * 纠偏记录列表（分页）
     */
    @PreAuthorize("@ss.hasPermi('reid:feedback:add')")
    @GetMapping("/list")
    public TableDataInfo list(BballReidFeedback feedback)
    {
        startPage();
        List<ReidFeedbackVO> list = feedbackService.selectFeedbackListWithImg(feedback);
        return getDataTable(list);
    }

    /**
     * 纠偏统计
     */
    @PreAuthorize("@ss.hasPermi('reid:feedback:add')")
    @GetMapping("/stats")
    public AjaxResult stats()
    {
        return AjaxResult.success(feedbackService.getFeedbackStats());
    }
}
