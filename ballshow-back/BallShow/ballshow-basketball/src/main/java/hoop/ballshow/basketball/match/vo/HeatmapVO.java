package hoop.ballshow.basketball.match.vo;

import java.io.Serializable;
import java.util.List;

/**
 * 热力图数据VO（含区域列表 + 总览统计）
 *
 * @author ballshow
 * @date 2026-03-10
 */
public class HeatmapVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    /** 各区域热力数据 */
    private List<ZoneHeatVO> zones;

    /** 汇总统计 */
    private ShotSummaryVO summary;

    public List<ZoneHeatVO> getZones() { return zones; }
    public void setZones(List<ZoneHeatVO> zones) { this.zones = zones; }
    public ShotSummaryVO getSummary() { return summary; }
    public void setSummary(ShotSummaryVO summary) { this.summary = summary; }
}
