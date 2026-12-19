package hoop.ballshow.training.service.impl;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.training.domain.BballTrainingPlanProgress;
import hoop.ballshow.training.domain.BballTrainingPlanTemplate;
import hoop.ballshow.training.mapper.BballTrainingPlanProgressMapper;
import hoop.ballshow.training.mapper.BballTrainingPlanTemplateMapper;
import hoop.ballshow.training.service.IBballTrainingPlanService;
import hoop.ballshow.training.vo.PlanDayDetailVO;
import hoop.ballshow.training.vo.PlanProgressVO;
import hoop.ballshow.training.vo.PlanTemplateVO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.annotation.Resource;

/**
 * 训练计划Service实现
 *
 * @author ballshow
 * @date 2026-04-03
 */
@Service
public class BballTrainingPlanServiceImpl implements IBballTrainingPlanService
{
    private static final Logger log = LoggerFactory.getLogger(BballTrainingPlanServiceImpl.class);

    /** 最大同时进行中计划数 */
    private static final int MAX_ACTIVE_PLANS = 5;

    @Resource
    private BballTrainingPlanTemplateMapper templateMapper;

    @Resource
    private BballTrainingPlanProgressMapper progressMapper;

    @Override
    public List<PlanTemplateVO> listTemplates(String category, Long userId)
    {
        BballTrainingPlanTemplate query = new BballTrainingPlanTemplate();
        query.setStatus("0");
        if (category != null && !category.isEmpty())
        {
            query.setCategory(category);
        }

        List<BballTrainingPlanTemplate> templates = templateMapper.selectList(query);
        List<PlanTemplateVO> result = new ArrayList<>();

        // 批量查询用户进度，避免N+1
        Map<Long, BballTrainingPlanProgress> progressMap = new HashMap<>();
        if (userId != null)
        {
            List<BballTrainingPlanProgress> userProgress = progressMapper.selectActiveByUser(userId);
            for (BballTrainingPlanProgress p : userProgress)
            {
                progressMap.put(p.getTemplateId(), p);
            }
        }

        for (BballTrainingPlanTemplate t : templates)
        {
            result.add(buildTemplateVO(t, progressMap.get(t.getTemplateId())));
        }
        return result;
    }

    @Override
    public PlanTemplateVO getTemplate(Long templateId, Long userId)
    {
        BballTrainingPlanTemplate template = templateMapper.selectById(templateId);
        if (template == null)
        {
            throw new ServiceException("计划模板不存在");
        }
        BballTrainingPlanProgress progress = (userId != null)
                ? progressMapper.selectByUserAndTemplate(userId, templateId) : null;
        return buildTemplateVO(template, progress);
    }

    @Override
    @Transactional
    public PlanProgressVO joinPlan(Long userId, Long templateId)
    {
        BballTrainingPlanTemplate template = templateMapper.selectById(templateId);
        if (template == null)
        {
            throw new ServiceException("计划模板不存在");
        }
        if ("1".equals(template.getStatus()))
        {
            throw new ServiceException("该计划已下架");
        }

        // 防重复加入
        BballTrainingPlanProgress existing = progressMapper.selectByUserAndTemplate(userId, templateId);
        if (existing != null)
        {
            throw new ServiceException("您已加入该计划，无需重复加入");
        }

        // 检查进行中计划数量上限
        List<BballTrainingPlanProgress> activePlans = progressMapper.selectActiveByUser(userId);
        if (activePlans.size() >= MAX_ACTIVE_PLANS)
        {
            throw new ServiceException("最多同时进行" + MAX_ACTIVE_PLANS + "个训练计划");
        }

        BballTrainingPlanProgress progress = new BballTrainingPlanProgress();
        progress.setUserId(userId);
        progress.setTemplateId(templateId);
        progress.setCurrentDay(1);
        progress.setCurrentStage(0);
        progress.setStartedAt(DateUtils.getNowDate());
        progress.setCompletedDaysJson("{}");
        progress.setStatus("active");
        progress.setCreateBy(SecurityUtils.getUsername());
        progress.setCreateTime(DateUtils.getNowDate());
        progressMapper.insert(progress);

        log.info("用户[{}]加入训练计划: templateId={}, name={}", userId, templateId, template.getName());
        return buildProgressVO(progress, template);
    }

    @Override
    public PlanProgressVO getMyPlan(Long userId, Long templateId)
    {
        BballTrainingPlanProgress progress = progressMapper.selectByUserAndTemplate(userId, templateId);
        if (progress == null)
        {
            throw new ServiceException("您尚未加入该计划");
        }
        BballTrainingPlanTemplate template = templateMapper.selectById(templateId);
        if (template == null)
        {
            throw new ServiceException("计划模板不存在");
        }
        return buildProgressVO(progress, template);
    }

    @Override
    public List<PlanProgressVO> getMyActivePlans(Long userId)
    {
        List<BballTrainingPlanProgress> progressList = progressMapper.selectActiveByUser(userId);
        List<PlanProgressVO> result = new ArrayList<>();
        for (BballTrainingPlanProgress progress : progressList)
        {
            BballTrainingPlanTemplate template = templateMapper.selectById(progress.getTemplateId());
            if (template != null)
            {
                result.add(buildProgressVO(progress, template));
            }
        }
        return result;
    }

    @Override
    public PlanDayDetailVO getTodayDrills(Long userId, Long templateId)
    {
        BballTrainingPlanProgress progress = getActiveProgress(userId, templateId);
        BballTrainingPlanTemplate template = templateMapper.selectById(templateId);
        if (template == null)
        {
            throw new ServiceException("计划模板不存在");
        }
        return PlanStagesHelper.buildDayDetailVO(
                template.getStagesJson(), progress.getCompletedDaysJson(), progress.getCurrentDay());
    }

    @Override
    @Transactional
    public int completeDrill(Long userId, Long templateId, int day, String mode, Long recordId)
    {
        if (mode == null || mode.isEmpty())
        {
            throw new ServiceException("训练模式不能为空");
        }

        BballTrainingPlanProgress progress = getActiveProgress(userId, templateId);
        BballTrainingPlanTemplate template = templateMapper.selectById(templateId);
        if (template == null)
        {
            throw new ServiceException("计划模板不存在");
        }
        if (day < 1 || day > template.getDurationDays())
        {
            throw new ServiceException("训练天数不合法");
        }
        if (!PlanStagesHelper.isDrillInPlan(template.getStagesJson(), day, mode))
        {
            throw new ServiceException("该训练不在当天计划中");
        }

        // 更新 completedDaysJson
        JSONObject daysObj = PlanStagesHelper.parseCompletedDays(progress.getCompletedDaysJson());
        String dayKey = String.valueOf(day);
        JSONObject dayData = daysObj.getJSONObject(dayKey);
        if (dayData == null)
        {
            dayData = new JSONObject();
            dayData.put("completedAt", DateUtils.dateTimeNow("yyyy-MM-dd HH:mm:ss"));
            dayData.put("drills", new JSONArray());
        }

        JSONArray drills = dayData.getJSONArray("drills");
        for (int i = 0; i < drills.size(); i++)
        {
            if (mode.equals(drills.getJSONObject(i).getString("mode")))
            {
                throw new ServiceException("该训练项已完成，无需重复标记");
            }
        }

        JSONObject drillRecord = new JSONObject();
        drillRecord.put("mode", mode);
        drillRecord.put("recordId", recordId);
        drillRecord.put("completedAt", DateUtils.dateTimeNow("yyyy-MM-dd HH:mm:ss"));
        drills.add(drillRecord);
        dayData.put("drills", drills);
        daysObj.put(dayKey, dayData);

        progress.setCompletedDaysJson(daysObj.toJSONString());
        progress.setLastActiveAt(DateUtils.getNowDate());
        progress.setUpdateBy(SecurityUtils.getUsername());
        progress.setUpdateTime(DateUtils.getNowDate());

        // 当天全部完成则推进currentDay
        boolean dayFullyCompleted = PlanStagesHelper.isDayFullyCompleted(
                template.getStagesJson(), day, drills);
        if (dayFullyCompleted && day >= progress.getCurrentDay())
        {
            int nextDay = day + 1;
            if (nextDay > template.getDurationDays())
            {
                progress.setStatus("completed");
                progress.setCurrentDay(template.getDurationDays());
                log.info("用户[{}]完成训练计划: templateId={}", userId, templateId);
            }
            else
            {
                progress.setCurrentDay(nextDay);
                progress.setCurrentStage(PlanStagesHelper.findStageIndex(
                        template.getStagesJson(), nextDay));
            }
        }

        return progressMapper.update(progress);
    }

    @Override
    @Transactional
    public int pausePlan(Long userId, Long templateId)
    {
        BballTrainingPlanProgress progress = getActiveProgress(userId, templateId);
        progress.setStatus("paused");
        progress.setUpdateBy(SecurityUtils.getUsername());
        progress.setUpdateTime(DateUtils.getNowDate());
        log.info("用户[{}]暂停训练计划: templateId={}", userId, templateId);
        return progressMapper.update(progress);
    }

    @Override
    @Transactional
    public int abandonPlan(Long userId, Long templateId)
    {
        BballTrainingPlanProgress progress = progressMapper.selectByUserAndTemplate(userId, templateId);
        if (progress == null)
        {
            throw new ServiceException("您尚未加入该计划");
        }
        if ("completed".equals(progress.getStatus()) || "abandoned".equals(progress.getStatus()))
        {
            throw new ServiceException("该计划已结束，无法操作");
        }
        progress.setStatus("abandoned");
        progress.setUpdateBy(SecurityUtils.getUsername());
        progress.setUpdateTime(DateUtils.getNowDate());
        log.info("用户[{}]放弃训练计划: templateId={}", userId, templateId);
        return progressMapper.update(progress);
    }

    // ========== 私有方法 ==========

    /**
     * 获取用户active状态的计划进度（含校验）
     */
    private BballTrainingPlanProgress getActiveProgress(Long userId, Long templateId)
    {
        BballTrainingPlanProgress progress = progressMapper.selectByUserAndTemplate(userId, templateId);
        if (progress == null)
        {
            throw new ServiceException("您尚未加入该计划");
        }
        if (!"active".equals(progress.getStatus()))
        {
            throw new ServiceException("该计划不在进行中");
        }
        return progress;
    }

    /**
     * 构建模板VO
     */
    private PlanTemplateVO buildTemplateVO(BballTrainingPlanTemplate template,
                                           BballTrainingPlanProgress progress)
    {
        PlanTemplateVO vo = new PlanTemplateVO();
        vo.setTemplateId(template.getTemplateId());
        vo.setName(template.getName());
        vo.setDescription(template.getDescription());
        vo.setCoverIcon(template.getCoverIcon());
        vo.setDifficulty(template.getDifficulty());
        vo.setDurationDays(template.getDurationDays());
        vo.setCategory(template.getCategory());
        vo.setIsSystem(template.getIsSystem());
        vo.setStagesJson(template.getStagesJson());

        if (progress != null)
        {
            vo.setJoined(true);
            vo.setCurrentDay(progress.getCurrentDay());
            vo.setProgressStatus(progress.getStatus());
            int completedCount = PlanStagesHelper.countCompletedDays(progress.getCompletedDaysJson());
            int percent = template.getDurationDays() > 0
                    ? (completedCount * 100) / template.getDurationDays() : 0;
            vo.setProgressPercent(Math.min(percent, 100));
        }
        else
        {
            vo.setJoined(false);
            vo.setProgressPercent(0);
        }
        return vo;
    }

    /**
     * 构建进度VO
     */
    private PlanProgressVO buildProgressVO(BballTrainingPlanProgress progress,
                                           BballTrainingPlanTemplate template)
    {
        PlanProgressVO vo = new PlanProgressVO();
        vo.setProgressId(progress.getProgressId());
        vo.setTemplateId(progress.getTemplateId());
        vo.setPlanName(template.getName());
        vo.setCoverIcon(template.getCoverIcon());
        vo.setDurationDays(template.getDurationDays());
        vo.setCategory(template.getCategory());
        vo.setCurrentDay(progress.getCurrentDay());
        vo.setCurrentStage(progress.getCurrentStage());
        vo.setStatus(progress.getStatus());
        vo.setStartedAt(progress.getStartedAt());
        vo.setLastActiveAt(progress.getLastActiveAt());
        vo.setCompletedDaysJson(progress.getCompletedDaysJson());
        vo.setStagesJson(template.getStagesJson());

        int completedCount = PlanStagesHelper.countCompletedDays(progress.getCompletedDaysJson());
        vo.setCompletedDayCount(completedCount);
        int percent = template.getDurationDays() > 0
                ? (completedCount * 100) / template.getDurationDays() : 0;
        vo.setProgressPercent(Math.min(percent, 100));

        if ("active".equals(progress.getStatus()))
        {
            PlanDayDetailVO dayDetail = PlanStagesHelper.buildDayDetailVO(
                    template.getStagesJson(), progress.getCompletedDaysJson(), progress.getCurrentDay());
            if (dayDetail != null)
            {
                vo.setTodayDrills(dayDetail.getDrills());
                vo.setTodayTitle(dayDetail.getTitle());
            }
            int nextDay = progress.getCurrentDay() + 1;
            if (nextDay <= template.getDurationDays())
            {
                PlanDayDetailVO nextDetail = PlanStagesHelper.buildDayDetailVO(
                        template.getStagesJson(), progress.getCompletedDaysJson(), nextDay);
                if (nextDetail != null)
                {
                    vo.setNextDayDrills(nextDetail.getDrills());
                }
            }
        }
        return vo;
    }
}
