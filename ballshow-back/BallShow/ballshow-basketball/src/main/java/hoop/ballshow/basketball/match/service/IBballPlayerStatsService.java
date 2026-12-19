package hoop.ballshow.basketball.match.service;

import java.util.List;
import java.util.Map;
import hoop.ballshow.basketball.match.domain.BballPlayerStats;
import hoop.ballshow.basketball.match.domain.PlayerSeasonAvgVO;

/**
 * 球员技术统计Service接口
 *
 * @author yuki
 * @date 2026-03-03
 */
public interface IBballPlayerStatsService
{
    public BballPlayerStats selectBballPlayerStatsByStatId(Long statId);

    public List<BballPlayerStats> selectBballPlayerStatsList(BballPlayerStats bballPlayerStats);

    public int insertBballPlayerStats(BballPlayerStats bballPlayerStats);

    public int updateBballPlayerStats(BballPlayerStats bballPlayerStats);

    public int deleteBballPlayerStatsByStatIds(Long[] statIds);

    public int deleteBballPlayerStatsByStatId(Long statId);

    /**
     * 查询球员赛季场均数据
     */
    public List<PlayerSeasonAvgVO> selectSeasonAvgByPlayerId(Long playerId);

    /**
     * 查询实时榜单快照
     */
    public Map<String, Object> selectLeaderboardSnapshot(Integer topLimit);
}
