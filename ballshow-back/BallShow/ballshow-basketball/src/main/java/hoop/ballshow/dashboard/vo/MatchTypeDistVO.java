package hoop.ballshow.dashboard.vo;

import java.io.Serializable;

/**
 * 比赛类型分布VO
 */
public class MatchTypeDistVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    private String matchType;
    private String season;
    private int count;

    public String getMatchType() { return matchType; }
    public void setMatchType(String matchType) { this.matchType = matchType; }
    public String getSeason() { return season; }
    public void setSeason(String season) { this.season = season; }
    public int getCount() { return count; }
    public void setCount(int count) { this.count = count; }
}
