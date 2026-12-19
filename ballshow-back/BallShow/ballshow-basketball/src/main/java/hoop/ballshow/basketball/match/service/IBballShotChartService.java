package hoop.ballshow.basketball.match.service;

import java.util.List;
import hoop.ballshow.basketball.match.domain.BballShotChart;
import hoop.ballshow.basketball.match.vo.HeatmapVO;

/**
 * 投篮热区Service接口
 *
 * @author yuki
 * @date 2026-03-03
 */
public interface IBballShotChartService
{
    /**
     * 查询投篮热区
     *
     * @param shotId 投篮记录ID
     * @return 投篮热区
     */
    public BballShotChart selectBballShotChartByShotId(Long shotId);

    /**
     * 查询投篮热区列表
     *
     * @param bballShotChart 投篮热区
     * @return 投篮热区集合
     */
    public List<BballShotChart> selectBballShotChartList(BballShotChart bballShotChart);

    /**
     * 查询球员各区域汇总数据（热力图用）
     *
     * @param bballShotChart 条件（playerId必传，season可选）
     * @return 按区域分组的汇总数据
     */
    public List<BballShotChart> selectZoneSummary(BballShotChart bballShotChart);

    /**
     * 新增投篮热区
     *
     * @param bballShotChart 投篮热区
     * @return 结果
     */
    public int insertBballShotChart(BballShotChart bballShotChart);

    /**
     * 批量新增投篮热区
     *
     * @param list 投篮热区列表
     * @return 结果
     */
    public int batchInsertBballShotChart(List<BballShotChart> list);

    /**
     * 修改投篮热区
     *
     * @param bballShotChart 投篮热区
     * @return 结果
     */
    public int updateBballShotChart(BballShotChart bballShotChart);

    /**
     * 批量删除投篮热区
     *
     * @param shotIds 需要删除的投篮记录ID
     * @return 结果
     */
    public int deleteBballShotChartByShotIds(Long[] shotIds);

    /**
     * 删除投篮热区
     *
     * @param shotId 投篮记录ID
     * @return 结果
     */
    public int deleteBballShotChartByShotId(Long shotId);

    /**
     * 【阶段五新增】查询热力图聚合数据
     * 按区域分组统计，并计算分类汇总
     *
     * @param playerId 球员ID（必填）
     * @param season   赛季（可选）
     * @param matchId  比赛ID（可选）
     * @param teamId   球队ID（可选）
     * @return 热力图数据VO
     */
    public HeatmapVO selectHeatmapData(Long playerId, String season, Long matchId, Long teamId);
}
