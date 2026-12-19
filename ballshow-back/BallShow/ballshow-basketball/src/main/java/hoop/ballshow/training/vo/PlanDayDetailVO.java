package hoop.ballshow.training.vo;

import java.util.List;

/**
 * 某天训练任务详情VO
 *
 * @author ballshow
 * @date 2026-04-03
 */
public class PlanDayDetailVO
{
    /** 第几天 */
    private Integer day;

    /** 当天标题 */
    private String title;

    /** 所属阶段名称 */
    private String stageName;

    /** 所属阶段索引 */
    private Integer stageIndex;

    /** 训练项列表 */
    private List<PlanProgressVO.DrillItem> drills;

    /** 该天是否已全部完成 */
    private Boolean allCompleted;

    public Integer getDay()
    {
        return day;
    }

    public void setDay(Integer day)
    {
        this.day = day;
    }

    public String getTitle()
    {
        return title;
    }

    public void setTitle(String title)
    {
        this.title = title;
    }

    public String getStageName()
    {
        return stageName;
    }

    public void setStageName(String stageName)
    {
        this.stageName = stageName;
    }

    public Integer getStageIndex()
    {
        return stageIndex;
    }

    public void setStageIndex(Integer stageIndex)
    {
        this.stageIndex = stageIndex;
    }

    public List<PlanProgressVO.DrillItem> getDrills()
    {
        return drills;
    }

    public void setDrills(List<PlanProgressVO.DrillItem> drills)
    {
        this.drills = drills;
    }

    public Boolean getAllCompleted()
    {
        return allCompleted;
    }

    public void setAllCompleted(Boolean allCompleted)
    {
        this.allCompleted = allCompleted;
    }
}
