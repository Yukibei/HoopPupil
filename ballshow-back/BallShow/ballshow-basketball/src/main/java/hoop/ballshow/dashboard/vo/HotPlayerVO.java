package hoop.ballshow.dashboard.vo;

import java.io.Serializable;
import java.math.BigDecimal;

/**
 * 热门球员VO
 *
 * @author ballshow
 * @date 2026-03-09
 */
public class HotPlayerVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    /** 球员ID */
    private Long playerId;

    /** 球员名称 */
    private String playerName;

    /** 球队ID */
    private Long teamId;

    /** 球队名称 */
    private String teamName;

    /** 被检索次数 */
    private int searchCount;

    /** 热度指数 */
    private BigDecimal avgScore;

    public Long getPlayerId()
    {
        return playerId;
    }

    public void setPlayerId(Long playerId)
    {
        this.playerId = playerId;
    }

    public String getPlayerName()
    {
        return playerName;
    }

    public void setPlayerName(String playerName)
    {
        this.playerName = playerName;
    }

    public Long getTeamId()
    {
        return teamId;
    }

    public void setTeamId(Long teamId)
    {
        this.teamId = teamId;
    }

    public String getTeamName()
    {
        return teamName;
    }

    public void setTeamName(String teamName)
    {
        this.teamName = teamName;
    }

    public int getSearchCount()
    {
        return searchCount;
    }

    public void setSearchCount(int searchCount)
    {
        this.searchCount = searchCount;
    }

    public BigDecimal getAvgScore()
    {
        return avgScore;
    }

    public void setAvgScore(BigDecimal avgScore)
    {
        this.avgScore = avgScore;
    }
}
