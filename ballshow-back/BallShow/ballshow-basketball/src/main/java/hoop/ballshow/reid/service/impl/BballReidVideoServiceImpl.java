package hoop.ballshow.reid.service.impl;

import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.utils.file.FileUploadUtils;
import hoop.ballshow.common.utils.StringUtils;
import hoop.ballshow.reid.client.ReidApiClient;
import hoop.ballshow.reid.domain.BballReidVideoResult;
import hoop.ballshow.reid.domain.BballReidVideoTask;
import hoop.ballshow.reid.domain.ReidApiResult;
import hoop.ballshow.reid.domain.ReidVideoApiResult;
import hoop.ballshow.reid.mapper.BballReidVideoResultMapper;
import hoop.ballshow.reid.mapper.BballReidVideoTaskMapper;
import hoop.ballshow.reid.service.IBballReidVideoService;
import hoop.ballshow.reid.support.ReidGalleryMatchSupport;
import hoop.ballshow.reid.support.ReidVideoSchemaSupport;
import hoop.ballshow.basketball.player.domain.BballGallery;
import hoop.ballshow.basketball.player.domain.BballPlayer;
import hoop.ballshow.basketball.player.mapper.BballGalleryMapper;
import hoop.ballshow.basketball.player.mapper.BballPlayerMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import javax.annotation.Resource;
import java.io.File;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collections;
import java.util.concurrent.Executor;
import java.util.concurrent.RejectedExecutionException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 视频流ReID检索Service实现
 *
 * @author ballshow
 * @date 2026-03-09
 */
@Service
public class BballReidVideoServiceImpl implements IBballReidVideoService
{
    private static final Logger log = LoggerFactory.getLogger(BballReidVideoServiceImpl.class);

    @Resource
    private BballReidVideoTaskMapper videoTaskMapper;

    @Resource
    private BballReidVideoResultMapper videoResultMapper;

    @Resource
    private ReidApiClient reidApiClient;

    @Resource
    private BballGalleryMapper galleryMapper;

    @Resource
    private BballPlayerMapper playerMapper;

    @Resource
    private ReidVideoSchemaSupport schemaSupport;

    @Resource(name = "reidTaskExecutor")
    private Executor reidTaskExecutor;

    @Value("${ballshow.profile}")
    private String uploadPath;

    private static final int VIDEO_REID_TOP_K = 3;
    private final ReidVideoResultReducer resultReducer = new ReidVideoResultReducer();

    @Override
    public Long submitVideoTask(MultipartFile file, Integer frameInterval)
    {
        // 1. 保存视频文件
        String videoUrl;
        try
        {
            videoUrl = FileUploadUtils.upload(uploadPath + "/reid/video", file);
        }
        catch (Exception e)
        {
            log.error("视频文件保存失败：{}", e.getMessage());
            throw new RuntimeException("视频上传失败：" + e.getMessage());
        }

        // 2. 创建任务记录
        BballReidVideoTask task = new BballReidVideoTask();
        task.setUserId(SecurityUtils.getUserId());
        task.setVideoUrl(videoUrl);
        task.setVideoName(file.getOriginalFilename());
        task.setFrameInterval(frameInterval != null ? frameInterval : 30);
        task.setStatus("0");
        task.setTotalFrames(0);
        task.setProcessedFrames(0);
        task.setCreateBy(SecurityUtils.getUsername());
        videoTaskMapper.insertBballReidVideoTask(task);

        Long taskId = task.getTaskId();

        try
        {
            reidTaskExecutor.execute(() -> processVideoAsync(taskId));
        }
        catch (RejectedExecutionException error)
        {
            BballReidVideoTask failedTask = new BballReidVideoTask();
            failedTask.setTaskId(taskId);
            failedTask.setStatus("3");
            failedTask.setErrorMsg("视频检索队列繁忙，请稍后重试");
            videoTaskMapper.updateBballReidVideoTask(failedTask);
            throw new ServiceException("视频检索队列繁忙，请稍后重试");
        }

        return taskId;
    }

    /**
     * 异步处理视频检索：将视频发送给 Python ReID 服务，由 Python 用 OpenCV 抽帧并逐帧 ReID。
     * Java 端无需安装 FFmpeg，便于跨机器部署。
     */
    public void processVideoAsync(Long taskId)
    {
        BballReidVideoTask updateTask = new BballReidVideoTask();
        updateTask.setTaskId(taskId);

        try
        {
            schemaSupport.ensureSchemaReady();

            // 1. 查询任务信息
            BballReidVideoTask task = videoTaskMapper.selectBballReidVideoTaskById(taskId);
            if (task == null)
            {
                throw new RuntimeException("任务不存在");
            }

            String videoUrl = task.getVideoUrl();
            int frameInterval = task.getFrameInterval() != null ? task.getFrameInterval() : 30;

            // 2. 解析视频实际路径
            String relPath = videoUrl.replaceFirst("^/profile/?", "");
            String videoPath = (uploadPath.endsWith(File.separator) ? uploadPath : uploadPath + File.separator) + relPath.replace("/", File.separator);
            File videoFile = new File(videoPath);
            if (!videoFile.exists())
            {
                throw new RuntimeException("视频文件不存在: " + videoPath);
            }

            updateTask.setStatus("1");
            videoTaskMapper.updateBballReidVideoTask(updateTask);

            // 3. 调用 Python ReID 服务（OpenCV 抽帧 + 逐帧 ReID，无需 FFmpeg）
            ReidVideoApiResult apiResult = reidApiClient.videoQuery(videoFile, frameInterval, VIDEO_REID_TOP_K);

            if (apiResult == null || apiResult.getFrames() == null || apiResult.getFrames().isEmpty())
            {
                log.warn("视频检索任务[{}]：Python 服务未返回结果，请确认 reid.api.mock=false 且 ReID 服务已启动", taskId);
                updateTask.setStatus("3");
                updateTask.setErrorMsg("算法服务未返回识别结果，请确认 Python ReID 服务(8000端口)已启动");
                updateTask.setTotalFrames(0);
                updateTask.setProcessedFrames(0);
                videoTaskMapper.updateBballReidVideoTask(updateTask);
                return;
            }

            int totalFrames = apiResult.getFrames().size();
            updateTask.setTotalFrames(totalFrames);
            videoTaskMapper.updateBballReidVideoTask(updateTask);

            // 4. 结果入库：保留每帧多目标结果，再做人物级稳定化，避免同一球员被拆成多个候选
            List<ReidVideoResultReducer.VideoObservation> observations = new ArrayList<>();
            for (int i = 0; i < apiResult.getFrames().size(); i++)
            {
                ReidVideoApiResult.FrameResult fr = apiResult.getFrames().get(i);
                if (fr.getResults() != null)
                {
                    for (ReidApiResult.MatchItem item : fr.getResults())
                    {
                        if (item == null || StringUtils.isEmpty(item.getImgId()))
                        {
                            continue;
                        }
                        enrichMatchItem(item);
                        observations.add(new ReidVideoResultReducer.VideoObservation(
                            fr.getFrameIndex() != null ? fr.getFrameIndex() : (i + 1),
                            fr.getTimestampSec() != null ? BigDecimal.valueOf(fr.getTimestampSec()) : BigDecimal.ZERO,
                            item.getPlayerId(),
                            item.getPlayerName(),
                            item.getImgId(),
                            item.getScore() != null ? BigDecimal.valueOf(item.getScore()) : BigDecimal.ZERO,
                            item.getPersonId()
                        ));
                    }
                }

                updateTask.setProcessedFrames(i + 1);
                if ((i + 1) % 10 == 0 || i == apiResult.getFrames().size() - 1)
                {
                    videoTaskMapper.updateBballReidVideoTask(updateTask);
                }
            }

            List<BballReidVideoResult> stabilizedResults = resultReducer.stabilizeResults(taskId, observations);
            if (!stabilizedResults.isEmpty())
            {
                videoResultMapper.batchInsertResults(stabilizedResults);
            }

            updateTask.setStatus("2");
            updateTask.setProcessedFrames(totalFrames);
            videoTaskMapper.updateBballReidVideoTask(updateTask);
            log.info("视频检索任务[{}]完成，共{}帧，稳定结果{}条", taskId, totalFrames, stabilizedResults.size());
        }
        catch (Exception e)
        {
            updateTask.setStatus("3");
            updateTask.setErrorMsg(e.getMessage());
            videoTaskMapper.updateBballReidVideoTask(updateTask);
            log.error("视频检索任务[{}]执行失败：{}", taskId, e.getMessage(), e);
        }
    }

    /**
     * 根据 imgId 查 Gallery 填充 playerId、playerName
     */
    private void enrichMatchItem(ReidApiResult.MatchItem item)
    {
        if (item == null || StringUtils.isEmpty(item.getImgId()))
        {
            return;
        }
        List<String> imgLabels = ReidGalleryMatchSupport.expandImgLabels(item.getImgId());
        List<BballGallery> galleries = imgLabels.isEmpty()
                ? Collections.emptyList()
                : galleryMapper.selectBballGalleryByImgLabels(imgLabels);
        BballGallery g = ReidGalleryMatchSupport.findGallery(
                ReidGalleryMatchSupport.buildGalleryMap(galleries), item.getImgId());
        item.setImgUrl(ReidGalleryMatchSupport.resolveImageUrl(g, item.getImgId()));
        if (g != null)
        {
            if (g.getPlayerId() != null)
            {
                item.setPlayerId(g.getPlayerId());
                BballPlayer player = playerMapper.selectBballPlayerByPlayerId(g.getPlayerId());
                if (player != null && player.getPlayerName() != null)
                {
                    item.setPlayerName(player.getPlayerName());
                }
            }
        }
    }

    @Override
    public BballReidVideoTask getTaskStatus(Long taskId)
    {
        return getTaskStatus(taskId, SecurityUtils.getUserId());
    }

    @Override
    public BballReidVideoTask getTaskStatus(Long taskId, Long userId)
    {
        BballReidVideoTask task = videoTaskMapper.selectBballReidVideoTaskByIdAndUserId(taskId, userId);
        if (task != null)
        {
            int total = task.getTotalFrames() != null ? task.getTotalFrames() : 0;
            int processed = task.getProcessedFrames() != null ? task.getProcessedFrames() : 0;
            task.setProgress(total > 0 ? processed * 100 / total : "2".equals(task.getStatus()) ? 100 : 0);
        }
        return task;
    }

    @Override
    public List<BballReidVideoTask> getTaskHistory(BballReidVideoTask query)
    {
        query.setUserId(SecurityUtils.getUserId());
        return videoTaskMapper.selectBballReidVideoTaskList(query);
    }

    @Override
    public Map<String, Object> getTimeline(Long taskId)
    {
        schemaSupport.ensureSchemaReady();
        if (videoTaskMapper.selectBballReidVideoTaskByIdAndUserId(taskId, SecurityUtils.getUserId()) == null)
        {
            throw new ServiceException("任务不存在或无权访问");
        }
        List<BballReidVideoResult> allResults = videoResultMapper.selectResultsByTaskId(taskId);
        List<Map<String, Object>> segments = resultReducer.buildTimelineSegments(allResults);

        Map<String, Object> data = new HashMap<>();
        data.put("segments", segments);
        data.put("allResults", allResults);
        return data;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int deleteVideoTaskByIds(Long[] taskIds)
    {
        Long userId = SecurityUtils.getUserId();
        int deletedTasks = videoTaskMapper.deleteBballReidVideoTaskByIdsAndUserId(taskIds, userId);
        videoResultMapper.deleteResultsByTaskIdsAndUserId(taskIds, userId);
        return deletedTasks;
    }
}
