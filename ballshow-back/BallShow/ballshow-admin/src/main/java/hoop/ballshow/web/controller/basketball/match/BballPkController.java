package hoop.ballshow.web.controller.basketball.match;

import hoop.ballshow.basketball.match.service.IBballPkService;
import hoop.ballshow.basketball.match.vo.PlayerCompareVO;
import hoop.ballshow.basketball.match.vo.PlayerTrendVO;
import hoop.ballshow.basketball.service.impl.BasketballDataFallbackService;
import hoop.ballshow.basketball.service.impl.BasketballModuleRealtimeService;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.web.controller.basketball.support.BasketballRealtimeResponseSupport;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 数据PK Controller
 *
 * @author ballshow
 * @date 2026-03-09
 */
@RestController
@RequestMapping("/basketball/pk")
public class BballPkController extends BaseController
{
    @Autowired
    private IBballPkService pkService;

    @Autowired
    private BasketballModuleRealtimeService basketballModuleRealtimeService;

    @Autowired
    private BasketballDataFallbackService basketballDataFallbackService;

    @Autowired
    private BasketballRealtimeResponseSupport basketballRealtimeResponseSupport;

    /**
     * 两球员数据对比
     */
    @PreAuthorize("@ss.hasPermi('basketball:pk:view')")
    @GetMapping("/compare")
    public AjaxResult compare(
            @RequestParam("playerIdA") Long playerIdA,
            @RequestParam("playerIdB") Long playerIdB)
    {
        Map<String, Object> syncMeta = basketballModuleRealtimeService.ensureRealtimeModuleData(12, false);
        PlayerCompareVO playerA = pkService.getPlayerAvgStats(playerIdA);
        PlayerCompareVO playerB = pkService.getPlayerAvgStats(playerIdB);

        Map<String, Object> data = new HashMap<>();
        boolean useFallback = playerA == null || playerB == null;
        data.put("playerA", playerA == null ? basketballDataFallbackService.buildFallbackPlayerCompare(playerIdA) : playerA);
        data.put("playerB", playerB == null ? basketballDataFallbackService.buildFallbackPlayerCompare(playerIdB) : playerB);
        if (!useFallback)
        {
            return basketballRealtimeResponseSupport.appendSyncMeta(AjaxResult.success(data), syncMeta);
        }

        return basketballRealtimeResponseSupport.appendSourceMeta(
                AjaxResult.success(data),
                "simulated",
                basketballRealtimeResponseSupport.buildSimulatedNote(
                        playerA == null && playerB == null
                                ? "球员 PK 对比暂不可用，当前展示双侧模拟样本"
                                : "球员 PK 对比部分缺失，当前已使用模拟样本补齐",
                        basketballRealtimeResponseSupport.readText(syncMeta, "note")
                ),
                basketballRealtimeResponseSupport.readText(syncMeta, "syncedAt"),
                basketballRealtimeResponseSupport.readWarnings(syncMeta, "warnings")
        );
    }

    /**
     * 逐场趋势数据
     */
    @PreAuthorize("@ss.hasPermi('basketball:pk:view')")
    @GetMapping("/trend")
    public AjaxResult trend(
            @RequestParam("playerIdA") Long playerIdA,
            @RequestParam("playerIdB") Long playerIdB,
            @RequestParam(value = "stat", defaultValue = "points") String stat,
            @RequestParam(value = "limit", defaultValue = "10") Integer limit)
    {
        Map<String, Object> syncMeta = basketballModuleRealtimeService.ensureRealtimeModuleData(12, false);
        List<PlayerTrendVO> trendA = pkService.getPlayerTrend(playerIdA, stat, limit);
        List<PlayerTrendVO> trendB = pkService.getPlayerTrend(playerIdB, stat, limit);

        Map<String, Object> data = new HashMap<>();
        boolean useFallback = !basketballRealtimeResponseSupport.hasTrendData(trendA)
                || !basketballRealtimeResponseSupport.hasTrendData(trendB);
        data.put(
                "playerA",
                basketballRealtimeResponseSupport.hasTrendData(trendA)
                        ? trendA
                        : basketballDataFallbackService.buildFallbackTrend(playerIdA, stat, limit)
        );
        data.put(
                "playerB",
                basketballRealtimeResponseSupport.hasTrendData(trendB)
                        ? trendB
                        : basketballDataFallbackService.buildFallbackTrend(playerIdB, stat, limit)
        );
        if (!useFallback)
        {
            return basketballRealtimeResponseSupport.appendSyncMeta(AjaxResult.success(data), syncMeta);
        }

        return basketballRealtimeResponseSupport.appendSourceMeta(
                AjaxResult.success(data),
                "simulated",
                basketballRealtimeResponseSupport.buildSimulatedNote(
                        "球员 PK 趋势暂不可用，当前已使用模拟趋势样本补齐",
                        basketballRealtimeResponseSupport.readText(syncMeta, "note")
                ),
                basketballRealtimeResponseSupport.readText(syncMeta, "syncedAt"),
                basketballRealtimeResponseSupport.readWarnings(syncMeta, "warnings")
        );
    }
}
