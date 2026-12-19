package hoop.ballshow.basketball.match.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Param;
import hoop.ballshow.basketball.match.domain.BballShotChart;

/**
 * 投篮热区Mapper接口
 *
 * @author yuki
 * @date 2026-03-03
 */
public interface BballShotChartMapper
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
     * 查询球员赛季各区域汇总（前端热力图用）
     *
     * @param bballShotChart 条件（playerId必传，season可选）
     * @return 按zone_code分组的汇总结果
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
     * 删除投篮热区
     *
     * @param shotId 投篮记录ID
     * @return 结果
     */
    public int deleteBballShotChartByShotId(Long shotId);

    /**
     * 批量删除投篮热区
     *
     * @param shotIds 需要删除的数据主键集合
     * @return 结果
     */
    public int deleteBballShotChartByShotIds(Long[] shotIds);

    /**
     * 查询某场比赛某球员是否已有热区样本
     */
    public Long countByMatchAndPlayer(@Param("matchId") Long matchId, @Param("playerId") Long playerId);

    /**
     * 【阶段五新增】热力图聚合查询
     * 按zone_code分组，SUM(fg_made)和SUM(fg_attempted)
     * 支持playerId(必填)、season(可选)、matchId(可选)筛选
     *
     * @param bballShotChart 查询条件
     * @return 按区域分组的汇总结果
     */
    public List<BballShotChart> selectHeatmapZones(BballShotChart bballShotChart);
}
