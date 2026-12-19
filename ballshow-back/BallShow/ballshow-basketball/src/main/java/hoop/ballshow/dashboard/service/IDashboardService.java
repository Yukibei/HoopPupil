package hoop.ballshow.dashboard.service;

import hoop.ballshow.dashboard.vo.*;
import java.util.List;
import java.util.Map;
import hoop.ballshow.dashboard.service.support.NbaScheduleStatusSnapshot;

/**
 * 数据大屏Service接口
 *
 * @author ballshow
 * @date 2026-03-09
 */
public interface IDashboardService
{
    /**
     * 获取汇总统计
     */
    DashboardSummaryVO getSummary();

    /**
     * 获取检索趋势
     */
    List<ReidTrendVO> getReidTrend(int days);

    /**
     * 获取热门球员
     */
    List<HotPlayerVO> getHotPlayers(int limit);

    /**
     * 获取最近动态
     */
    List<RecentActivityVO> getRecentActivity(int limit);

    /**
     * 获取球队得分排行
     */
    List<TeamRankVO> getTeamRank();

    /**
     * 获取球员能力雷达图数据
     */
    List<PlayerAbilityVO> getPlayerAbility();

    /**
     * 获取比赛类型分布
     */
    List<MatchTypeDistVO> getMatchTypeDist();

    /**
     * 获取球员位置分布
     */
    List<PlayerPositionDistVO> getPlayerPositionDist();

    /**
     * 获取用户地域分布（用于地图）
     */
    List<UserLocationVO> getUserLocation();

    /**
     * 获取各球队球员分布统计
     */
    List<TeamRankVO> getTeamPlayerDist();

    /**
     * 获取 NBA 今日赛程（从 Python 服务转发）
     */
    List<Map<String, Object>> getNbaSchedule();

    /**
     * 获取指定日期的 NBA 赛程（不落库）
     * @param date 日期字符串 YYYY-MM-DD
     */
    List<Map<String, Object>> getNbaScheduleByDate(String date);

    /**
     * 获取 NBA 东西部战绩榜。
     */
    Map<String, Object> getNbaStandings(String season);

    Map<String, Object> getNbaSpotlights(String season);

    /**
     * 强制刷新 NBA 今日赛程
     */
    List<Map<String, Object>> refreshNbaSchedule();

    /**
     * 按指定日期同步 NBA 赛程（用于回补前一日数据）
     * @param date 日期字符串 YYYY-MM-DD
     */
    List<Map<String, Object>> refreshScheduleByDate(String date);

    /**
     * 获取 NBA 今日赛程持久化状态
     */
    NbaScheduleStatusSnapshot getNbaScheduleStatus();

    /**
     * 获取近 N 天交易趋势
     */
    List<Map<String, Object>> getTradeTrend(int days);
}
