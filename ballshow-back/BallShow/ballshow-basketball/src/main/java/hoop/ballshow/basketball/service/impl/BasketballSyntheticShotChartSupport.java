package hoop.ballshow.basketball.service.impl;

import hoop.ballshow.basketball.match.domain.BballMatch;
import hoop.ballshow.basketball.match.domain.BballPlayerStats;
import hoop.ballshow.basketball.match.domain.BballShotChart;
import hoop.ballshow.common.utils.DateUtils;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Date;
import java.util.List;

@Component
public class BasketballSyntheticShotChartSupport
{
    public List<BballShotChart> buildSyntheticShotRows(BballMatch match, BballPlayerStats stats, String createBy)
    {
        int fgAttempted = safePositive(stats.getFgAttempted());
        int fgMade = Math.min(safePositive(stats.getFgMade()), fgAttempted);
        int threeAttempted = Math.min(safePositive(stats.getThreeAttempted()), fgAttempted);
        int threeMade = Math.min(safePositive(stats.getThreeMade()), threeAttempted);
        int twoAttempted = Math.max(0, fgAttempted - threeAttempted);
        int twoMade = Math.max(0, fgMade - threeMade);

        int paintAttempted = Math.max(0, Math.round(twoAttempted * 0.52f));
        int midAttempted = Math.max(0, twoAttempted - paintAttempted);
        int paintMade = Math.min(paintAttempted, Math.round(twoMade * 0.6f));
        int midMade = Math.max(0, twoMade - paintMade);

        int midLeftAttempted = Math.round(midAttempted * 0.5f);
        int midRightAttempted = Math.max(0, midAttempted - midLeftAttempted);
        int midLeftMade = Math.round(midMade * 0.5f);
        int midRightMade = Math.max(0, midMade - midLeftMade);

        int leftWingAttempted = Math.round(threeAttempted * 0.5f);
        int rightWingAttempted = Math.max(0, threeAttempted - leftWingAttempted);
        int leftWingMade = Math.round(threeMade * 0.5f);
        int rightWingMade = Math.max(0, threeMade - leftWingMade);

        Date now = DateUtils.getNowDate();
        List<BballShotChart> rows = new ArrayList<>();
        rows.add(newShotRow(stats.getPlayerId(), match.getMatchId(), stats.getSeason(), "paint", paintMade, paintAttempted, createBy, now));
        rows.add(newShotRow(stats.getPlayerId(), match.getMatchId(), stats.getSeason(), "mid_left", midLeftMade, midLeftAttempted, createBy, now));
        rows.add(newShotRow(stats.getPlayerId(), match.getMatchId(), stats.getSeason(), "mid_right", midRightMade, midRightAttempted, createBy, now));
        rows.add(newShotRow(stats.getPlayerId(), match.getMatchId(), stats.getSeason(), "left_wing", leftWingMade, leftWingAttempted, createBy, now));
        rows.add(newShotRow(stats.getPlayerId(), match.getMatchId(), stats.getSeason(), "right_wing", rightWingMade, rightWingAttempted, createBy, now));
        return rows;
    }

    private BballShotChart newShotRow(
            Long playerId,
            Long matchId,
            String season,
            String zoneCode,
            int made,
            int attempted,
            String createBy,
            Date now)
    {
        BballShotChart row = new BballShotChart();
        row.setPlayerId(playerId);
        row.setMatchId(matchId);
        row.setSeason(season);
        row.setZoneCode(zoneCode);
        row.setFgMade(Math.max(0, Math.min(made, attempted)));
        row.setFgAttempted(Math.max(0, attempted));
        row.setDelFlag("0");
        row.setCreateBy(createBy);
        row.setCreateTime(now);
        return row;
    }

    private int safePositive(Integer value)
    {
        return value == null ? 0 : Math.max(0, value);
    }
}
