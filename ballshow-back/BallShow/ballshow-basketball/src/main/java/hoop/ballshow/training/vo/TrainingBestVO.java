package hoop.ballshow.training.vo;

import java.math.BigDecimal;

/**
 * 各模式最佳记录VO
 *
 * @author ballshow
 * @date 2026-04-03
 */
public class TrainingBestVO
{
    /** 训练模式 */
    private String mode;

    /** 最高分 */
    private Integer bestScore;

    /** 最高准确率 */
    private BigDecimal bestAccuracy;

    /** 总训练次数 */
    private Integer totalSessions;

    /** 最佳称号key */
    private String bestTitleKey;

    public String getMode()
    {
        return mode;
    }

    public void setMode(String mode)
    {
        this.mode = mode;
    }

    public Integer getBestScore()
    {
        return bestScore;
    }

    public void setBestScore(Integer bestScore)
    {
        this.bestScore = bestScore;
    }

    public BigDecimal getBestAccuracy()
    {
        return bestAccuracy;
    }

    public void setBestAccuracy(BigDecimal bestAccuracy)
    {
        this.bestAccuracy = bestAccuracy;
    }

    public Integer getTotalSessions()
    {
        return totalSessions;
    }

    public void setTotalSessions(Integer totalSessions)
    {
        this.totalSessions = totalSessions;
    }

    public String getBestTitleKey()
    {
        return bestTitleKey;
    }

    public void setBestTitleKey(String bestTitleKey)
    {
        this.bestTitleKey = bestTitleKey;
    }
}
