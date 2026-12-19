package hoop.ballshow.basketball.match.mapper;

import java.util.List;
import java.util.Map;
import hoop.ballshow.basketball.match.domain.BballPlayerStats;
import hoop.ballshow.basketball.match.domain.PlayerSeasonAvgVO;
import hoop.ballshow.basketball.match.vo.PlayerCompareVO;
import hoop.ballshow.basketball.match.vo.PlayerTrendVO;
import org.apache.ibatis.annotations.Param;

/**
 * 球员技术统计Mapper接口
 *
 * @author yuki
 * @date 2026-03-03
 */
public interface BballPlayerStatsMapper
{
    /**
     * 查询球员技术统计
     */
    public BballPlayerStats selectBballPlayerStatsByStatId(Long statId);

    /**
     * 查询球员技术统计列表
     */
    public List<BballPlayerStats> selectBballPlayerStatsList(BballPlayerStats bballPlayerStats);

    /**
     * 新增球员技术统计
     */
    public int insertBballPlayerStats(BballPlayerStats bballPlayerStats);

    /**
     * 修改球员技术统计
     */
    public int updateBballPlayerStats(BballPlayerStats bballPlayerStats);

    /**
     * 按比赛+球员查询技术统计
     */
    public BballPlayerStats selectByMatchAndPlayerId(
            @Param("matchId") Long matchId,
            @Param("playerId") Long playerId);

    /**
     * 删除球员技术统计
     */
    public int deleteBballPlayerStatsByStatId(Long statId);

    /**
     * 批量删除球员技术统计
     */
    public int deleteBballPlayerStatsByStatIds(Long[] statIds);

    /**
     * 查询球员赛季场均数据（按赛季分组聚合）
     */
    public List<PlayerSeasonAvgVO> selectSeasonAvgByPlayerId(Long playerId);

    /**
     * 查询最新赛季
     */
    public String selectLatestSeason();

    /**
     * 统计指定赛季覆盖球员数
     */
    public Long countDistinctPlayersBySeason(@Param("season") String season);

    /**
     * 统计全部比赛数据量
     */
    public Long countAllStats();

    /**
     * 统计指定赛季比赛数据量
     */
    public Long countStatsBySeason(@Param("season") String season);

    /**
     * 查询赛季场均排行榜
     */
    public List<Map<String, Object>> selectSeasonAverageLeaderboard(
            @Param("season") String season,
            @Param("metricKey") String metricKey,
            @Param("limit") int limit);

    /**
     * 查询单场排行榜
     */
    public List<Map<String, Object>> selectSingleGameLeaderboard(
            @Param("season") String season,
            @Param("metricKey") String metricKey,
            @Param("limit") int limit);

    /**
     * PK对比：按 player_id 聚合平均数据 (JOIN player+team)
     */
    public PlayerCompareVO selectAvgStatsByPlayerId(@Param("playerId") Long playerId);

    /**
     * PK趋势：按 player_id 查最近N场指定统计项数据
     */
    public List<PlayerTrendVO> selectRecentStatsByPlayerId(
            @Param("playerId") Long playerId,
            @Param("stat") String stat,
            @Param("limit") int limit);
}
