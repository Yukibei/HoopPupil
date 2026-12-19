package hoop.ballshow.training.vo;

import java.math.BigDecimal;

/**
 * 训练趋势数据VO（按天聚合）
 *
 * @author ballshow
 * @date 2026-04-03
 */
public class TrainingTrendVO
{
    /** 日期 yyyy-MM-dd */
    private String date;

    /** 当天训练次数 */
    private Integer sessions;

    /** 当天最高分 */
    private Integer bestScore;

    /** 当天平均准确率 */
    private BigDecimal avgAccuracy;

    /** 当天总训练时长(秒) */
    private Integer totalDurationSec;

    public String getDate()
    {
        return date;
    }

    public void setDate(String date)
    {
        this.date = date;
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

    public BigDecimal getAvgAccuracy()
    {
        return avgAccuracy;
    }

    public void setAvgAccuracy(BigDecimal avgAccuracy)
    {
        this.avgAccuracy = avgAccuracy;
    }

    public Integer getTotalDurationSec()
    {
        return totalDurationSec;
    }

    public void setTotalDurationSec(Integer totalDurationSec)
    {
        this.totalDurationSec = totalDurationSec;
    }
}
