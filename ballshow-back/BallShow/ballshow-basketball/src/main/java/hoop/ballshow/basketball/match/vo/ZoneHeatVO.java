package hoop.ballshow.basketball.match.vo;

import java.io.Serializable;

/**
 * 单个投篮区域热力数据
 *
 * @author ballshow
 * @date 2026-03-10
 */
public class ZoneHeatVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    /** 区域代码 */
    private String zoneCode;

    /** 区域中文名 */
    private String zoneName;

    /** 命中数 */
    private Integer fgMade;

    /** 出手数 */
    private Integer fgAttempted;

    /** 命中率 */
    private Double fgPct;

    /** 球场上的X坐标(0-1归一化) */
    private Double x;

    /** 球场上的Y坐标(0-1归一化) */
    private Double y;

    public String getZoneCode() { return zoneCode; }
    public void setZoneCode(String zoneCode) { this.zoneCode = zoneCode; }
    public String getZoneName() { return zoneName; }
    public void setZoneName(String zoneName) { this.zoneName = zoneName; }
    public Integer getFgMade() { return fgMade; }
    public void setFgMade(Integer fgMade) { this.fgMade = fgMade; }
    public Integer getFgAttempted() { return fgAttempted; }
    public void setFgAttempted(Integer fgAttempted) { this.fgAttempted = fgAttempted; }
    public Double getFgPct() { return fgPct; }
    public void setFgPct(Double fgPct) { this.fgPct = fgPct; }
    public Double getX() { return x; }
    public void setX(Double x) { this.x = x; }
    public Double getY() { return y; }
    public void setY(Double y) { this.y = y; }
}
