package hoop.ballshow.web.controller.training;

import java.util.List;
import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.training.service.IBballTrainingPlanService;
import hoop.ballshow.training.vo.PlanDayDetailVO;
import hoop.ballshow.training.vo.PlanProgressVO;
import hoop.ballshow.training.vo.PlanTemplateVO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * 训练计划Controller
 *
 * @author ballshow
 * @date 2026-04-03
 */
@RestController
@RequestMapping("/training/plans")
public class BballTrainingPlanController extends BaseController
{
    @Autowired
    private IBballTrainingPlanService trainingPlanService;

    /**
     * 计划模板列表
     */
    @PreAuthorize("@ss.hasPermi('training:plan:list')")
    @GetMapping
    public AjaxResult listTemplates(@RequestParam(required = false) String category)
    {
        List<PlanTemplateVO> list = trainingPlanService.listTemplates(category, getUserId());
        return AjaxResult.success(list);
    }

    /**
     * 计划模板详情
     */
    @PreAuthorize("@ss.hasPermi('training:plan:query')")
    @GetMapping("/{templateId}")
    public AjaxResult getTemplate(@PathVariable Long templateId)
    {
        PlanTemplateVO vo = trainingPlanService.getTemplate(templateId, getUserId());
        return AjaxResult.success(vo);
    }

    /**
     * 加入计划
     */
    @PreAuthorize("@ss.hasPermi('training:plan:add')")
    @Log(title = "训练计划", businessType = BusinessType.INSERT)
    @PostMapping("/{templateId}/join")
    public AjaxResult joinPlan(@PathVariable Long templateId)
    {
        PlanProgressVO vo = trainingPlanService.joinPlan(getUserId(), templateId);
        return AjaxResult.success("加入成功", vo);
    }

    /**
     * 我的进行中计划列表
     */
    @PreAuthorize("@ss.hasPermi('training:plan:list')")
    @GetMapping("/my-plans")
    public AjaxResult myActivePlans()
    {
        List<PlanProgressVO> list = trainingPlanService.getMyActivePlans(getUserId());
        return AjaxResult.success(list);
    }

    /**
     * 我的计划进度
     */
    @PreAuthorize("@ss.hasPermi('training:plan:query')")
    @GetMapping("/{templateId}/progress")
    public AjaxResult getProgress(@PathVariable Long templateId)
    {
        PlanProgressVO vo = trainingPlanService.getMyPlan(getUserId(), templateId);
        return AjaxResult.success(vo);
    }

    /**
     * 今日训练任务
     */
    @PreAuthorize("@ss.hasPermi('training:plan:query')")
    @GetMapping("/{templateId}/today")
    public AjaxResult todayDrills(@PathVariable Long templateId)
    {
        PlanDayDetailVO vo = trainingPlanService.getTodayDrills(getUserId(), templateId);
        return AjaxResult.success(vo);
    }

    /**
     * 完成某项训练
     */
    @PreAuthorize("@ss.hasPermi('training:plan:edit')")
    @Log(title = "训练计划", businessType = BusinessType.UPDATE)
    @PostMapping("/{templateId}/complete-drill")
    public AjaxResult completeDrill(@PathVariable Long templateId,
                                    @RequestBody CompleteDrillRequest request)
    {
        return toAjax(trainingPlanService.completeDrill(
                getUserId(), templateId, request.getDay(), request.getMode(), request.getRecordId()));
    }

    /**
     * 暂停计划
     */
    @PreAuthorize("@ss.hasPermi('training:plan:edit')")
    @Log(title = "训练计划", businessType = BusinessType.UPDATE)
    @PostMapping("/{templateId}/pause")
    public AjaxResult pausePlan(@PathVariable Long templateId)
    {
        return toAjax(trainingPlanService.pausePlan(getUserId(), templateId));
    }

    /**
     * 放弃计划
     */
    @PreAuthorize("@ss.hasPermi('training:plan:edit')")
    @Log(title = "训练计划", businessType = BusinessType.UPDATE)
    @PostMapping("/{templateId}/abandon")
    public AjaxResult abandonPlan(@PathVariable Long templateId)
    {
        return toAjax(trainingPlanService.abandonPlan(getUserId(), templateId));
    }

    /**
     * 完成训练请求体
     */
    static class CompleteDrillRequest
    {
        private Integer day;
        private String mode;
        private Long recordId;

        public Integer getDay()
        {
            return day;
        }

        public void setDay(Integer day)
        {
            this.day = day;
        }

        public String getMode()
        {
            return mode;
        }

        public void setMode(String mode)
        {
            this.mode = mode;
        }

        public Long getRecordId()
        {
            return recordId;
        }

        public void setRecordId(Long recordId)
        {
            this.recordId = recordId;
        }
    }
}
