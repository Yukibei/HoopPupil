package hoop.ballshow.dashboard.service.support;

/**
 * NBA 今日赛程状态快照。
 */
public class NbaScheduleStatusSnapshot
{
    private String scheduleDate;
    private int totalMatches;
    private int scheduledCount;
    private int liveCount;
    private int finishedCount;
    private Boolean allFinished;
    private String latestMatchTime;

    public String getScheduleDate()
    {
        return scheduleDate;
    }

    public void setScheduleDate(String scheduleDate)
    {
        this.scheduleDate = scheduleDate;
    }

    public int getTotalMatches()
    {
        return totalMatches;
    }

    public void setTotalMatches(int totalMatches)
    {
        this.totalMatches = totalMatches;
    }

    public int getScheduledCount()
    {
        return scheduledCount;
    }

    public void setScheduledCount(int scheduledCount)
    {
        this.scheduledCount = scheduledCount;
    }

    public int getLiveCount()
    {
        return liveCount;
    }

    public void setLiveCount(int liveCount)
    {
        this.liveCount = liveCount;
    }

    public int getFinishedCount()
    {
        return finishedCount;
    }

    public void setFinishedCount(int finishedCount)
    {
        this.finishedCount = finishedCount;
    }

    public Boolean getAllFinished()
    {
        return allFinished;
    }

    public void setAllFinished(Boolean allFinished)
    {
        this.allFinished = allFinished;
    }

    public String getLatestMatchTime()
    {
        return latestMatchTime;
    }

    public void setLatestMatchTime(String latestMatchTime)
    {
        this.latestMatchTime = latestMatchTime;
    }
}
