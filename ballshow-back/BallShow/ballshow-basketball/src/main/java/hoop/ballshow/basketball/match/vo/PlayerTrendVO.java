package hoop.ballshow.basketball.match.vo;

import java.io.Serializable;

/**
 * 球员逐场趋势数据VO
 *
 * @author ballshow
 * @date 2026-03-09
 */
public class PlayerTrendVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    /** 比赛ID */
    private Long matchId;

    /** 比赛日期 */
    private String matchDate;

    /** 统计值 */
    private Integer value;

    public Long getMatchId() { return matchId; }
    public void setMatchId(Long matchId) { this.matchId = matchId; }

    public String getMatchDate() { return matchDate; }
    public void setMatchDate(String matchDate) { this.matchDate = matchDate; }

    public Integer getValue() { return value; }
    public void setValue(Integer value) { this.value = value; }
}
