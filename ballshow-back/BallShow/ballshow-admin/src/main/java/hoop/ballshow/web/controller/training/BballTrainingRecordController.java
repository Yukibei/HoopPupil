package hoop.ballshow.web.controller.training;

import java.util.List;
import hoop.ballshow.common.annotation.Log;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.core.page.TableDataInfo;
import hoop.ballshow.common.enums.BusinessType;
import hoop.ballshow.training.domain.BballTrainingRecord;
import hoop.ballshow.training.domain.BballTrainingShotDetail;
import hoop.ballshow.training.service.IBballTrainingRecordService;
import hoop.ballshow.training.vo.TrainingBestVO;
import hoop.ballshow.training.vo.TrainingTrendVO;
import hoop.ballshow.training.vo.TrainingSummaryVO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * 训练记录Controller
 *
 * @author ballshow
 * @date 2026-04-03
 */
@RestController
@RequestMapping("/training")
public class BballTrainingRecordController extends BaseController
{
    @Autowired
    private IBballTrainingRecordService trainingRecordService;

    /**
     * 保存训练记录
     */
    @PreAuthorize("@ss.hasPermi('training:record:add')")
    @Log(title = "训练记录", businessType = BusinessType.INSERT)
    @PostMapping("/record")
    public AjaxResult save(@RequestBody BballTrainingRecord record)
    {
        record.setUserId(getUserId());
        record.setCreateBy(getUsername());
        Long recordId = trainingRecordService.saveRecord(record);
        return AjaxResult.success("操作成功", recordId);
    }

    /**
     * 查询训练记录列表（分页）
     */
    @PreAuthorize("@ss.hasPermi('training:record:list')")
    @GetMapping("/records")
    public TableDataInfo list(BballTrainingRecord query)
    {
        query.setUserId(getUserId());
        startPage();
        List<BballTrainingRecord> list = trainingRecordService.listRecords(query);
        return getDataTable(list);
    }

    /**
     * 各模式最佳记录
     */
    @PreAuthorize("@ss.hasPermi('training:record:query')")
    @GetMapping("/best-records")
    public AjaxResult bestRecords()
    {
        List<TrainingBestVO> list = trainingRecordService.getBestRecords(getUserId());
        return AjaxResult.success(list);
    }

    /**
     * 训练趋势（按天聚合）
     */
    @PreAuthorize("@ss.hasPermi('training:record:query')")
    @GetMapping("/trends")
    public AjaxResult trends(@RequestParam String mode,
                             @RequestParam(defaultValue = "30") Integer days)
    {
        List<TrainingTrendVO> list = trainingRecordService.getTrends(getUserId(), mode, days);
        return AjaxResult.success(list);
    }

    /**
     * 训练总统计
     */
    @PreAuthorize("@ss.hasPermi('training:record:query')")
    @GetMapping("/stats/summary")
    public AjaxResult summary()
    {
        TrainingSummaryVO summary = trainingRecordService.getSummary(getUserId());
        return AjaxResult.success(summary);
    }

    /**
     * 指定月份各模式最佳分数（雷达图月度对比）
     */
    @PreAuthorize("@ss.hasPermi('training:record:query')")
    @GetMapping("/monthly-best")
    public AjaxResult monthlyBest(@RequestParam String month)
    {
        List<TrainingBestVO> list = trainingRecordService.getMonthlyBest(getUserId(), month);
        return AjaxResult.success(list);
    }

    /**
     * 删除训练记录（仅允许删除自己的记录）
     */
    @PreAuthorize("@ss.hasPermi('training:record:remove')")
    @Log(title = "训练记录", businessType = BusinessType.DELETE)
    @DeleteMapping("/record/{recordIds}")
    public AjaxResult remove(@PathVariable Long[] recordIds)
    {
        return toAjax(trainingRecordService.deleteByIds(getUserId(), recordIds));
    }

    /**
     * 查询某次训练记录的投篮明细
     */
    @PreAuthorize("@ss.hasPermi('training:record:query')")
    @GetMapping("/record/{recordId}/shots")
    public AjaxResult shotDetails(@PathVariable Long recordId)
    {
        List<BballTrainingShotDetail> list = trainingRecordService.getShotDetails(recordId);
        return AjaxResult.success(list);
    }
}
