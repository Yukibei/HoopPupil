package hoop.ballshow.basketball.match.domain;

import java.io.Serializable;
import java.math.BigDecimal;

/**
 * 球员赛季场均数据VO
 *
 * @author yuki
 * @date 2026-03-03
 */
public class PlayerSeasonAvgVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    private String season;
    private Integer games;
    private BigDecimal avgPoints;
    private BigDecimal avgRebounds;
    private BigDecimal avgAssists;
    private BigDecimal avgSteals;
    private BigDecimal avgBlocks;
    private BigDecimal avgTurnovers;
    private BigDecimal avgMinutes;
    private BigDecimal avgFouls;
    private BigDecimal avgPlusMinus;
    private BigDecimal fgPct;
    private BigDecimal threePct;
    private BigDecimal ftPct;

    public String getSeason() { return season; }
    public void setSeason(String season) { this.season = season; }
    public Integer getGames() { return games; }
    public void setGames(Integer games) { this.games = games; }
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
    public BigDecimal getAvgTurnovers() { return avgTurnovers; }
    public void setAvgTurnovers(BigDecimal avgTurnovers) { this.avgTurnovers = avgTurnovers; }
    public BigDecimal getAvgMinutes() { return avgMinutes; }
    public void setAvgMinutes(BigDecimal avgMinutes) { this.avgMinutes = avgMinutes; }
    public BigDecimal getAvgFouls() { return avgFouls; }
    public void setAvgFouls(BigDecimal avgFouls) { this.avgFouls = avgFouls; }
    public BigDecimal getAvgPlusMinus() { return avgPlusMinus; }
    public void setAvgPlusMinus(BigDecimal avgPlusMinus) { this.avgPlusMinus = avgPlusMinus; }
    public BigDecimal getFgPct() { return fgPct; }
    public void setFgPct(BigDecimal fgPct) { this.fgPct = fgPct; }
    public BigDecimal getThreePct() { return threePct; }
    public void setThreePct(BigDecimal threePct) { this.threePct = threePct; }
    public BigDecimal getFtPct() { return ftPct; }
    public void setFtPct(BigDecimal ftPct) { this.ftPct = ftPct; }
}
