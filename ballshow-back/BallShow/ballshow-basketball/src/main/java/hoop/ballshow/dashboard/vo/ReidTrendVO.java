package hoop.ballshow.dashboard.vo;

import java.io.Serializable;

/**
 * ReID检索趋势VO（按日期聚合）
 *
 * @author ballshow
 * @date 2026-03-09
 */
public class ReidTrendVO implements Serializable
{
    private static final long serialVersionUID = 1L;

    /** 日期 */
    private String date;

    /** 检索总数 */
    private int count;

    /** 成功数 */
    private int successCount;

    public String getDate()
    {
        return date;
    }

    public void setDate(String date)
    {
        this.date = date;
    }

    public int getCount()
    {
        return count;
    }

    public void setCount(int count)
    {
        this.count = count;
    }

    public int getSuccessCount()
    {
        return successCount;
    }

    public void setSuccessCount(int successCount)
    {
        this.successCount = successCount;
    }
}
