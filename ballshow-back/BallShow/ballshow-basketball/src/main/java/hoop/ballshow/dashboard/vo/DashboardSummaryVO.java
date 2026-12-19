package hoop.ballshow.dashboard.vo;

import java.io.Serializable;

/**
 * 数据大屏汇总统计VO
 *
 * @author ballshow
 * @date 2026-03-09
 */
public class DashboardSummaryVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    /** 球员总数 */
    private int playerCount;

    /** 球队总数 */
    private int teamCount;

    /** 比赛场次 */
    private int matchCount;

    /** 图库总量 */
    private int galleryCount;

    /** 今日检索次数 */
    private int todaySearchCount;

    /** 累计检索总数 */
    private int totalSearchCount;

    /** 社区帖子数 */
    private int postCount;

    /** 今日活跃用户数 */
    private int todayActiveUsers;

    /** ReID 任务总数 */
    private int reidTaskCount;

    /** 视频任务总数 */
    private int videoTaskCount;

    /** 人工纠偏总数 */
    private int feedbackCount;

    /** 检索成功率(%) */
    private int successRate;

    /** 平均响应时间(ms) */
    private long avgResponseTime;

    /** 总交易数 */
    private int tradeCount;

    /** 已完成交易数 */
    private int completedTradeCount;

    /** 已完成交易总金额 */
    private Double totalTradeAmount;

    public int getPlayerCount()
    {
        return playerCount;
    }

    public void setPlayerCount(int playerCount)
    {
        this.playerCount = playerCount;
    }

    public int getTeamCount()
    {
        return teamCount;
    }

    public void setTeamCount(int teamCount)
    {
        this.teamCount = teamCount;
    }

    public int getMatchCount()
    {
        return matchCount;
    }

    public void setMatchCount(int matchCount)
    {
        this.matchCount = matchCount;
    }

    public int getGalleryCount()
    {
        return galleryCount;
    }

    public void setGalleryCount(int galleryCount)
    {
        this.galleryCount = galleryCount;
    }

    public int getTodaySearchCount()
    {
        return todaySearchCount;
    }

    public void setTodaySearchCount(int todaySearchCount)
    {
        this.todaySearchCount = todaySearchCount;
    }

    public int getTotalSearchCount()
    {
        return totalSearchCount;
    }

    public void setTotalSearchCount(int totalSearchCount)
    {
        this.totalSearchCount = totalSearchCount;
    }

    public int getPostCount()
    {
        return postCount;
    }

    public void setPostCount(int postCount)
    {
        this.postCount = postCount;
    }

    public int getTodayActiveUsers()
    {
        return todayActiveUsers;
    }

    public void setTodayActiveUsers(int todayActiveUsers)
    {
        this.todayActiveUsers = todayActiveUsers;
    }

    public int getReidTaskCount()
    {
        return reidTaskCount;
    }

    public void setReidTaskCount(int reidTaskCount)
    {
        this.reidTaskCount = reidTaskCount;
    }

    public int getVideoTaskCount()
    {
        return videoTaskCount;
    }

    public void setVideoTaskCount(int videoTaskCount)
    {
        this.videoTaskCount = videoTaskCount;
    }

    public int getFeedbackCount()
    {
        return feedbackCount;
    }

    public void setFeedbackCount(int feedbackCount)
    {
        this.feedbackCount = feedbackCount;
    }

    public int getSuccessRate()
    {
        return successRate;
    }

    public void setSuccessRate(int successRate)
    {
        this.successRate = successRate;
    }

    public long getAvgResponseTime()
    {
        return avgResponseTime;
    }

    public void setAvgResponseTime(long avgResponseTime)
    {
        this.avgResponseTime = avgResponseTime;
    }

    public int getTradeCount()
    {
        return tradeCount;
    }

    public void setTradeCount(int tradeCount)
    {
        this.tradeCount = tradeCount;
    }

    public int getCompletedTradeCount()
    {
        return completedTradeCount;
    }

    public void setCompletedTradeCount(int completedTradeCount)
    {
        this.completedTradeCount = completedTradeCount;
    }

    public Double getTotalTradeAmount()
    {
        return totalTradeAmount;
    }

    public void setTotalTradeAmount(Double totalTradeAmount)
    {
        this.totalTradeAmount = totalTradeAmount;
    }
}
