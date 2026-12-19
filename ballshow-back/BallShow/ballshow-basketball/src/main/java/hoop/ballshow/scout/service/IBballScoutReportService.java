package hoop.ballshow.scout.service;

import hoop.ballshow.scout.domain.BballScoutReport;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * 球探报告Service接口
 *
 * @author ballshow
 * @date 2026-03-15
 */
public interface IBballScoutReportService
{
    /**
     * 提交球探匹配任务（同步保存图片+创建记录，异步调用算法）
     *
     * @param file 上传的图片
     * @return 报告ID
     */
    Long submitScoutMatch(MultipartFile file);

    /**
     * 查询报告详情
     *
     * @param reportId 报告ID
     * @return 报告记录
     */
    BballScoutReport getReport(Long reportId);

    /**
     * 查询当前用户的报告列表（分页）
     *
     * @param query 筛选条件
     * @return 报告列表
     */
    List<BballScoutReport> listReports(BballScoutReport query);

    /**
     * 批量逻辑删除报告
     *
     * @param reportIds 报告ID数组
     * @return 影响行数
     */
    int deleteReportByIds(Long[] reportIds);
}
