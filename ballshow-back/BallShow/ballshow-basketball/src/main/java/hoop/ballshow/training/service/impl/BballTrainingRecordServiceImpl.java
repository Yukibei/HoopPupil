package hoop.ballshow.training.service.impl;

import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.List;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.training.domain.BballTrainingRecord;
import hoop.ballshow.training.domain.BballTrainingShotDetail;
import hoop.ballshow.training.mapper.BballTrainingRecordMapper;
import hoop.ballshow.training.mapper.BballTrainingShotDetailMapper;
import hoop.ballshow.training.service.IBballTrainingRecordService;
import hoop.ballshow.training.util.TrainingStreakCalculator;
import hoop.ballshow.training.vo.TrainingBestVO;
import hoop.ballshow.training.vo.TrainingTrendVO;
import hoop.ballshow.training.vo.TrainingSummaryVO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;

/**
 * 训练记录Service实现
 *
 * @author ballshow
 * @date 2026-04-03
 */
@Service
public class BballTrainingRecordServiceImpl implements IBballTrainingRecordService
{
    private static final Logger log = LoggerFactory.getLogger(BballTrainingRecordServiceImpl.class);

    /** 有效训练模式列表 */
    private static final String[] VALID_MODES = {
        "dribble_touch", "shooting_form", "defense_slide",
        "free_practice", "spot_shooting", "free_throw", "crossover_drill"
    };

    @Resource
    private BballTrainingRecordMapper trainingRecordMapper;

    @Resource
    private BballTrainingShotDetailMapper shotDetailMapper;

    @Override
    public Long saveRecord(BballTrainingRecord record)
    {
        // 参数校验
        validateRecord(record);

        record.setCreateBy(SecurityUtils.getUsername());
        record.setCreateTime(DateUtils.getNowDate());
        trainingRecordMapper.insert(record);

        // 保存投篮明细（如果有）
        List<BballTrainingShotDetail> shotDetails = record.getShotDetails();
        if (shotDetails != null && !shotDetails.isEmpty())
        {
            int seq = 1;
            for (BballTrainingShotDetail detail : shotDetails)
            {
                detail.setRecordId(record.getRecordId());
                if (detail.getSeq() == null || detail.getSeq() <= 0)
                {
                    detail.setSeq(seq);
                }
                seq++;
            }
            shotDetailMapper.batchInsert(shotDetails);
            log.info("用户[{}]保存投篮明细 {} 条, recordId={}",
                    record.getUserId(), shotDetails.size(), record.getRecordId());
        }

        log.info("用户[{}]保存训练记录: mode={}, score={}, recordId={}",
                record.getUserId(), record.getMode(), record.getScore(), record.getRecordId());
        return record.getRecordId();
    }

    @Override
    public List<BballTrainingRecord> listRecords(BballTrainingRecord query)
    {
        return trainingRecordMapper.selectList(query);
    }

    @Override
    public int deleteByIds(Long userId, Long[] recordIds)
    {
        if (recordIds == null || recordIds.length == 0)
        {
            throw new ServiceException("请选择要删除的记录");
        }
        return trainingRecordMapper.deleteByUserAndIds(userId, recordIds);
    }

    @Override
    public List<TrainingBestVO> getBestRecords(Long userId)
    {
        return trainingRecordMapper.selectBestByModes(userId);
    }

    @Override
    public List<TrainingTrendVO> getTrends(Long userId, String mode, Integer days)
    {
        if (mode == null || mode.isEmpty())
        {
            throw new ServiceException("请指定训练模式");
        }
        if (days == null || days <= 0)
        {
            days = 30;
        }
        if (days > 365)
        {
            days = 365;
        }
        return trainingRecordMapper.selectDailyTrends(userId, mode, days);
    }

    @Override
    public TrainingSummaryVO getSummary(Long userId)
    {
        TrainingSummaryVO summary = new TrainingSummaryVO();

        // 总训练次数
        summary.setTotalSessions(trainingRecordMapper.selectTotalSessions(userId));

        // 总训练时长(秒→分钟)
        int totalSec = trainingRecordMapper.selectTotalDurationSec(userId);
        summary.setTotalDurationMin(totalSec / 60);

        // 连续天数（使用共享工具类，避免重复逻辑）
        List<String> dates = trainingRecordMapper.selectDistinctDates(userId);
        summary.setCurrentStreak(TrainingStreakCalculator.calcCurrentStreak(dates));
        summary.setLongestStreak(TrainingStreakCalculator.calcLongestStreak(dates));

        // 各模式统计
        summary.setModeStats(trainingRecordMapper.selectModeStats(userId));

        return summary;
    }

    @Override
    public List<TrainingBestVO> getMonthlyBest(Long userId, String month)
    {
        if (month == null || !month.matches("\\d{4}-\\d{2}"))
        {
            throw new ServiceException("月份格式不正确，应为 yyyy-MM");
        }
        return trainingRecordMapper.selectBestByModesInMonth(userId, month);
    }

    // ========== 私有方法 ==========

    /**
     * 校验训练记录参数
     */
    private void validateRecord(BballTrainingRecord record)
    {
        if (record.getUserId() == null)
        {
            throw new ServiceException("用户ID不能为空");
        }
        if (record.getMode() == null || record.getMode().isEmpty())
        {
            throw new ServiceException("训练模式不能为空");
        }
        if (!isValidMode(record.getMode()))
        {
            throw new ServiceException("无效的训练模式: " + record.getMode());
        }
        if (record.getDifficulty() != null && (record.getDifficulty() < 1 || record.getDifficulty() > 3))
        {
            throw new ServiceException("难度等级必须为1-3");
        }
        if (record.getScore() != null && record.getScore() < 0)
        {
            throw new ServiceException("得分不能为负数");
        }
        if (record.getDurationSec() != null && record.getDurationSec() < 0)
        {
            throw new ServiceException("训练时长不能为负数");
        }
    }

    /**
     * 校验训练模式是否有效
     */
    private boolean isValidMode(String mode)
    {
        for (String valid : VALID_MODES)
        {
            if (valid.equals(mode))
            {
                return true;
            }
        }
        return false;
    }

    @Override
    public List<BballTrainingShotDetail> getShotDetails(Long recordId)
    {
        if (recordId == null)
        {
            throw new ServiceException("记录ID不能为空");
        }
        return shotDetailMapper.selectByRecordId(recordId);
    }
}
