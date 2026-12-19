package hoop.ballshow.training.mapper;

import java.util.List;
import hoop.ballshow.training.domain.BballTrainingAchievement;
import org.apache.ibatis.annotations.Param;

/**
 * 训练成就Mapper接口
 *
 * @author ballshow
 * @date 2026-04-03
 */
public interface BballTrainingAchievementMapper
{
    /**
     * 查询用户所有已解锁成就
     *
     * @param userId 用户ID
     * @return 成就列表
     */
    public List<BballTrainingAchievement> selectByUserId(@Param("userId") Long userId);

    /**
     * 查询用户指定成就
     *
     * @param userId         用户ID
     * @param achievementKey 成就标识
     * @return 成就记录(null表示未解锁)
     */
    public BballTrainingAchievement selectByUserAndKey(@Param("userId") Long userId,
                                                       @Param("achievementKey") String achievementKey);

    /**
     * 新增成就记录
     *
     * @param achievement 成就记录
     * @return 影响行数
     */
    public int insert(BballTrainingAchievement achievement);
}
