package hoop.ballshow.web.controller.dashboard;

import hoop.ballshow.ai.action.client.ActionRecognitionApiClient;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.dashboard.service.IDashboardService;
import hoop.ballshow.reid.client.ReidApiClient;
import org.apache.commons.lang3.StringUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 数据大屏Controller
 *
 * @author ballshow
 * @date 2026-03-09
 */
@RestController
@RequestMapping("/dashboard")
public class DashboardController extends BaseController
{
    @Autowired
    private IDashboardService dashboardService;

    @Autowired
    private ActionRecognitionApiClient actionRecognitionApiClient;

    @Autowired
    private ReidApiClient reidApiClient;

    /**
     * 汇总统计
     */
    @PreAuthorize("@ss.hasPermi('dashboard:view')")
    @GetMapping("/summary")
    public AjaxResult summary()
    {
        return AjaxResult.success(dashboardService.getSummary());
    }

    /**
     * AI 服务状态
     */
    @PreAuthorize("@ss.hasPermi('dashboard:view')")
    @GetMapping("/service-health")
    public AjaxResult serviceHealth()
    {
        Map<String, Object> health = new LinkedHashMap<String, Object>();
        health.put("reidAvailable", reidApiClient.isAvailable());
        health.put("reidMockMode", reidApiClient.isMockMode());
        health.put("actionAvailable", actionRecognitionApiClient.isAvailable());
        return AjaxResult.success(health);
    }

    /**
     * 检索趋势
     */
    @PreAuthorize("@ss.hasPermi('dashboard:view')")
    @GetMapping("/reid-trend")
    public AjaxResult reidTrend(@RequestParam(value = "days", defaultValue = "7") Integer days)
    {
        return AjaxResult.success(dashboardService.getReidTrend(days));
    }

    /**
     * 热门球员
     */
    @PreAuthorize("@ss.hasPermi('dashboard:view')")
    @GetMapping("/hot-players")
    public AjaxResult hotPlayers(@RequestParam(value = "limit", defaultValue = "10") Integer limit)
    {
        return AjaxResult.success(dashboardService.getHotPlayers(limit));
    }

    /**
     * 最近动态
     */
    @PreAuthorize("@ss.hasPermi('dashboard:view')")
    @GetMapping("/recent-activity")
    public AjaxResult recentActivity(@RequestParam(value = "limit", defaultValue = "20") Integer limit)
    {
        return AjaxResult.success(dashboardService.getRecentActivity(limit));
    }

    /**
     * 球队得分排行
     */
    @PreAuthorize("@ss.hasPermi('dashboard:view')")
    @GetMapping("/team-rank")
    public AjaxResult teamRank()
    {
        return AjaxResult.success(dashboardService.getTeamRank());
    }

    /**
     * 球员能力雷达图
     */
    @PreAuthorize("@ss.hasPermi('dashboard:view')")
    @GetMapping("/player-ability")
    public AjaxResult playerAbility()
    {
        return AjaxResult.success(dashboardService.getPlayerAbility());
    }

    /**
     * 比赛类型分布
     */
    @PreAuthorize("@ss.hasPermi('dashboard:view')")
    @GetMapping("/match-type-dist")
    public AjaxResult matchTypeDist()
    {
        return AjaxResult.success(dashboardService.getMatchTypeDist());
    }

    /**
     * 球员位置分布
     */
    @PreAuthorize("@ss.hasPermi('dashboard:view')")
    @GetMapping("/player-position-dist")
    public AjaxResult playerPositionDist()
    {
        return AjaxResult.success(dashboardService.getPlayerPositionDist());
    }

    /**
     * 用户地域分布
     */
    @PreAuthorize("@ss.hasPermi('dashboard:view')")
    @GetMapping("/user-location")
    public AjaxResult userLocation()
    {
        return AjaxResult.success(dashboardService.getUserLocation());
    }

    /**
     * 球队球员分布
     */
    @PreAuthorize("@ss.hasPermi('dashboard:view')")
    @GetMapping("/team-player-dist")
    public AjaxResult teamPlayerDist()
    {
        return AjaxResult.success(dashboardService.getTeamPlayerDist());
    }

    /**
     * 交易趋势
     */
    @PreAuthorize("@ss.hasPermi('dashboard:view')")
    @GetMapping("/trade-trend")
    public AjaxResult tradeTrend(@RequestParam(value = "days", defaultValue = "7") Integer days)
    {
        return AjaxResult.success(dashboardService.getTradeTrend(days));
    }

    /**
     * NBA 今日赛程
     * 转发 Python ReID 服务 /nba/schedule 接口
     */
    @PreAuthorize("@ss.hasPermi('dashboard:view')")
    @GetMapping("/nba-schedule")
    public AjaxResult nbaSchedule(@RequestParam(value = "date", required = false) String date)
    {
        List<Map<String, Object>> data = StringUtils.isBlank(date)
            ? dashboardService.getNbaSchedule()
            : dashboardService.getNbaScheduleByDate(date);
        return AjaxResult.success(data);
    }

    /**
     * NBA 东西部战绩榜
     */
    @PreAuthorize("@ss.hasPermi('dashboard:view')")
    @GetMapping("/nba-standings")
    public AjaxResult nbaStandings(@RequestParam(value = "season", defaultValue = "2025-26") String season)
    {
        return AjaxResult.success(dashboardService.getNbaStandings(season));
    }

    @PreAuthorize("@ss.hasPermi('dashboard:view')")
    @GetMapping("/nba-spotlights")
    public AjaxResult nbaSpotlights(@RequestParam(value = "season", defaultValue = "2025-26") String season)
    {
        return AjaxResult.success(dashboardService.getNbaSpotlights(season));
    }

    /**
     * NBA 今日赛程持久化状态
     */
    @PreAuthorize("@ss.hasPermi('dashboard:view')")
    @GetMapping("/nba-schedule/status")
    public AjaxResult nbaScheduleStatus()
    {
        return AjaxResult.success(dashboardService.getNbaScheduleStatus());
    }

    /**
     * NBA 今日赛程强制刷新
     */
    @PreAuthorize("@ss.hasPermi('dashboard:view')")
    @PostMapping("/nba-schedule/refresh")
    public AjaxResult refreshNbaSchedule()
    {
        return AjaxResult.success(dashboardService.refreshNbaSchedule());
    }

    /**
     * NBA 今日赛程缓存预热
     */
    @PreAuthorize("@ss.hasPermi('dashboard:view')")
    @PostMapping("/nba-schedule/preheat")
    public AjaxResult preheatNbaSchedule()
    {
        return AjaxResult.success(dashboardService.refreshNbaSchedule());
    }
}
