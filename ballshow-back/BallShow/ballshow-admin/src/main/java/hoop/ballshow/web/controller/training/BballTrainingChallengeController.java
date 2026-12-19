package hoop.ballshow.web.controller.training;

import java.util.List;
import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.training.service.IBballTrainingChallengeService;
import hoop.ballshow.training.vo.ChallengeResultVO;
import hoop.ballshow.training.vo.ChallengeVO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * 训练对战Controller
 *
 * @author ballshow
 * @date 2026-04-03
 */
@RestController
@RequestMapping("/training")
public class BballTrainingChallengeController extends BaseController
{
    @Autowired
    private IBballTrainingChallengeService challengeService;

    /**
     * 发起挑战
     */
    @PreAuthorize("@ss.hasPermi('training:challenge:add')")
    @Log(title = "训练对战", businessType = BusinessType.INSERT)
    @PostMapping("/challenge")
    public AjaxResult create(@RequestBody CreateChallengeRequest body)
    {
        Long challengeId = challengeService.createChallenge(
                getUserId(), body.getChallengedId(), body.getMode(),
                body.getDifficulty() != null ? body.getDifficulty() : 1,
                body.getRecordId());
        return AjaxResult.success("挑战已发送", challengeId);
    }

    /**
     * 接受挑战
     */
    @PreAuthorize("@ss.hasPermi('training:challenge:edit')")
    @Log(title = "训练对战", businessType = BusinessType.UPDATE)
    @PostMapping("/challenge/{id}/accept")
    public AjaxResult accept(@PathVariable("id") Long challengeId)
    {
        return toAjax(challengeService.acceptChallenge(getUserId(), challengeId));
    }

    /**
     * 提交应战成绩
     */
    @PreAuthorize("@ss.hasPermi('training:challenge:edit')")
    @Log(title = "训练对战", businessType = BusinessType.UPDATE)
    @PostMapping("/challenge/{id}/complete")
    public AjaxResult complete(@PathVariable("id") Long challengeId,
                               @RequestBody CompleteChallengeRequest body)
    {
        return toAjax(challengeService.completeChallenge(getUserId(), challengeId, body.getRecordId()));
    }

    /**
     * 挑战详情
     */
    @PreAuthorize("@ss.hasPermi('training:challenge:query')")
    @GetMapping("/challenge/{id}")
    public AjaxResult detail(@PathVariable("id") Long challengeId)
    {
        ChallengeVO vo = challengeService.getChallenge(challengeId);
        return AjaxResult.success(vo);
    }

    /**
     * 我的挑战列表（分页）
     */
    @PreAuthorize("@ss.hasPermi('training:challenge:list')")
    @GetMapping("/challenges")
    public TableDataInfo list(@RequestParam(defaultValue = "all") String role)
    {
        startPage();
        List<ChallengeVO> list = challengeService.getMyChallenges(getUserId(), role);
        return getDataTable(list);
    }

    /**
     * 对战结果
     */
    @PreAuthorize("@ss.hasPermi('training:challenge:query')")
    @GetMapping("/challenge/{id}/result")
    public AjaxResult result(@PathVariable("id") Long challengeId)
    {
        ChallengeResultVO vo = challengeService.getResult(challengeId);
        return AjaxResult.success(vo);
    }

    /**
     * 取消挑战
     */
    @PreAuthorize("@ss.hasPermi('training:challenge:edit')")
    @Log(title = "训练对战", businessType = BusinessType.UPDATE)
    @DeleteMapping("/challenge/{id}")
    public AjaxResult cancel(@PathVariable("id") Long challengeId)
    {
        return toAjax(challengeService.cancelChallenge(getUserId(), challengeId));
    }

    // ========== 请求体 DTO ==========

    static class CreateChallengeRequest
    {
        private Long challengedId;
        private String mode;
        private Integer difficulty;
        private Long recordId;

        public Long getChallengedId() { return challengedId; }
        public void setChallengedId(Long challengedId) { this.challengedId = challengedId; }
        public String getMode() { return mode; }
        public void setMode(String mode) { this.mode = mode; }
        public Integer getDifficulty() { return difficulty; }
        public void setDifficulty(Integer difficulty) { this.difficulty = difficulty; }
        public Long getRecordId() { return recordId; }
        public void setRecordId(Long recordId) { this.recordId = recordId; }
    }

    static class CompleteChallengeRequest
    {
        private Long recordId;

        public Long getRecordId() { return recordId; }
        public void setRecordId(Long recordId) { this.recordId = recordId; }
    }
}
