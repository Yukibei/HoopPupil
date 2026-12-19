package hoop.ballshow.scout.service.impl;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.common.utils.file.FileUploadUtils;
import hoop.ballshow.scout.client.ScoutApiClient;
import hoop.ballshow.scout.domain.BballScoutReport;
import hoop.ballshow.scout.mapper.BballScoutReportMapper;
import hoop.ballshow.scout.service.IBballScoutReportService;
import hoop.ballshow.scout.vo.ScoutReportVO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.annotation.Resource;
import java.util.List;

/**
 * 球探报告Service实现
 *
 * @author ballshow
 * @date 2026-03-15
 */
@Service
public class BballScoutReportServiceImpl implements IBballScoutReportService
{
    private static final Logger log = LoggerFactory.getLogger(BballScoutReportServiceImpl.class);

    @Resource
    private BballScoutReportMapper scoutReportMapper;

    @Resource
    private ScoutApiClient scoutApiClient;

    @Value("${ballshow.profile}")
    private String uploadPath;

    @Override
    public Long submitScoutMatch(MultipartFile file)
    {
        // 1. 保存图片
        String imgUrl;
        try
        {
            imgUrl = FileUploadUtils.upload(uploadPath + "/scout", file);
        }
        catch (Exception e)
        {
            log.error("球探图片保存失败: {}", e.getMessage());
            throw new RuntimeException("图片上传失败: " + e.getMessage());
        }

        // 2. 创建报告记录
        BballScoutReport report = new BballScoutReport();
        report.setUserId(SecurityUtils.getUserId());
        report.setImageUrl(imgUrl);
        report.setStatus("0");
        report.setCreateBy(SecurityUtils.getUsername());
        report.setCreateTime(DateUtils.getNowDate());
        scoutReportMapper.insertReport(report);

        // 3. 异步执行匹配
        Long reportId = report.getReportId();
        executeMatchAsync(reportId, file);
        return reportId;
    }

    /**
     * 异步执行球探匹配
     */
    @Async("scoutTaskExecutor")
    public void executeMatchAsync(Long reportId, MultipartFile file)
    {
        BballScoutReport update = new BballScoutReport();
        update.setReportId(reportId);

        try
        {
            byte[] imageBytes = file.getBytes();
            ScoutReportVO result = scoutApiClient.submitMatch(imageBytes);

            update.setBodyScore(result.getBodyScore());
            update.setTechScore(result.getTechScore());
            update.setStyleScore(result.getStyleScore());
            update.setCourtScore(result.getCourtScore());
            update.setFinalScore(result.getFinalScore());
            update.setEstHeightCm(result.getEstHeightCm());
            update.setEstWingspanCm(result.getEstWingspanCm());
            update.setBodyType(result.getBodyType());
            update.setTopStarsJson(JSON.toJSONString(result.getTopStars()));
            update.setStyleTags(JSON.toJSONString(result.getStyleTags()));
            update.setAbilityTags(JSON.toJSONString(result.getAbilityTags()));
            update.setLlmEvaluation(result.getLlmEvaluation());
            update.setLlmModel(result.getLlmModel());
            update.setCostMs(result.getCostMs());

            update.setStatus("1");
            update.setUpdateTime(DateUtils.getNowDate());
            log.info("球探报告[{}]生成成功, 综合分={}", reportId, result.getFinalScore());
        }
        catch (Exception e)
        {
            update.setStatus("2");
            update.setErrorMsg(e.getMessage());
            update.setUpdateTime(DateUtils.getNowDate());
            log.error("球探报告[{}]生成失败: {}", reportId, e.getMessage());
        }

        scoutReportMapper.updateReport(update);
    }

    @Override
    public BballScoutReport getReport(Long reportId)
    {
        return scoutReportMapper.selectById(reportId);
    }

    @Override
    public List<BballScoutReport> listReports(BballScoutReport query)
    {
        query.setUserId(SecurityUtils.getUserId());
        return scoutReportMapper.selectList(query);
    }

    @Override
    public int deleteReportByIds(Long[] reportIds)
    {
        return scoutReportMapper.deleteByIds(reportIds);
    }
}
