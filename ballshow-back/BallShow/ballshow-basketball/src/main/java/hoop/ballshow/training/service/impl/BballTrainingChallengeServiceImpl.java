package hoop.ballshow.training.service.impl;

import java.math.BigDecimal;
import java.util.Calendar;
import java.util.Date;
import java.util.List;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.training.domain.BballTrainingChallenge;
import hoop.ballshow.training.domain.BballTrainingRecord;
import hoop.ballshow.training.mapper.BballTrainingChallengeMapper;
import hoop.ballshow.training.mapper.BballTrainingRecordMapper;
import hoop.ballshow.training.service.IBballTrainingChallengeService;
import hoop.ballshow.training.vo.ChallengeResultVO;
import hoop.ballshow.training.vo.ChallengeVO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 训练挑战Service实现
 *
 * @author ballshow
 * @date 2026-04-03
 */
@Service
public class BballTrainingChallengeServiceImpl implements IBballTrainingChallengeService
{
    /** 挑战默认过期时间（小时） */
    private static final int EXPIRES_HOURS = 48;

    @Autowired
    private BballTrainingChallengeMapper challengeMapper;

    @Autowired
    private BballTrainingRecordMapper recordMapper;

    @Override
    @Transactional
    public Long createChallenge(Long challengerId, Long challengedId, String mode,
                                int difficulty, Long recordId)
    {
        // 1. 参数校验
        if (challengerId == null)
        {
            throw new ServiceException("发起者ID不能为空");
        }
        if (mode == null || mode.isEmpty())
        {
            throw new ServiceException("训练模式不能为空");
        }
        if (difficulty < 1 || difficulty > 3)
        {
            throw new ServiceException("难度等级必须在1-3之间");
        }
        if (recordId == null)
        {
            throw new ServiceException("必须关联一条训练记录");
        }
        if (challengedId != null && challengedId.equals(challengerId))
        {
            throw new ServiceException("不能挑战自己");
        }

        // 2. 获取发起者训练记录
        BballTrainingRecord record = recordMapper.selectById(recordId);
        if (record == null)
        {
            throw new ServiceException("关联的训练记录不存在");
        }
        if (!challengerId.equals(record.getUserId()))
        {
            throw new ServiceException("只能使用自己的训练记录发起挑战");
        }

        // 3. 构建挑战对象
        BballTrainingChallenge challenge = new BballTrainingChallenge();
        challenge.setChallengerId(challengerId);
        challenge.setChallengedId(challengedId);
        challenge.setMode(mode);
        challenge.setDifficulty(difficulty);
        challenge.setChallengerScore(record.getScore() != null ? record.getScore() : 0);
        challenge.setChallengerAccuracy(record.getAccuracy() != null ? record.getAccuracy() : BigDecimal.ZERO);
        challenge.setChallengerMaxCombo(record.getMaxCombo() != null ? record.getMaxCombo() : 0);
        challenge.setChallengerRecordId(recordId);
        challenge.setStatus("pending");

        // 4. 设置过期时间: now + 48h
        Calendar cal = Calendar.getInstance();
        cal.add(Calendar.HOUR_OF_DAY, EXPIRES_HOURS);
        challenge.setExpiresAt(cal.getTime());

        challenge.setCreateTime(DateUtils.getNowDate());

        // 5. 入库
        challengeMapper.insert(challenge);
        return challenge.getChallengeId();
    }

    @Override
    @Transactional
    public int acceptChallenge(Long userId, Long challengeId)
    {
        // 1. 查询挑战
        BballTrainingChallenge challenge = getValidChallenge(challengeId);

        // 2. 状态校验
        if (!"pending".equals(challenge.getStatus()))
        {
            throw new ServiceException("该挑战当前状态不允许接受");
        }

        // 3. 过期检查
        checkExpired(challenge);

        // 4. 权限校验: 被挑战者本人 或 公开挑战任何人可接受
        if (challenge.getChallengedId() != null && !challenge.getChallengedId().equals(userId))
        {
            throw new ServiceException("你不是该挑战的应战对象");
        }
        if (challenge.getChallengerId().equals(userId))
        {
            throw new ServiceException("不能接受自己发起的挑战");
        }

        // 5. 更新状态
        BballTrainingChallenge update = new BballTrainingChallenge();
        update.setChallengeId(challengeId);
        update.setStatus("accepted");
        // 公开挑战接受时，记录应战者ID
        if (challenge.getChallengedId() == null)
        {
            update.setChallengedId(userId);
        }
        update.setUpdateTime(DateUtils.getNowDate());
        return challengeMapper.update(update);
    }

    @Override
    @Transactional
    public int completeChallenge(Long userId, Long challengeId, Long recordId)
    {
        // 1. 查询挑战
        BballTrainingChallenge challenge = getValidChallenge(challengeId);

        // 2. 状态校验
        if (!"accepted".equals(challenge.getStatus()))
        {
            throw new ServiceException("该挑战当前状态不允许提交成绩");
        }

        // 3. 过期检查
        checkExpired(challenge);

        // 4. 权限校验: 必须是应战者
        if (!userId.equals(challenge.getChallengedId()))
        {
            throw new ServiceException("只有应战者才能提交成绩");
        }

        // 5. 获取应战者训练记录
        if (recordId == null)
        {
            throw new ServiceException("必须关联一条训练记录");
        }
        BballTrainingRecord record = recordMapper.selectById(recordId);
        if (record == null)
        {
            throw new ServiceException("关联的训练记录不存在");
        }
        if (!userId.equals(record.getUserId()))
        {
            throw new ServiceException("只能使用自己的训练记录");
        }

        // 6. 填入应战者成绩
        BballTrainingChallenge update = new BballTrainingChallenge();
        update.setChallengeId(challengeId);
        update.setChallengedScore(record.getScore() != null ? record.getScore() : 0);
        update.setChallengedAccuracy(record.getAccuracy() != null ? record.getAccuracy() : BigDecimal.ZERO);
        update.setChallengedMaxCombo(record.getMaxCombo() != null ? record.getMaxCombo() : 0);
        update.setChallengedRecordId(recordId);
        update.setStatus("completed");
        update.setCompletedAt(DateUtils.getNowDate());
        update.setUpdateTime(DateUtils.getNowDate());

        // 7. 判定胜负: score → accuracy → max_combo → 平局
        Long winnerId = determineWinner(
                challenge.getChallengerId(),
                challenge.getChallengerScore() != null ? challenge.getChallengerScore() : 0,
                challenge.getChallengerAccuracy() != null ? challenge.getChallengerAccuracy() : BigDecimal.ZERO,
                challenge.getChallengerMaxCombo() != null ? challenge.getChallengerMaxCombo() : 0,
                challenge.getChallengedId(),
                record.getScore() != null ? record.getScore() : 0,
                record.getAccuracy() != null ? record.getAccuracy() : BigDecimal.ZERO,
                record.getMaxCombo() != null ? record.getMaxCombo() : 0
        );
        update.setWinnerId(winnerId);

        return challengeMapper.update(update);
    }

    @Override
    public ChallengeVO getChallenge(Long challengeId)
    {
        // 先更新过期状态
        challengeMapper.updateExpiredChallenges();

        ChallengeVO vo = challengeMapper.selectVoById(challengeId);
        if (vo == null)
        {
            throw new ServiceException("挑战记录不存在");
        }
        return vo;
    }

    @Override
    public List<ChallengeVO> getMyChallenges(Long userId, String role)
    {
        // 先更新过期状态
        challengeMapper.updateExpiredChallenges();

        if ("sent".equals(role))
        {
            return challengeMapper.selectSentList(userId);
        }
        else if ("received".equals(role))
        {
            return challengeMapper.selectReceivedList(userId);
        }
        else
        {
            return challengeMapper.selectAllList(userId);
        }
    }

    @Override
    public ChallengeResultVO getResult(Long challengeId)
    {
        ChallengeVO vo = getChallenge(challengeId);
        if (!"completed".equals(vo.getStatus()))
        {
            throw new ServiceException("该挑战尚未完成，无法查看结果");
        }

        ChallengeResultVO result = new ChallengeResultVO();
        result.setChallengeId(challengeId);

        // 发起者信息
        result.setChallengerId(vo.getChallengerId());
        result.setChallengerName(vo.getChallengerName());
        result.setChallengerAvatar(vo.getChallengerAvatar());
        result.setChallengerScore(vo.getChallengerScore());
        result.setChallengerAccuracy(vo.getChallengerAccuracy());
        result.setChallengerMaxCombo(vo.getChallengerMaxCombo());

        // 应战者信息
        result.setChallengedId(vo.getChallengedId());
        result.setChallengedName(vo.getChallengedName());
        result.setChallengedAvatar(vo.getChallengedAvatar());
        result.setChallengedScore(vo.getChallengedScore());
        result.setChallengedAccuracy(vo.getChallengedAccuracy());
        result.setChallengedMaxCombo(vo.getChallengedMaxCombo());

        // 胜负
        result.setWinnerId(vo.getWinnerId());
        boolean isDraw = vo.getWinnerId() == null;
        result.setIsDraw(isDraw);
        if (!isDraw)
        {
            Long loserId = vo.getWinnerId().equals(vo.getChallengerId())
                    ? vo.getChallengedId() : vo.getChallengerId();
            result.setLoserId(loserId);
        }

        // 判定依据
        result.setDecidedBy(determineDecidedBy(vo));

        // 差距分析
        int s1 = vo.getChallengerScore() != null ? vo.getChallengerScore() : 0;
        int s2 = vo.getChallengedScore() != null ? vo.getChallengedScore() : 0;
        result.setScoreDiff(Math.abs(s1 - s2));

        BigDecimal a1 = vo.getChallengerAccuracy() != null ? vo.getChallengerAccuracy() : BigDecimal.ZERO;
        BigDecimal a2 = vo.getChallengedAccuracy() != null ? vo.getChallengedAccuracy() : BigDecimal.ZERO;
        result.setAccuracyDiff(a1.subtract(a2).abs());

        int c1 = vo.getChallengerMaxCombo() != null ? vo.getChallengerMaxCombo() : 0;
        int c2 = vo.getChallengedMaxCombo() != null ? vo.getChallengedMaxCombo() : 0;
        result.setComboDiff(Math.abs(c1 - c2));

        return result;
    }

    @Override
    @Transactional
    public int cancelChallenge(Long userId, Long challengeId)
    {
        BballTrainingChallenge challenge = getValidChallenge(challengeId);

        // 只有发起者可以取消
        if (!userId.equals(challenge.getChallengerId()))
        {
            throw new ServiceException("只有挑战发起者可以取消");
        }

        // 已完成的不可取消
        if ("completed".equals(challenge.getStatus()))
        {
            throw new ServiceException("已完成的挑战无法取消");
        }

        BballTrainingChallenge update = new BballTrainingChallenge();
        update.setChallengeId(challengeId);
        update.setStatus("cancelled");
        update.setUpdateTime(DateUtils.getNowDate());
        return challengeMapper.update(update);
    }

    // ======================== 私有方法 ========================

    /**
     * 获取有效挑战（非删除状态）
     */
    private BballTrainingChallenge getValidChallenge(Long challengeId)
    {
        if (challengeId == null)
        {
            throw new ServiceException("挑战ID不能为空");
        }
        BballTrainingChallenge challenge = challengeMapper.selectById(challengeId);
        if (challenge == null)
        {
            throw new ServiceException("挑战记录不存在");
        }
        return challenge;
    }

    /**
     * 检查挑战是否已过期，如果过期则更新状态并抛异常
     */
    private void checkExpired(BballTrainingChallenge challenge)
    {
        if (challenge.getExpiresAt() != null && new Date().after(challenge.getExpiresAt()))
        {
            // 更新为过期状态
            BballTrainingChallenge update = new BballTrainingChallenge();
            update.setChallengeId(challenge.getChallengeId());
            update.setStatus("expired");
            update.setUpdateTime(DateUtils.getNowDate());
            challengeMapper.update(update);
            throw new ServiceException("该挑战已过期");
        }
    }

    /**
     * 判定胜负
     * 规则: score高者赢 → 平分看accuracy → 再平看max_combo → 全平算平局
     *
     * @return 胜者ID，null表示平局
     */
    private Long determineWinner(Long id1, int score1, BigDecimal acc1, int combo1,
                                 Long id2, int score2, BigDecimal acc2, int combo2)
    {
        // 比较得分
        if (score1 > score2)
        {
            return id1;
        }
        if (score2 > score1)
        {
            return id2;
        }

        // 得分相同，比较准确率
        int accCmp = acc1.compareTo(acc2);
        if (accCmp > 0)
        {
            return id1;
        }
        if (accCmp < 0)
        {
            return id2;
        }

        // 准确率也相同，比较最高连击
        if (combo1 > combo2)
        {
            return id1;
        }
        if (combo2 > combo1)
        {
            return id2;
        }

        // 全部相同，平局
        return null;
    }

    /**
     * 确定胜负的判定依据
     */
    private String determineDecidedBy(ChallengeVO vo)
    {
        int s1 = vo.getChallengerScore() != null ? vo.getChallengerScore() : 0;
        int s2 = vo.getChallengedScore() != null ? vo.getChallengedScore() : 0;
        if (s1 != s2)
        {
            return "score";
        }

        BigDecimal a1 = vo.getChallengerAccuracy() != null ? vo.getChallengerAccuracy() : BigDecimal.ZERO;
        BigDecimal a2 = vo.getChallengedAccuracy() != null ? vo.getChallengedAccuracy() : BigDecimal.ZERO;
        if (a1.compareTo(a2) != 0)
        {
            return "accuracy";
        }

        int c1 = vo.getChallengerMaxCombo() != null ? vo.getChallengerMaxCombo() : 0;
        int c2 = vo.getChallengedMaxCombo() != null ? vo.getChallengedMaxCombo() : 0;
        if (c1 != c2)
        {
            return "max_combo";
        }

        return "draw";
    }
}
