package hoop.ballshow.training.service;

import java.util.List;
import hoop.ballshow.training.vo.ChallengeVO;
import hoop.ballshow.training.vo.ChallengeResultVO;

/**
 * 训练挑战Service接口
 *
 * @author ballshow
 * @date 2026-04-03
 */
public interface IBballTrainingChallengeService
{
    /**
     * 发起挑战
     *
     * @param challengerId 发起者用户ID
     * @param challengedId 被挑战者用户ID（null=公开挑战）
     * @param mode         训练模式
     * @param difficulty   难度等级
     * @param recordId     关联训练记录ID
     * @return 挑战ID
     */
    Long createChallenge(Long challengerId, Long challengedId, String mode, int difficulty, Long recordId);

    /**
     * 接受挑战
     *
     * @param userId      当前用户ID
     * @param challengeId 挑战ID
     * @return 影响行数
     */
    int acceptChallenge(Long userId, Long challengeId);

    /**
     * 提交应战成绩（完成挑战）
     *
     * @param userId      当前用户ID
     * @param challengeId 挑战ID
     * @param recordId    应战训练记录ID
     * @return 影响行数
     */
    int completeChallenge(Long userId, Long challengeId, Long recordId);

    /**
     * 查询挑战详情
     *
     * @param challengeId 挑战ID
     * @return 挑战VO
     */
    ChallengeVO getChallenge(Long challengeId);

    /**
     * 查询我的挑战列表
     *
     * @param userId 当前用户ID
     * @param role   角色: sent-发出的 / received-收到的 / all-全部
     * @return 挑战VO列表
     */
    List<ChallengeVO> getMyChallenges(Long userId, String role);

    /**
     * 查询对战结果
     *
     * @param challengeId 挑战ID
     * @return 对战结果VO
     */
    ChallengeResultVO getResult(Long challengeId);

    /**
     * 取消挑战
     *
     * @param userId      当前用户ID
     * @param challengeId 挑战ID
     * @return 影响行数
     */
    int cancelChallenge(Long userId, Long challengeId);
}
