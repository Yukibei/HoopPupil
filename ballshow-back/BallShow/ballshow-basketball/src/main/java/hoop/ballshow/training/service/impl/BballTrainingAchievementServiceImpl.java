package hoop.ballshow.training.service.impl;

import java.math.BigDecimal;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.training.domain.BballTrainingAchievement;
import hoop.ballshow.training.domain.BballTrainingRecord;
import hoop.ballshow.training.mapper.BballTrainingAchievementMapper;
import hoop.ballshow.training.mapper.BballTrainingRecordMapper;
import hoop.ballshow.training.service.IBballTrainingAchievementService;
import hoop.ballshow.training.util.TrainingStreakCalculator;
import hoop.ballshow.training.vo.AchievementVO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;

/**
 * 训练成就Service实现
 *
 * @author ballshow
 * @date 2026-04-03
 */
@Service
public class BballTrainingAchievementServiceImpl implements IBballTrainingAchievementService
{
    private static final Logger log = LoggerFactory.getLogger(BballTrainingAchievementServiceImpl.class);

    @Resource
    private BballTrainingAchievementMapper achievementMapper;

    @Resource
    private BballTrainingRecordMapper recordMapper;

    // ========== 成就定义（15个） ==========

    /**
     * 成就定义内部类
     */
    private static class AchievementDef
    {
        final String key;
        final String name;
        final String icon;
        final String description;

        AchievementDef(String key, String name, String icon, String description)
        {
            this.key = key;
            this.name = name;
            this.icon = icon;
            this.description = description;
        }
    }

    /** 成就定义列表（有序） */
    private static final List<AchievementDef> ACHIEVEMENT_DEFINITIONS = new ArrayList<>();
    static
    {
        ACHIEVEMENT_DEFINITIONS.add(new AchievementDef("first_session",    "初次训练",     "\uD83C\uDFAF", "完成第一次训练"));
        ACHIEVEMENT_DEFINITIONS.add(new AchievementDef("sessions_10",      "训练达人",     "\uD83D\uDD25", "累计完成10次训练"));
        ACHIEVEMENT_DEFINITIONS.add(new AchievementDef("sessions_50",      "训练狂人",     "\uD83D\uDCAA", "累计完成50次训练"));
        ACHIEVEMENT_DEFINITIONS.add(new AchievementDef("sessions_100",     "训练传奇",     "\uD83C\uDFC6", "累计完成100次训练"));
        ACHIEVEMENT_DEFINITIONS.add(new AchievementDef("streak_3",         "三日坚持",     "\uD83D\uDD25", "连续训练3天"));
        ACHIEVEMENT_DEFINITIONS.add(new AchievementDef("streak_7",         "一周不懈",     "\u2B50",       "连续训练7天"));
        ACHIEVEMENT_DEFINITIONS.add(new AchievementDef("streak_30",        "月度坚持",     "\uD83D\uDC51", "连续训练30天"));
        ACHIEVEMENT_DEFINITIONS.add(new AchievementDef("combo_10",         "连击高手",     "\u26A1",       "单次训练达成10连击"));
        ACHIEVEMENT_DEFINITIONS.add(new AchievementDef("combo_20",         "连击大师",     "\uD83C\uDF1F", "单次训练达成20连击"));
        ACHIEVEMENT_DEFINITIONS.add(new AchievementDef("score_200",        "得分能手",     "\uD83C\uDFC0", "单次训练得分超过200"));
        ACHIEVEMENT_DEFINITIONS.add(new AchievementDef("score_500",        "得分王者",     "\uD83D\uDC8E", "单次训练得分超过500"));
        ACHIEVEMENT_DEFINITIONS.add(new AchievementDef("accuracy_90",      "精准射手",     "\uD83C\uDFAF", "单次训练准确率达到90%"));
        ACHIEVEMENT_DEFINITIONS.add(new AchievementDef("all_modes_tried",  "全面发展",     "\uD83C\uDF1F", "体验全部4种以上训练模式"));
        ACHIEVEMENT_DEFINITIONS.add(new AchievementDef("multi_mode_day",   "多面手",       "\uD83C\uDFAD", "一天内训练3种以上不同模式"));
        ACHIEVEMENT_DEFINITIONS.add(new AchievementDef("duration_60min",   "一小时战士",   "\u23F0",       "单日训练时长累计超过60分钟"));
    }

    @Override
    public List<AchievementVO> getAchievements(Long userId)
    {
        // 查询已解锁的成就
        List<BballTrainingAchievement> unlocked = achievementMapper.selectByUserId(userId);
        Map<String, BballTrainingAchievement> unlockedMap = new HashMap<>();
        for (BballTrainingAchievement a : unlocked)
        {
            unlockedMap.put(a.getAchievementKey(), a);
        }

        // 构建完整列表（已解锁+未解锁+进度）
        List<AchievementVO> result = new ArrayList<>();
        for (AchievementDef def : ACHIEVEMENT_DEFINITIONS)
        {
            AchievementVO vo = new AchievementVO();
            vo.setAchievementKey(def.key);
            vo.setName(def.name);
            vo.setIcon(def.icon);
            vo.setDescription(def.description);

            BballTrainingAchievement record = unlockedMap.get(def.key);
            if (record != null)
            {
                vo.setUnlocked(true);
                vo.setUnlockedAt(new SimpleDateFormat("yyyy-MM-dd").format(record.getUnlockedAt()));
                vo.setProgress(1.0);
            }
            else
            {
                vo.setUnlocked(false);
                vo.setProgress(calcProgress(userId, def.key));
            }
            result.add(vo);
        }
        return result;
    }

    @Override
    public List<AchievementVO> checkAndUnlock(Long userId, Long recordId)
    {
        // 获取触发记录
        BballTrainingRecord record = recordMapper.selectById(recordId);
        if (record == null)
        {
            return new ArrayList<>();
        }

        // 一次性加载已解锁成就 key 集合，避免 N+1 逐条查询
        List<BballTrainingAchievement> unlocked = achievementMapper.selectByUserId(userId);
        java.util.Set<String> unlockedKeys = new java.util.HashSet<>();
        for (BballTrainingAchievement a : unlocked)
        {
            unlockedKeys.add(a.getAchievementKey());
        }

        // 预加载公共统计数据，避免 isConditionMet 中重复查询
        AchievementCheckContext ctx = new AchievementCheckContext();
        ctx.totalSessions = recordMapper.selectTotalSessions(userId);
        ctx.currentStreak = calcCurrentStreakForUser(userId);
        ctx.distinctModes = recordMapper.selectDistinctModes(userId);
        ctx.todayModeCount = recordMapper.selectTodayModeCount(userId);
        ctx.todayTotalDuration = recordMapper.selectTodayTotalDuration(userId);

        List<AchievementVO> newlyUnlocked = new ArrayList<>();
        Date now = DateUtils.getNowDate();

        for (AchievementDef def : ACHIEVEMENT_DEFINITIONS)
        {
            // 已解锁则跳过（内存判断，0 次 DB 查询）
            if (unlockedKeys.contains(def.key))
            {
                continue;
            }

            // 判定条件（使用预加载上下文）
            if (isConditionMet(ctx, def.key, record))
            {
                // 解锁成就
                BballTrainingAchievement achievement = new BballTrainingAchievement();
                achievement.setUserId(userId);
                achievement.setAchievementKey(def.key);
                achievement.setUnlockedAt(now);
                achievement.setTriggerRecordId(recordId);
                achievement.setCreateTime(now);
                achievementMapper.insert(achievement);

                // 加入返回列表
                AchievementVO vo = new AchievementVO();
                vo.setAchievementKey(def.key);
                vo.setName(def.name);
                vo.setIcon(def.icon);
                vo.setDescription(def.description);
                vo.setUnlocked(true);
                vo.setUnlockedAt(new SimpleDateFormat("yyyy-MM-dd").format(now));
                vo.setProgress(1.0);
                newlyUnlocked.add(vo);

                log.info("用户[{}]解锁成就: {}", userId, def.key);
            }
        }
        return newlyUnlocked;
    }

    // ========== 预加载上下文 ==========

    /**
     * 成就检查上下文（预加载统计数据，避免循环内重复查询）
     */
    private static class AchievementCheckContext
    {
        int totalSessions;
        int currentStreak;
        List<String> distinctModes;
        int todayModeCount;
        int todayTotalDuration;
    }

    // ========== 私有方法 ==========

    /**
     * 判定成就条件是否满足（使用预加载上下文，0 次额外 DB 查询）
     */
    private boolean isConditionMet(AchievementCheckContext ctx, String key, BballTrainingRecord record)
    {
        switch (key)
        {
            case "first_session":
                return ctx.totalSessions >= 1;

            case "sessions_10":
                return ctx.totalSessions >= 10;

            case "sessions_50":
                return ctx.totalSessions >= 50;

            case "sessions_100":
                return ctx.totalSessions >= 100;

            case "streak_3":
                return ctx.currentStreak >= 3;

            case "streak_7":
                return ctx.currentStreak >= 7;

            case "streak_30":
                return ctx.currentStreak >= 30;

            case "combo_10":
                return record.getMaxCombo() != null && record.getMaxCombo() >= 10;

            case "combo_20":
                return record.getMaxCombo() != null && record.getMaxCombo() >= 20;

            case "score_200":
                return record.getScore() != null && record.getScore() >= 200;

            case "score_500":
                return record.getScore() != null && record.getScore() >= 500;

            case "accuracy_90":
                return record.getAccuracy() != null
                    && record.getAccuracy().compareTo(new BigDecimal("90")) >= 0;

            case "all_modes_tried":
                return ctx.distinctModes.size() >= 4;

            case "multi_mode_day":
                return ctx.todayModeCount >= 3;

            case "duration_60min":
                return ctx.todayTotalDuration >= 3600;

            default:
                return false;
        }
    }

    /**
     * 计算成就进度（0.0~1.0）
     */
    private Double calcProgress(Long userId, String key)
    {
        switch (key)
        {
            case "first_session":
                return Math.min(1.0, recordMapper.selectTotalSessions(userId) / 1.0);

            case "sessions_10":
                return Math.min(1.0, recordMapper.selectTotalSessions(userId) / 10.0);

            case "sessions_50":
                return Math.min(1.0, recordMapper.selectTotalSessions(userId) / 50.0);

            case "sessions_100":
                return Math.min(1.0, recordMapper.selectTotalSessions(userId) / 100.0);

            case "streak_3":
                return Math.min(1.0, calcCurrentStreakForUser(userId) / 3.0);

            case "streak_7":
                return Math.min(1.0, calcCurrentStreakForUser(userId) / 7.0);

            case "streak_30":
                return Math.min(1.0, calcCurrentStreakForUser(userId) / 30.0);

            case "all_modes_tried":
                return Math.min(1.0, recordMapper.selectDistinctModes(userId).size() / 4.0);

            case "multi_mode_day":
                return Math.min(1.0, recordMapper.selectTodayModeCount(userId) / 3.0);

            case "duration_60min":
                return Math.min(1.0, recordMapper.selectTodayTotalDuration(userId) / 3600.0);

            // combo/score/accuracy 类成就无法衡量全局进度，返回0
            default:
                return 0.0;
        }
    }

    /**
     * 计算当前连续天数（委托给共享工具类）
     */
    private int calcCurrentStreakForUser(Long userId)
    {
        List<String> dates = recordMapper.selectDistinctDates(userId);
        return TrainingStreakCalculator.calcCurrentStreak(dates);
    }
}
