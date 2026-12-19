package hoop.ballshow.training.service;

import java.util.List;
import hoop.ballshow.training.vo.AchievementVO;

/**
 * 训练成就Service接口
 *
 * @author ballshow
 * @date 2026-04-03
 */
public interface IBballTrainingAchievementService
{
    /**
     * 查询用户完整成就列表（已解锁+未解锁+进度）
     *
     * @param userId 用户ID
     * @return 成就VO列表
     */
    List<AchievementVO> getAchievements(Long userId);

    /**
     * 检查并解锁成就（训练结束后调用）
     *
     * @param userId   用户ID
     * @param recordId 触发记录ID
     * @return 新解锁的成就列表
     */
    List<AchievementVO> checkAndUnlock(Long userId, Long recordId);
}
