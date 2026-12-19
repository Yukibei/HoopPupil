package hoop.ballshow.training.vo;

import java.util.List;

/**
 * 训练总统计VO
 *
 * @author ballshow
 * @date 2026-04-03
 */
public class TrainingSummaryVO
{
    /** 总训练次数 */
    private Integer totalSessions;

    /** 总训练时长(分钟) */
    private Integer totalDurationMin;

    /** 当前连续训练天数 */
    private Integer currentStreak;

    /** 最长连续训练天数 */
    private Integer longestStreak;

    /** 各模式统计 */
    private List<ModeStatItem> modeStats;

    /**
     * 各模式统计项
     */
    public static class ModeStatItem
    {
        /** 训练模式 */
        private String mode;

        /** 训练次数 */
        private Integer sessions;

        /** 最高分 */
        private Integer bestScore;

        /** 平均分 */
        private Integer avgScore;

        public String getMode()
        {
            return mode;
        }

        public void setMode(String mode)
        {
            this.mode = mode;
        }

        public Integer getSessions()
        {
            return sessions;
        }

        public void setSessions(Integer sessions)
        {
            this.sessions = sessions;
        }

        public Integer getBestScore()
        {
            return bestScore;
        }

        public void setBestScore(Integer bestScore)
        {
            this.bestScore = bestScore;
        }

        public Integer getAvgScore()
        {
            return avgScore;
        }

        public void setAvgScore(Integer avgScore)
        {
            this.avgScore = avgScore;
        }
    }

    public Integer getTotalSessions()
    {
        return totalSessions;
    }

    public void setTotalSessions(Integer totalSessions)
    {
        this.totalSessions = totalSessions;
    }

    public Integer getTotalDurationMin()
    {
        return totalDurationMin;
    }

    public void setTotalDurationMin(Integer totalDurationMin)
    {
        this.totalDurationMin = totalDurationMin;
    }

    public Integer getCurrentStreak()
    {
        return currentStreak;
    }

    public void setCurrentStreak(Integer currentStreak)
    {
        this.currentStreak = currentStreak;
    }

    public Integer getLongestStreak()
    {
        return longestStreak;
    }

    public void setLongestStreak(Integer longestStreak)
    {
        this.longestStreak = longestStreak;
    }

    public List<ModeStatItem> getModeStats()
    {
        return modeStats;
    }

    public void setModeStats(List<ModeStatItem> modeStats)
    {
        this.modeStats = modeStats;
    }
}
