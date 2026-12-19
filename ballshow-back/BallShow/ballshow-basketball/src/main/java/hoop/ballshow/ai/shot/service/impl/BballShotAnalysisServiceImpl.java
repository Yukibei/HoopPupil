package hoop.ballshow.ai.shot.service.impl;

import hoop.ballshow.ai.shot.client.ShotAnalysisApiClient;
import hoop.ballshow.ai.shot.domain.BballShotAnalysisTask;
import hoop.ballshow.ai.shot.domain.BballShotEvent;
import hoop.ballshow.ai.shot.domain.ShotAnalysisApiResult;
import hoop.ballshow.ai.shot.mapper.BballShotAnalysisTaskMapper;
import hoop.ballshow.ai.shot.mapper.BballShotEventMapper;
import hoop.ballshow.ai.shot.service.IBballShotAnalysisService;
import hoop.ballshow.basketball.match.domain.BballShotChart;
import hoop.ballshow.basketball.match.service.IBballShotChartService;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.common.utils.file.FileUploadUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.annotation.Resource;
import java.io.File;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;

/**
 * 投篮 AI 分析服务实现
 *
 * @author ballshow
 */
@Service
public class BballShotAnalysisServiceImpl implements IBballShotAnalysisService
{
    private static final Logger log = LoggerFactory.getLogger(BballShotAnalysisServiceImpl.class);

    @Resource
    private BballShotAnalysisTaskMapper taskMapper;
    @Resource
    private BballShotEventMapper eventMapper;
    @Resource
    private ShotAnalysisApiClient apiClient;
    @Resource
    private IBballShotChartService shotChartService;

    @Value("${ballshow.profile}")
    private String uploadPath;

    @Override
    public Long createTask(MultipartFile file, Long matchId, String season, Integer frameInterval)
    {
        String videoUrl;
        try
        {
            videoUrl = FileUploadUtils.upload(uploadPath + "/shot-analysis/video", file);
        }
        catch (Exception e)
        {
            throw new RuntimeException("视频上传失败: " + e.getMessage());
        }

        BballShotAnalysisTask task = new BballShotAnalysisTask();
        task.setUserId(SecurityUtils.getUserId());
        task.setMatchId(matchId);
        task.setSeason(season);
        task.setVideoUrl(videoUrl);
        task.setFrameInterval(frameInterval != null ? frameInterval : 15);
        task.setStatus("0");
        task.setTotalShots(0);
        task.setClusterCount(0);
        task.setConfirmed(0);
        task.setCreateBy(SecurityUtils.getUsername());
        taskMapper.insertTask(task);

        processAsync(task.getTaskId());
        return task.getTaskId();
    }

    @Async("reidTaskExecutor")
    public void processAsync(Long taskId)
    {
        BballShotAnalysisTask update = new BballShotAnalysisTask();
        update.setTaskId(taskId);
        update.setUpdateBy("system");

        try
        {
            BballShotAnalysisTask task = taskMapper.selectByTaskId(taskId);
            if (task == null)
            {
                throw new RuntimeException("任务不存在");
            }
            File videoFile = resolveVideoFile(task.getVideoUrl());
            if (!videoFile.exists())
            {
                throw new RuntimeException("视频文件不存在: " + videoFile.getAbsolutePath());
            }

            update.setStatus("1");
            taskMapper.updateTask(update);

            long start = System.currentTimeMillis();
            ShotAnalysisApiResult result = apiClient.analyzeVideo(videoFile, task.getFrameInterval());

            List<BballShotEvent> events = convertEvents(taskId, result.getEvents());
            if (!events.isEmpty())
            {
                eventMapper.batchInsertEvents(events);
            }

            update.setStatus("2");
            update.setTotalShots(events.size());
            update.setClusterCount(result.getClusters() != null ? result.getClusters().size() : 0);
            update.setCostSeconds((int) ((System.currentTimeMillis() - start) / 1000));
            taskMapper.updateTask(update);
            log.info("投篮分析任务[{}]完成，shots={}, clusters={}", taskId, update.getTotalShots(), update.getClusterCount());
        }
        catch (Exception e)
        {
            update.setStatus("3");
            update.setErrorMsg(e.getMessage());
            taskMapper.updateTask(update);
            log.error("投篮分析任务[{}]失败: {}", taskId, e.getMessage(), e);
        }
    }

    private File resolveVideoFile(String videoUrl)
    {
        String relPath = videoUrl.replaceFirst("^/profile/?", "");
        String full = (uploadPath.endsWith(File.separator) ? uploadPath : uploadPath + File.separator)
                + relPath.replace("/", File.separator);
        return new File(full);
    }

    private List<BballShotEvent> convertEvents(Long taskId, List<ShotAnalysisApiResult.EventItem> apiEvents) throws Exception
    {
        List<BballShotEvent> list = new ArrayList<>();
        if (apiEvents == null)
        {
            return list;
        }
        for (ShotAnalysisApiResult.EventItem e : apiEvents)
        {
            BballShotEvent item = new BballShotEvent();
            item.setTaskId(taskId);
            item.setFrameIndex(e.getFrameIndex());
            item.setTimestampSec(e.getTimestampSec() != null ? BigDecimal.valueOf(e.getTimestampSec()) : BigDecimal.ZERO);
            item.setClusterId(e.getClusterId());
            item.setZoneCode(e.getZoneCode());
            item.setActionScore(e.getActionScore() != null ? BigDecimal.valueOf(e.getActionScore()) : null);
            item.setHipX(e.getHipX() != null ? BigDecimal.valueOf(e.getHipX()) : null);
            item.setHipY(e.getHipY() != null ? BigDecimal.valueOf(e.getHipY()) : null);
            if (e.getFrameImgBase64() != null && !e.getFrameImgBase64().isEmpty())
            {
                item.setFrameImgUrl(saveFrameImage(taskId, e.getFrameIndex(), e.getFrameImgBase64()));
            }
            list.add(item);
        }
        return list;
    }

    private String saveFrameImage(Long taskId, Integer frameIndex, String base64) throws Exception
    {
        byte[] bytes = Base64.getDecoder().decode(base64);
        Path dir = Paths.get(uploadPath, "shot-analysis", "frame");
        Files.createDirectories(dir);
        String fileName = "task_" + taskId + "_frame_" + frameIndex + ".jpg";
        Path file = dir.resolve(fileName);
        Files.write(file, bytes);
        return "/profile/shot-analysis/frame/" + fileName;
    }

    @Override
    public BballShotAnalysisTask getTaskStatus(Long taskId)
    {
        return taskMapper.selectByTaskId(taskId);
    }

    @Override
    public List<BballShotAnalysisTask> listMyTasks(BballShotAnalysisTask query)
    {
        query.setUserId(SecurityUtils.getUserId());
        return taskMapper.selectList(query);
    }

    @Override
    public List<BballShotEvent> getEvents(Long taskId)
    {
        return eventMapper.selectByTaskId(taskId);
    }

    @Override
    public int annotate(Long taskId, List<BballShotEvent> events)
    {
        if (events == null || events.isEmpty())
        {
            return 0;
        }
        int c = 0;
        for (BballShotEvent e : events)
        {
            if (e.getEventId() == null)
            {
                continue;
            }
            c += eventMapper.updateEventAnnotation(e);
        }
        return c;
    }

    @Override
    public int confirm(Long taskId)
    {
        BballShotAnalysisTask task = taskMapper.selectByTaskId(taskId);
        if (task == null)
        {
            throw new RuntimeException("任务不存在");
        }
        if (task.getConfirmed() != null && task.getConfirmed() == 1)
        {
            throw new RuntimeException("任务已确认入库，请勿重复确认");
        }
        List<BballShotEvent> events = eventMapper.selectByTaskId(taskId);
        Map<String, BballShotChart> grouped = new LinkedHashMap<>();

        for (BballShotEvent e : events)
        {
            if (e.getPlayerId() == null || e.getFgMade() == null || e.getZoneCode() == null || e.getZoneCode().isEmpty())
            {
                continue;
            }
            String key = e.getPlayerId() + "|" + task.getMatchId() + "|" + String.valueOf(task.getSeason()) + "|" + e.getZoneCode();
            BballShotChart item = grouped.get(key);
            if (item == null)
            {
                item = new BballShotChart();
                item.setPlayerId(e.getPlayerId());
                item.setMatchId(task.getMatchId());
                item.setSeason(task.getSeason());
                item.setZoneCode(e.getZoneCode());
                item.setFgMade(0);
                item.setFgAttempted(0);
                grouped.put(key, item);
            }
            item.setFgMade(item.getFgMade() + (e.getFgMade() == 1 ? 1 : 0));
            item.setFgAttempted(item.getFgAttempted() + 1);
        }

        if (!grouped.isEmpty())
        {
            shotChartService.batchInsertBballShotChart(new ArrayList<>(grouped.values()));
        }
        BballShotAnalysisTask update = new BballShotAnalysisTask();
        update.setTaskId(taskId);
        update.setConfirmed(1);
        update.setUpdateBy(SecurityUtils.getUsername());
        return taskMapper.updateTask(update);
    }

    @Override
    public int deleteTaskByIds(Long[] taskIds)
    {
        eventMapper.deleteByTaskIds(taskIds);
        return taskMapper.deleteByTaskIds(taskIds);
    }
}
