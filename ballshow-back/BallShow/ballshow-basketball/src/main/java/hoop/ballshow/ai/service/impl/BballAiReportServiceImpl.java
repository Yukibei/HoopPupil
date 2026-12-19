package hoop.ballshow.ai.service.impl;

import hoop.ballshow.ai.domain.BballAiReport;
import hoop.ballshow.ai.mapper.BballAiReportMapper;
import hoop.ballshow.ai.reports.PlayerInsightService;
import hoop.ballshow.ai.service.IBballAiReportService;
import hoop.ballshow.common.utils.SecurityUtils;
import org.springframework.stereotype.Service;
import javax.annotation.Resource;
import java.util.List;

@Service
public class BballAiReportServiceImpl implements IBballAiReportService
{
    @Resource
    private BballAiReportMapper aiReportMapper;
    @Resource
    private PlayerInsightService insightService;

    @Override
    public BballAiReport selectBballAiReportByReportId(Long reportId)
    {
        return insightService.read(SecurityUtils.getUserId(), reportId);
    }

    @Override
    public List<BballAiReport> selectBballAiReportList(BballAiReport query)
    {
        query.setUserId(SecurityUtils.getUserId());
        return aiReportMapper.selectBballAiReportList(query);
    }

    @Override
    public Long generateReport(Long playerId, String season, String reportType)
    {
        return insightService.generate(SecurityUtils.getUserId(), SecurityUtils.getUsername(),
            playerId, season, reportType == null ? "0" : reportType, () -> false).getReportId();
    }

    @Override
    public int deleteBballAiReportByReportIds(Long[] reportIds)
    {
        for (Long reportId : reportIds) insightService.read(SecurityUtils.getUserId(), reportId);
        return aiReportMapper.deleteBballAiReportByReportIds(reportIds);
    }

    @Override
    public int deleteBballAiReportByReportId(Long reportId)
    {
        insightService.read(SecurityUtils.getUserId(), reportId);
        return aiReportMapper.deleteBballAiReportByReportId(reportId);
    }
}
