package hoop.ballshow.training.service.impl;

import java.util.ArrayList;
import java.util.List;
import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import hoop.ballshow.training.vo.PlanDayDetailVO;
import hoop.ballshow.training.vo.PlanProgressVO;

/**
 * 训练计划JSON解析工具类
 * 负责 stagesJson / completedDaysJson 的解析与判定
 *
 * @author ballshow
 * @date 2026-04-03
 */
class PlanStagesHelper
{
    private PlanStagesHelper() {}

    /**
     * 构建某天训练详情VO
     *
     * @param stagesJson         计划阶段JSON
     * @param completedDaysJson  已完成天数JSON
     * @param day                第几天
     * @return 天详情VO，不存在返回null
     */
    static PlanDayDetailVO buildDayDetailVO(String stagesJson, String completedDaysJson, int day)
    {
        if (stagesJson == null || stagesJson.isEmpty())
        {
            return null;
        }

        JSONArray stages = JSON.parseArray(stagesJson);
        JSONObject completedDays = parseCompletedDays(completedDaysJson);
        JSONObject dayCompleted = completedDays.getJSONObject(String.valueOf(day));
        JSONArray completedDrills = (dayCompleted != null)
                ? dayCompleted.getJSONArray("drills") : new JSONArray();

        for (int s = 0; s < stages.size(); s++)
        {
            JSONObject stage = stages.getJSONObject(s);
            JSONArray days = stage.getJSONArray("days");

            for (int d = 0; d < days.size(); d++)
            {
                JSONObject dayObj = days.getJSONObject(d);
                if (dayObj.getIntValue("day") == day)
                {
                    PlanDayDetailVO vo = new PlanDayDetailVO();
                    vo.setDay(day);
                    vo.setTitle(dayObj.getString("title"));
                    vo.setStageName(stage.getString("name"));
                    vo.setStageIndex(s);

                    JSONArray drillsArr = dayObj.getJSONArray("drills");
                    List<PlanProgressVO.DrillItem> drillItems = new ArrayList<>();
                    boolean allDone = true;

                    for (int i = 0; i < drillsArr.size(); i++)
                    {
                        JSONObject drillJson = drillsArr.getJSONObject(i);
                        PlanProgressVO.DrillItem item = new PlanProgressVO.DrillItem();
                        item.setMode(drillJson.getString("mode"));
                        item.setDifficulty(drillJson.getInteger("difficulty"));
                        item.setTargetScore(drillJson.getInteger("targetScore"));
                        item.setDescription(drillJson.getString("description"));

                        boolean done = isDrillCompleted(completedDrills, item.getMode());
                        item.setCompleted(done);
                        if (done)
                        {
                            item.setRecordId(findRecordId(completedDrills, item.getMode()));
                        }
                        if (!done)
                        {
                            allDone = false;
                        }
                        drillItems.add(item);
                    }

                    vo.setDrills(drillItems);
                    vo.setAllCompleted(allDone);
                    return vo;
                }
            }
        }
        return null;
    }

    /**
     * 判断某个drill是否在计划中
     */
    static boolean isDrillInPlan(String stagesJson, int day, String mode)
    {
        if (stagesJson == null || stagesJson.isEmpty())
        {
            return false;
        }

        JSONArray stages = JSON.parseArray(stagesJson);
        for (int s = 0; s < stages.size(); s++)
        {
            JSONArray days = stages.getJSONObject(s).getJSONArray("days");
            for (int d = 0; d < days.size(); d++)
            {
                JSONObject dayObj = days.getJSONObject(d);
                if (dayObj.getIntValue("day") == day)
                {
                    JSONArray drills = dayObj.getJSONArray("drills");
                    for (int i = 0; i < drills.size(); i++)
                    {
                        if (mode.equals(drills.getJSONObject(i).getString("mode")))
                        {
                            return true;
                        }
                    }
                }
            }
        }
        return false;
    }

    /**
     * 判断某天是否全部drill都已完成
     */
    static boolean isDayFullyCompleted(String stagesJson, int day, JSONArray completedDrills)
    {
        if (stagesJson == null || stagesJson.isEmpty())
        {
            return false;
        }

        JSONArray stages = JSON.parseArray(stagesJson);
        for (int s = 0; s < stages.size(); s++)
        {
            JSONArray days = stages.getJSONObject(s).getJSONArray("days");
            for (int d = 0; d < days.size(); d++)
            {
                JSONObject dayObj = days.getJSONObject(d);
                if (dayObj.getIntValue("day") == day)
                {
                    JSONArray drills = dayObj.getJSONArray("drills");
                    for (int i = 0; i < drills.size(); i++)
                    {
                        String neededMode = drills.getJSONObject(i).getString("mode");
                        if (!isDrillCompleted(completedDrills, neededMode))
                        {
                            return false;
                        }
                    }
                    return true;
                }
            }
        }
        return false;
    }

    /**
     * 查找天数对应的阶段索引
     */
    static int findStageIndex(String stagesJson, int day)
    {
        if (stagesJson == null || stagesJson.isEmpty())
        {
            return 0;
        }

        JSONArray stages = JSON.parseArray(stagesJson);
        for (int s = 0; s < stages.size(); s++)
        {
            JSONArray days = stages.getJSONObject(s).getJSONArray("days");
            for (int d = 0; d < days.size(); d++)
            {
                if (days.getJSONObject(d).getIntValue("day") == day)
                {
                    return s;
                }
            }
        }
        return 0;
    }

    /**
     * 统计已完成天数
     */
    static int countCompletedDays(String completedDaysJson)
    {
        if (completedDaysJson == null || completedDaysJson.isEmpty() || "{}".equals(completedDaysJson))
        {
            return 0;
        }
        try
        {
            JSONObject obj = JSON.parseObject(completedDaysJson);
            return obj.size();
        }
        catch (Exception e)
        {
            return 0;
        }
    }

    /**
     * 解析 completedDaysJson
     */
    static JSONObject parseCompletedDays(String completedDaysJson)
    {
        if (completedDaysJson != null && !completedDaysJson.isEmpty())
        {
            try
            {
                return JSON.parseObject(completedDaysJson);
            }
            catch (Exception e)
            {
                // ignore
            }
        }
        return new JSONObject();
    }

    /**
     * 检查某训练模式是否已在完成列表中
     */
    private static boolean isDrillCompleted(JSONArray completedDrills, String mode)
    {
        for (int c = 0; c < completedDrills.size(); c++)
        {
            if (mode.equals(completedDrills.getJSONObject(c).getString("mode")))
            {
                return true;
            }
        }
        return false;
    }

    /**
     * 从完成列表中查找recordId
     */
    private static Long findRecordId(JSONArray completedDrills, String mode)
    {
        for (int c = 0; c < completedDrills.size(); c++)
        {
            JSONObject cd = completedDrills.getJSONObject(c);
            if (mode.equals(cd.getString("mode")))
            {
                return cd.getLong("recordId");
            }
        }
        return null;
    }
}
