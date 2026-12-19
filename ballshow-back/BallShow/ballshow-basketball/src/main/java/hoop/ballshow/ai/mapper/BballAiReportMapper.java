package hoop.ballshow.ai.mapper;

import java.util.List;
import hoop.ballshow.ai.domain.BballAiReport;

/**
 * AI球探报告Mapper接口
 *
 * @author yuki
 * @date 2026-03-03
 */
public interface BballAiReportMapper
{
    public BballAiReport selectBballAiReportByReportId(Long reportId);

    public List<BballAiReport> selectBballAiReportList(BballAiReport bballAiReport);

    public int insertBballAiReport(BballAiReport bballAiReport);

    public int updateBballAiReport(BballAiReport bballAiReport);

    public int deleteBballAiReportByReportId(Long reportId);

    public int deleteBballAiReportByReportIds(Long[] reportIds);
}