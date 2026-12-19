package hoop.ballshow.ai.service;

import java.util.List;
import hoop.ballshow.ai.domain.BballAiReport;

/**
 * AI球探报告Service接口
 *
 * @author yuki
 * @date 2026-03-03
 */
public interface IBballAiReportService
{
    public BballAiReport selectBballAiReportByReportId(Long reportId);

    public List<BballAiReport> selectBballAiReportList(BballAiReport bballAiReport);

    /**
     * 基于真实赛季数据生成并保存球员解读
     *
     * @param playerId   球员ID
     * @param season     赛季
     * @param reportType 报告类型
     * @return 报告ID
     */
    public Long generateReport(Long playerId, String season, String reportType);

    public int deleteBballAiReportByReportIds(Long[] reportIds);

    public int deleteBballAiReportByReportId(Long reportId);
}