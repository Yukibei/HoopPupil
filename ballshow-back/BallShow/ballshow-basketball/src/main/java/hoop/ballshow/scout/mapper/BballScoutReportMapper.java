package hoop.ballshow.scout.mapper;

import java.util.List;
import hoop.ballshow.scout.domain.BballScoutReport;

/**
 * 球探报告Mapper接口
 *
 * @author ballshow
 * @date 2026-03-15
 */
public interface BballScoutReportMapper
{
    /**
     * 查询球探报告列表
     *
     * @param bballScoutReport 查询条件
     * @return 球探报告集合
     */
    public List<BballScoutReport> selectList(BballScoutReport bballScoutReport);

    /**
     * 查询球探报告详情
     *
     * @param reportId 报告ID
     * @return 球探报告
     */
    public BballScoutReport selectById(Long reportId);

    /**
     * 新增球探报告
     *
     * @param bballScoutReport 球探报告
     * @return 影响行数
     */
    public int insertReport(BballScoutReport bballScoutReport);

    /**
     * 更新球探报告
     *
     * @param bballScoutReport 球探报告
     * @return 影响行数
     */
    public int updateReport(BballScoutReport bballScoutReport);

    /**
     * 批量逻辑删除球探报告
     *
     * @param reportIds 需要删除的报告ID数组
     * @return 影响行数
     */
    public int deleteByIds(Long[] reportIds);
}
