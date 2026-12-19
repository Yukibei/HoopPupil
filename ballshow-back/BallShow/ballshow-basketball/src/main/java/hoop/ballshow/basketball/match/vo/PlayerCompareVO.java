package hoop.ballshow.basketball.match.vo;

import java.io.Serializable;
import java.math.BigDecimal;

/**
 * 球员PK对比数据VO（全部场次平均值）
 *
 * @author ballshow
 * @date 2026-03-09
 */
public class PlayerCompareVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    private Long playerId;
    private String playerName;
    private String teamName;
    private BigDecimal avgPoints;
    private BigDecimal avgRebounds;
    private BigDecimal avgAssists;
    private BigDecimal avgSteals;
    private BigDecimal avgBlocks;
    private BigDecimal fgPct;
    private BigDecimal threePct;
    private BigDecimal ftPct;
    private int gamesPlayed;

    public Long getPlayerId() { return playerId; }
    public void setPlayerId(Long playerId) { this.playerId = playerId; }

    public String getPlayerName() { return playerName; }
    public void setPlayerName(String playerName) { this.playerName = playerName; }

    public String getTeamName() { return teamName; }
    public void setTeamName(String teamName) { this.teamName = teamName; }

    public BigDecimal getAvgPoints() { return avgPoints; }
    public void setAvgPoints(BigDecimal avgPoints) { this.avgPoints = avgPoints; }

    public BigDecimal getAvgRebounds() { return avgRebounds; }
    public void setAvgRebounds(BigDecimal avgRebounds) { this.avgRebounds = avgRebounds; }

    public BigDecimal getAvgAssists() { return avgAssists; }
    public void setAvgAssists(BigDecimal avgAssists) { this.avgAssists = avgAssists; }

    public BigDecimal getAvgSteals() { return avgSteals; }
    public void setAvgSteals(BigDecimal avgSteals) { this.avgSteals = avgSteals; }

    public BigDecimal getAvgBlocks() { return avgBlocks; }
    public void setAvgBlocks(BigDecimal avgBlocks) { this.avgBlocks = avgBlocks; }

    public BigDecimal getFgPct() { return fgPct; }
    public void setFgPct(BigDecimal fgPct) { this.fgPct = fgPct; }

    public BigDecimal getThreePct() { return threePct; }
    public void setThreePct(BigDecimal threePct) { this.threePct = threePct; }

    public BigDecimal getFtPct() { return ftPct; }
    public void setFtPct(BigDecimal ftPct) { this.ftPct = ftPct; }

    public int getGamesPlayed() { return gamesPlayed; }
    public void setGamesPlayed(int gamesPlayed) { this.gamesPlayed = gamesPlayed; }
}
