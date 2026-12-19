package hoop.ballshow.training.mapper;

import java.util.List;
import hoop.ballshow.training.domain.BballTrainingChallenge;
import hoop.ballshow.training.vo.ChallengeVO;
import org.apache.ibatis.annotations.Param;

/**
 * 训练挑战Mapper接口
 *
 * @author ballshow
 * @date 2026-04-03
 */
public interface BballTrainingChallengeMapper
{
    /**
     * 查询挑战详情
     *
     * @param challengeId 挑战ID
     * @return 挑战对象
     */
    public BballTrainingChallenge selectById(Long challengeId);

    /**
     * 查询挑战详情（含双方用户信息 JOIN sys_user）
     *
     * @param challengeId 挑战ID
     * @return 挑战VO
     */
    public ChallengeVO selectVoById(Long challengeId);

    /**
     * 查询用户发出的挑战列表
     *
     * @param userId 用户ID
     * @return 挑战VO列表
     */
    public List<ChallengeVO> selectSentList(@Param("userId") Long userId);

    /**
     * 查询用户收到的挑战列表
     *
     * @param userId 用户ID
     * @return 挑战VO列表
     */
    public List<ChallengeVO> selectReceivedList(@Param("userId") Long userId);

    /**
     * 查询用户所有相关挑战列表
     *
     * @param userId 用户ID
     * @return 挑战VO列表
     */
    public List<ChallengeVO> selectAllList(@Param("userId") Long userId);

    /**
     * 新增挑战
     *
     * @param challenge 挑战对象
     * @return 影响行数
     */
    public int insert(BballTrainingChallenge challenge);

    /**
     * 更新挑战
     *
     * @param challenge 挑战对象
     * @return 影响行数
     */
    public int update(BballTrainingChallenge challenge);

    /**
     * 批量更新过期挑战状态
     *
     * @return 影响行数
     */
    public int updateExpiredChallenges();
}
