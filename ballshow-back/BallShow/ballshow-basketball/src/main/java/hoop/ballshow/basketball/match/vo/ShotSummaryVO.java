package hoop.ballshow.basketball.match.vo;

import java.io.Serializable;

/**
 * 投篮汇总统计VO（按区域类别分组）
 *
 * @author ballshow
 * @date 2026-03-10
 */
public class ShotSummaryVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    /** 总命中 */
    private int totalMade;
    /** 总出手 */
    private int totalAttempted;
    /** 总命中率 */
    private double totalPct;

    /** 篮下命中 */
    private int paintMade;
    /** 篮下出手 */
    private int paintAttempted;
    /** 篮下命中率 */
    private double paintPct;

    /** 中距离命中 */
    private int midMade;
    /** 中距离出手 */
    private int midAttempted;
    /** 中距离命中率 */
    private double midPct;

    /** 三分命中 */
    private int threeMade;
    /** 三分出手 */
    private int threeAttempted;
    /** 三分命中率 */
    private double threePct;

    public int getTotalMade() { return totalMade; }
    public void setTotalMade(int totalMade) { this.totalMade = totalMade; }
    public int getTotalAttempted() { return totalAttempted; }
    public void setTotalAttempted(int totalAttempted) { this.totalAttempted = totalAttempted; }
    public double getTotalPct() { return totalPct; }
    public void setTotalPct(double totalPct) { this.totalPct = totalPct; }
    public int getPaintMade() { return paintMade; }
    public void setPaintMade(int paintMade) { this.paintMade = paintMade; }
    public int getPaintAttempted() { return paintAttempted; }
    public void setPaintAttempted(int paintAttempted) { this.paintAttempted = paintAttempted; }
    public double getPaintPct() { return paintPct; }
    public void setPaintPct(double paintPct) { this.paintPct = paintPct; }
    public int getMidMade() { return midMade; }
    public void setMidMade(int midMade) { this.midMade = midMade; }
    public int getMidAttempted() { return midAttempted; }
    public void setMidAttempted(int midAttempted) { this.midAttempted = midAttempted; }
    public double getMidPct() { return midPct; }
    public void setMidPct(double midPct) { this.midPct = midPct; }
    public int getThreeMade() { return threeMade; }
    public void setThreeMade(int threeMade) { this.threeMade = threeMade; }
    public int getThreeAttempted() { return threeAttempted; }
    public void setThreeAttempted(int threeAttempted) { this.threeAttempted = threeAttempted; }
    public double getThreePct() { return threePct; }
    public void setThreePct(double threePct) { this.threePct = threePct; }
}
