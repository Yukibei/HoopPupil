package hoop.ballshow.basketball.match.service.impl;

import java.util.*;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.common.exception.ServiceException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import hoop.ballshow.basketball.match.domain.BballMatch;
import hoop.ballshow.basketball.match.domain.BballPlayerStats;
import hoop.ballshow.basketball.match.mapper.BballShotChartMapper;
import hoop.ballshow.basketball.match.domain.BballShotChart;
import hoop.ballshow.basketball.match.service.IBballMatchService;
import hoop.ballshow.basketball.match.service.IBballPlayerStatsService;
import hoop.ballshow.basketball.match.service.IBballShotChartService;
import hoop.ballshow.basketball.match.vo.HeatmapVO;
import hoop.ballshow.basketball.match.vo.ShotSummaryVO;
import hoop.ballshow.basketball.match.vo.ZoneHeatVO;
import hoop.ballshow.basketball.player.domain.BballPlayer;
import hoop.ballshow.basketball.player.service.IBballPlayerService;

/**
 * 投篮热区Service业务层处理
 *
 * @author yuki
 * @date 2026-03-03
 */
@Service
public class BballShotChartServiceImpl implements IBballShotChartService
{
    @Autowired
    private BballShotChartMapper bballShotChartMapper;

    @Autowired
    private IBballMatchService bballMatchService;

    @Autowired
    private IBballPlayerService bballPlayerService;

    @Autowired
    private IBballPlayerStatsService bballPlayerStatsService;

    @Override
    public BballShotChart selectBballShotChartByShotId(Long shotId)
    {
        return bballShotChartMapper.selectBballShotChartByShotId(shotId);
    }

    @Override
    public List<BballShotChart> selectBballShotChartList(BballShotChart bballShotChart)
    {
        return bballShotChartMapper.selectBballShotChartList(bballShotChart);
    }

    @Override
    public List<BballShotChart> selectZoneSummary(BballShotChart bballShotChart)
    {
        return bballShotChartMapper.selectZoneSummary(bballShotChart);
    }

    @Override
    public int insertBballShotChart(BballShotChart bballShotChart)
    {
        bballShotChart.setCreateTime(DateUtils.getNowDate());
        return bballShotChartMapper.insertBballShotChart(bballShotChart);
    }

    @Override
    public int batchInsertBballShotChart(List<BballShotChart> list)
    {
        for (BballShotChart item : list)
        {
            item.setCreateTime(DateUtils.getNowDate());
            item.setCreateBy(SecurityUtils.getUsername());
        }
        return bballShotChartMapper.batchInsertBballShotChart(list);
    }

    @Override
    public int updateBballShotChart(BballShotChart bballShotChart)
    {
        bballShotChart.setUpdateTime(DateUtils.getNowDate());
        return bballShotChartMapper.updateBballShotChart(bballShotChart);
    }

    @Override
    public int deleteBballShotChartByShotIds(Long[] shotIds)
    {
        return bballShotChartMapper.deleteBballShotChartByShotIds(shotIds);
    }

    @Override
    public int deleteBballShotChartByShotId(Long shotId)
    {
        return bballShotChartMapper.deleteBballShotChartByShotId(shotId);
    }

    /**
     * 【阶段五新增】查询热力图聚合数据
     * 1. 按zoneCode分组查询命中/出手汇总
     * 2. 为每个区域附加中文名和球场坐标
     * 3. 计算分类汇总（篮下/中距离/三分）
     */
    @Override
    public HeatmapVO selectHeatmapData(Long playerId, String season, Long matchId, Long teamId)
    {
        // 校验：比赛与球队的逻辑关系
        if (matchId != null && teamId != null)
        {
            BballMatch match = bballMatchService.selectBballMatchByMatchId(matchId);
            if (match != null)
            {
                boolean teamInMatch = Objects.equals(teamId, match.getHomeTeamId())
                        || Objects.equals(teamId, match.getAwayTeamId());
                if (!teamInMatch)
                {
                    throw new ServiceException("所选球队未参与本场比赛，请选择本场比赛的主队或客队");
                }
            }
        }

        // 校验：球员与球队的逻辑关系（球员是否效力该球队）
        if (playerId != null && teamId != null)
        {
            BballPlayer player = bballPlayerService.selectBballPlayerByPlayerId(playerId);
            if (player != null && player.getTeamId() != null && !Objects.equals(player.getTeamId(), teamId))
            {
                throw new ServiceException("该球员目前未效力于所选球队，请选择该球员所在的球队");
            }
        }

        // 校验：球员与比赛的逻辑关系（球员是否在本场比赛上场）
        if (playerId != null && matchId != null)
        {
            BballPlayerStats statsQuery = new BballPlayerStats();
            statsQuery.setPlayerId(playerId);
            statsQuery.setMatchId(matchId);
            statsQuery.setDelFlag("0");
            List<BballPlayerStats> stats = bballPlayerStatsService.selectBballPlayerStatsList(statsQuery);
            if (stats == null || stats.isEmpty())
            {
                throw new ServiceException("该球员在本场比赛未上场，无相关投篮数据");
            }
        }

        // 构造查询条件
        BballShotChart query = new BballShotChart();
        query.setPlayerId(playerId);
        query.setSeason(season);
        query.setMatchId(matchId);
        if (teamId != null)
        {
            query.getParams().put("teamId", teamId);
        }

        // 查询各区域汇总
        List<BballShotChart> zoneSummaries = bballShotChartMapper.selectHeatmapZones(query);
        // 若指定了比赛但无投篮热区数据，明确提示而非静默回退
        if (matchId != null && (zoneSummaries == null || zoneSummaries.isEmpty()))
        {
            throw new ServiceException("该球员在本场比赛暂无投篮热区数据，可尝试使用 AI 视频分析生成");
        }

        // 转换为VO并附加元信息
        List<ZoneHeatVO> zones = new ArrayList<>();
        int totalMade = 0, totalAttempted = 0;
        int paintMade = 0, paintAttempted = 0;
        int midMade = 0, midAttempted = 0;
        int threeMade = 0, threeAttempted = 0;

        for (BballShotChart z : zoneSummaries)
        {
            ZoneHeatVO vo = new ZoneHeatVO();
            vo.setZoneCode(z.getZoneCode());
            vo.setZoneName(getZoneName(z.getZoneCode()));
            vo.setFgMade(z.getFgMade() != null ? z.getFgMade() : 0);
            vo.setFgAttempted(z.getFgAttempted() != null ? z.getFgAttempted() : 0);
            vo.setFgPct(vo.getFgAttempted() > 0
                    ? Math.round((double) vo.getFgMade() / vo.getFgAttempted() * 1000) / 1000.0 : 0.0);

            double[] coords = getZoneCoords(z.getZoneCode());
            vo.setX(coords[0]);
            vo.setY(coords[1]);
            zones.add(vo);

            // 累计统计
            totalMade += vo.getFgMade();
            totalAttempted += vo.getFgAttempted();

            String category = getZoneCategory(z.getZoneCode());
            if ("paint".equals(category))
            {
                paintMade += vo.getFgMade();
                paintAttempted += vo.getFgAttempted();
            }
            else if ("mid".equals(category))
            {
                midMade += vo.getFgMade();
                midAttempted += vo.getFgAttempted();
            }
            else
            {
                threeMade += vo.getFgMade();
                threeAttempted += vo.getFgAttempted();
            }
        }

        // 构建汇总
        ShotSummaryVO summary = new ShotSummaryVO();
        summary.setTotalMade(totalMade);
        summary.setTotalAttempted(totalAttempted);
        summary.setTotalPct(safePct(totalMade, totalAttempted));
        summary.setPaintMade(paintMade);
        summary.setPaintAttempted(paintAttempted);
        summary.setPaintPct(safePct(paintMade, paintAttempted));
        summary.setMidMade(midMade);
        summary.setMidAttempted(midAttempted);
        summary.setMidPct(safePct(midMade, midAttempted));
        summary.setThreeMade(threeMade);
        summary.setThreeAttempted(threeAttempted);
        summary.setThreePct(safePct(threeMade, threeAttempted));

        HeatmapVO result = new HeatmapVO();
        result.setZones(zones);
        result.setSummary(summary);
        return result;
    }

    /** 安全计算命中率 */
    private double safePct(int made, int attempted)
    {
        return attempted > 0 ? Math.round((double) made / attempted * 1000) / 1000.0 : 0.0;
    }

    /** 区域代码 -> 中文名 */
    private static final Map<String, String> ZONE_NAME_MAP = new LinkedHashMap<>();
    /** 区域代码 -> 球场坐标(x, y) */
    private static final Map<String, double[]> ZONE_COORD_MAP = new LinkedHashMap<>();
    /** 区域代码 -> 分类(paint/mid/three) */
    private static final Map<String, String> ZONE_CATEGORY_MAP = new LinkedHashMap<>();

    static
    {
        ZONE_NAME_MAP.put("paint", "篮下");
        ZONE_NAME_MAP.put("mid_left", "中距离左侧");
        ZONE_NAME_MAP.put("mid_right", "中距离右侧");
        ZONE_NAME_MAP.put("left_elbow", "左肘区");
        ZONE_NAME_MAP.put("right_elbow", "右肘区");
        ZONE_NAME_MAP.put("top_key", "罚球线上方");
        ZONE_NAME_MAP.put("left_corner", "左底角三分");
        ZONE_NAME_MAP.put("right_corner", "右底角三分");
        ZONE_NAME_MAP.put("left_wing", "左翼三分");
        ZONE_NAME_MAP.put("right_wing", "右翼三分");

        ZONE_COORD_MAP.put("paint", new double[]{0.50, 0.85});
        ZONE_COORD_MAP.put("mid_left", new double[]{0.30, 0.55});
        ZONE_COORD_MAP.put("mid_right", new double[]{0.70, 0.55});
        ZONE_COORD_MAP.put("left_elbow", new double[]{0.35, 0.65});
        ZONE_COORD_MAP.put("right_elbow", new double[]{0.65, 0.65});
        ZONE_COORD_MAP.put("top_key", new double[]{0.50, 0.55});
        ZONE_COORD_MAP.put("left_corner", new double[]{0.10, 0.90});
        ZONE_COORD_MAP.put("right_corner", new double[]{0.90, 0.90});
        ZONE_COORD_MAP.put("left_wing", new double[]{0.20, 0.40});
        ZONE_COORD_MAP.put("right_wing", new double[]{0.80, 0.40});

        ZONE_CATEGORY_MAP.put("paint", "paint");
        ZONE_CATEGORY_MAP.put("mid_left", "mid");
        ZONE_CATEGORY_MAP.put("mid_right", "mid");
        ZONE_CATEGORY_MAP.put("left_elbow", "mid");
        ZONE_CATEGORY_MAP.put("right_elbow", "mid");
        ZONE_CATEGORY_MAP.put("top_key", "mid");
        ZONE_CATEGORY_MAP.put("left_corner", "three");
        ZONE_CATEGORY_MAP.put("right_corner", "three");
        ZONE_CATEGORY_MAP.put("left_wing", "three");
        ZONE_CATEGORY_MAP.put("right_wing", "three");
    }

    private String getZoneName(String code)
    {
        return ZONE_NAME_MAP.getOrDefault(code, code);
    }

    private double[] getZoneCoords(String code)
    {
        return ZONE_COORD_MAP.getOrDefault(code, new double[]{0.5, 0.5});
    }

    private String getZoneCategory(String code)
    {
        return ZONE_CATEGORY_MAP.getOrDefault(code, "mid");
    }
}
