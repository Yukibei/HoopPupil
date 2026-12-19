package hoop.ballshow.training.service;

import java.util.List;
import hoop.ballshow.training.domain.BballDailyTrainingGoal;

/**
 * 每日训练目标Service接口
 *
 * @author ballshow
 * @date 2026-04-03
 */
public interface IBballDailyTrainingGoalService
{
    /**
     * 获取用户今日目标（不存在则自动创建默认目标）
     *
     * @param userId 用户ID
     * @return 今日目标
     */
    BballDailyTrainingGoal getTodayGoal(Long userId);

    /**
     * 标记今日目标完成
     *
     * @param userId   用户ID
     * @param recordId 完成关联的记录ID(可为null)
     * @return 影响行数
     */
    int completeGoal(Long userId, Long recordId);

    /**
     * 查询打卡日历
     *
     * @param userId 用户ID
     * @param month  月份 yyyy-MM
     * @return 目标列表
     */
    List<BballDailyTrainingGoal> getCalendar(Long userId, String month);
}
