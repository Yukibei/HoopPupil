package hoop.ballshow.dashboard.vo;

import java.io.Serializable;

/**
 * 球队排行VO
 */
public class TeamRankVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    private Long teamId;
    private String teamName;
    private String teamColor;
    private int totalScore;
    private int playerCount;
    private int matchCount;
    private double avgScore;
    private int rank;

    public Long getTeamId() { return teamId; }
    public void setTeamId(Long teamId) { this.teamId = teamId; }
    public String getTeamName() { return teamName; }
    public void setTeamName(String teamName) { this.teamName = teamName; }
    public String getTeamColor() { return teamColor; }
    public void setTeamColor(String teamColor) { this.teamColor = teamColor; }
    public int getTotalScore() { return totalScore; }
    public void setTotalScore(int totalScore) { this.totalScore = totalScore; }
    public int getPlayerCount() { return playerCount; }
    public void setPlayerCount(int playerCount) { this.playerCount = playerCount; }
    public int getMatchCount() { return matchCount; }
    public void setMatchCount(int matchCount) { this.matchCount = matchCount; }
    public double getAvgScore() { return avgScore; }
    public void setAvgScore(double avgScore) { this.avgScore = avgScore; }
    public int getRank() { return rank; }
    public void setRank(int rank) { this.rank = rank; }
}
