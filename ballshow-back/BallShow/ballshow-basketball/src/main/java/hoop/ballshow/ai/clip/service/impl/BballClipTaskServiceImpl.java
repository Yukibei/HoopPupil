package hoop.ballshow.ai.clip.service.impl;

import hoop.ballshow.ai.clip.domain.BballClipTask;
import hoop.ballshow.ai.clip.mapper.BballClipTaskMapper;
import hoop.ballshow.ai.clip.service.IBballClipTaskService;
import hoop.ballshow.ai.clip.service.impl.support.ClipAnalyzePhaseHandler;
import hoop.ballshow.ai.clip.service.impl.support.ClipComposePhaseHandler;
import hoop.ballshow.ai.clip.service.impl.support.ClipTaskFactory;
import hoop.ballshow.ai.clip.support.ClipTaskConfigSupport;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.annotation.Resource;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.Executor;

/**
 * 智能剪辑任务服务 — 轻量协调层.
 *
 * 职责仅限 IBballClipTaskService 接口的 6 个方法:
 * - 收请求 → 校验访问权限 → 委托给 factory/handlers
 * - 不持有任何 detect/compose/Python 通信的实现细节
 *
 * 实现细节按 SRP 拆到 service.impl.support 包:
 * - {@link ClipTaskFactory}            数据库初始化、归档、文件路径解析
 * - {@link ClipAnalyzePhaseHandler}    工作室 analyze 阶段(analyze_only)
 * - {@link ClipComposePhaseHandler}    快速 + 工作室 compose 阶段(scoring/segments)
 */
@Service
public class BballClipTaskServiceImpl implements IBballClipTaskService
{
    private static final Logger log = LoggerFactory.getLogger(BballClipTaskServiceImpl.class);

    @Resource
    private BballClipTaskMapper clipTaskMapper;

    @Resource
    private ClipTaskFactory clipTaskFactory;

    @Resource
    private ClipAnalyzePhaseHandler analyzeHandler;

    @Resource
    private ClipComposePhaseHandler composeHandler;

    @Resource
    private ClipTaskConfigSupport configSupport;

    @Resource
    @Qualifier("clipTaskExecutor")
    private Executor clipTaskExecutor;

    @Override
    public Long createTask(MultipartFile file, String clipType, String configJson)
    {
        // 快速模式: 上传 → analyze + compose 串联(沿用旧行为,内部由 composeHandler.runQuick 实现)
        BballClipTask task = clipTaskFactory.persistInitialTask(file, clipType, configJson, null);
        final Long taskId = task.getTaskId();
        clipTaskExecutor.execute(() -> composeHandler.runQuick(taskId));
        return taskId;
    }

    @Override
    public Long analyzeTask(MultipartFile file, String clipType, String configJson)
    {
        // 工作室阶段 1: 仅识别,不合成
        BballClipTask task = clipTaskFactory.persistInitialTask(file, clipType, configJson, null);
        final Long taskId = task.getTaskId();
        clipTaskExecutor.execute(() -> analyzeHandler.run(taskId));
        return taskId;
    }

    @Override
    public void composeTask(Long taskId, String composeConfigJson)
    {
        BballClipTask task = requireAccessibleTask(taskId);
        if (!"editing".equals(task.getPhase()) && !"done".equals(task.getPhase()))
        {
            throw new IllegalStateException("compose requires task in editing/done phase, current=" + task.getPhase());
        }
        if (task.getCachePath() == null || task.getCachePath().isEmpty())
        {
            throw new IllegalStateException("compose requires cache_path from analyze stage");
        }

        Map<String, Object> composeConfig = configSupport.readConfig(composeConfigJson);
        configSupport.validateComposeConfig(composeConfig);

        // 持久化用户编辑后的 config 后异步触发合成
        BballClipTask update = new BballClipTask();
        update.setTaskId(taskId);
        update.setEditConfigJson(configSupport.writeJson(composeConfig));
        update.setPhase("composing");
        update.setStatus("1");
        update.setProgress(60);
        update.setUpdateBy(SecurityUtils.getUsername());
        clipTaskMapper.updateTask(update);

        clipTaskExecutor.execute(() -> composeHandler.runStudio(taskId));
    }

    @Override
    public Long reuseTask(Long sourceTaskId)
    {
        BballClipTask source = requireAccessibleTask(sourceTaskId);
        if (source.getEventsJson() == null || source.getEventsJson().trim().isEmpty())
        {
            throw new IllegalStateException("source task has no events to reuse");
        }
        if (source.getCachePath() == null || source.getCachePath().isEmpty())
        {
            throw new IllegalStateException("source task has no cache_path to reuse");
        }

        BballClipTask task = new BballClipTask();
        task.setUserId(SecurityUtils.getUserId());
        task.setClipType(source.getClipType() != null ? source.getClipType() : "trim");
        task.setTitle(source.getTitle() != null ? source.getTitle() + "-studio" : "studio-task");
        task.setInputVideoUrl(source.getInputVideoUrl());
        task.setPythonInputPath(source.getPythonInputPath());
        task.setCachePath(source.getCachePath());
        task.setEventsJson(source.getEventsJson());
        task.setReusedFromTaskId(sourceTaskId);
        task.setStatus("1");
        task.setPhase("editing");
        task.setProgress(50);
        task.setSegmentCount(0);
        task.setEventCount(source.getEventCount() != null ? source.getEventCount() : 0);
        task.setIsDraft(0);
        task.setCreateBy(SecurityUtils.getUsername());
        task.setCreateTime(DateUtils.getNowDate());
        clipTaskMapper.insertTask(task);

        log.info("clip task[{}] reused from task[{}], events={}, cache={}",
            task.getTaskId(), sourceTaskId, task.getEventCount(), source.getCachePath());
        return task.getTaskId();
    }

    @Override
    public BballClipTask getTaskStatus(Long taskId)
    {
        return requireAccessibleTask(taskId);
    }

    @Override
    public List<BballClipTask> listMyTasks(BballClipTask query)
    {
        query.setUserId(SecurityUtils.getUserId());
        List<BballClipTask> tasks = clipTaskMapper.selectList(query);
        List<BballClipTask> normalized = new ArrayList<>(tasks.size());
        for (BballClipTask task : tasks)
        {
            normalized.add(clipTaskFactory.normalizeCompletedTask(task));
        }
        return normalized;
    }

    @Override
    public int deleteTaskByIds(Long[] taskIds)
    {
        if (taskIds == null || taskIds.length == 0)
        {
            return 0;
        }
        for (Long taskId : taskIds)
        {
            requireAccessibleTask(taskId);
        }
        return clipTaskMapper.deleteByTaskIds(taskIds);
    }

    @Override
    public String getOutputFilePath(Long taskId)
    {
        BballClipTask task = requireAccessibleTask(taskId);
        if (task.getOutputVideoUrl() == null || task.getOutputVideoUrl().isEmpty())
        {
            return null;
        }
        return clipTaskFactory.resolveProfileFile(task.getOutputVideoUrl()).getAbsolutePath();
    }

    /**
     * 拉取任务并校验当前用户访问权限.
     */
    private BballClipTask requireAccessibleTask(Long taskId)
    {
        BballClipTask raw = clipTaskMapper.selectByTaskId(taskId);
        if (raw == null)
        {
            throw new RuntimeException("clip task does not exist");
        }
        BballClipTask task = clipTaskFactory.normalizeCompletedTask(raw);
        Long currentUserId = SecurityUtils.getUserId();
        if (!SecurityUtils.isAdmin(currentUserId) && !Objects.equals(currentUserId, task.getUserId()))
        {
            throw new RuntimeException("clip task access denied");
        }
        return task;
    }
}
