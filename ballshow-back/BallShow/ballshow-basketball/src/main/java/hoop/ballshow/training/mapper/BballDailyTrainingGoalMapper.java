package hoop.ballshow.training.mapper;

import java.util.List;
import hoop.ballshow.training.domain.BballDailyTrainingGoal;
import org.apache.ibatis.annotations.Param;

/**
 * 每日训练目标Mapper接口
 *
 * @author ballshow
 * @date 2026-04-03
 */
public interface BballDailyTrainingGoalMapper
{
    /**
     * 查询用户今日目标
     *
     * @param userId 用户ID
     * @return 今日目标(可能为null)
     */
    public BballDailyTrainingGoal selectToday(@Param("userId") Long userId);

    /**
     * 查询用户指定月份的目标列表（日历视图）
     *
     * @param userId 用户ID
     * @param month  月份 yyyy-MM
     * @return 目标列表
     */
    public List<BballDailyTrainingGoal> selectByMonth(@Param("userId") Long userId,
                                                       @Param("month") String month);

    /**
     * 新增每日目标
     *
     * @param goal 目标记录
     * @return 影响行数
     */
    public int insert(BballDailyTrainingGoal goal);

    /**
     * 更新每日目标
     *
     * @param goal 目标记录
     * @return 影响行数
     */
    public int update(BballDailyTrainingGoal goal);
}
