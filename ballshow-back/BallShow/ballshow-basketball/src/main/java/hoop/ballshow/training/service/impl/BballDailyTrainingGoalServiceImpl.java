package hoop.ballshow.training.service.impl;

import java.util.Date;
import java.util.List;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.training.domain.BballDailyTrainingGoal;
import hoop.ballshow.training.mapper.BballDailyTrainingGoalMapper;
import hoop.ballshow.training.service.IBballDailyTrainingGoalService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;

/**
 * 每日训练目标Service实现
 *
 * @author ballshow
 * @date 2026-04-03
 */
@Service
public class BballDailyTrainingGoalServiceImpl implements IBballDailyTrainingGoalService
{
    private static final Logger log = LoggerFactory.getLogger(BballDailyTrainingGoalServiceImpl.class);

    @Resource
    private BballDailyTrainingGoalMapper dailyGoalMapper;

    @Override
    public BballDailyTrainingGoal getTodayGoal(Long userId)
    {
        BballDailyTrainingGoal goal = dailyGoalMapper.selectToday(userId);
        if (goal == null)
        {
            // 自动创建默认目标: 完成任意一次训练
            goal = new BballDailyTrainingGoal();
            goal.setUserId(userId);
            goal.setGoalDate(DateUtils.getNowDate());
            goal.setGoalType("any_session");
            goal.setCompleted(0);
            goal.setCreateTime(DateUtils.getNowDate());
            try
            {
                dailyGoalMapper.insert(goal);
                log.info("为用户[{}]创建今日默认训练目标", userId);
            }
            catch (DuplicateKeyException e)
            {
                // 并发请求时可能重复插入，唯一索引保护后重新查询即可
                goal = dailyGoalMapper.selectToday(userId);
                log.debug("用户[{}]今日目标已被并发创建，使用已有记录", userId);
            }
        }
        return goal;
    }

    @Override
    public int completeGoal(Long userId, Long recordId)
    {
        BballDailyTrainingGoal goal = dailyGoalMapper.selectToday(userId);
        if (goal == null)
        {
            throw new ServiceException("今日目标不存在");
        }
        if (goal.getCompleted() != null && goal.getCompleted() == 1)
        {
            // 已完成，幂等返回成功（不重复更新数据库）
            return 1;
        }

        goal.setCompleted(1);
        goal.setCompletedAt(DateUtils.getNowDate());
        goal.setCompletedRecordId(recordId);
        int rows = dailyGoalMapper.update(goal);

        log.info("用户[{}]完成今日训练目标, goalId={}", userId, goal.getId());
        return rows;
    }

    @Override
    public List<BballDailyTrainingGoal> getCalendar(Long userId, String month)
    {
        if (month == null || month.isEmpty())
        {
            throw new ServiceException("请指定查询月份");
        }
        // 格式校验 yyyy-MM
        if (!month.matches("\\d{4}-\\d{2}"))
        {
            throw new ServiceException("月份格式不正确，应为 yyyy-MM");
        }
        return dailyGoalMapper.selectByMonth(userId, month);
    }
}
