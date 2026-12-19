package hoop.ballshow.pose.service.impl;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.common.utils.file.FileUploadUtils;
import hoop.ballshow.dashboard.service.client.NbaStatsRemoteClient;
import hoop.ballshow.pose.client.PoseApiClient;
import hoop.ballshow.pose.domain.BballPoseTask;
import hoop.ballshow.pose.mapper.BballPoseTaskMapper;
import hoop.ballshow.pose.service.IBballPoseTaskService;
import hoop.ballshow.pose.service.support.PoseTaskAsyncExecutor;
import hoop.ballshow.pose.service.support.PoseTaskResultSupport;
import hoop.ballshow.pose.vo.EnhancedAnalyzeVO;
import hoop.ballshow.pose.vo.PoseAnalyzeVO;
import hoop.ballshow.pose.vo.PoseMatchVO;
import hoop.ballshow.pose.vo.VideoAnalyzeVO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.annotation.Resource;
import java.io.IOException;
import java.util.List;
import java.util.Map;

/**
 * 姿态分析任务Service实现
 *
 * @author ballshow
 * @date 2026-03-10
 */
@Service
public class BballPoseTaskServiceImpl implements IBballPoseTaskService
{
    private static final Logger log = LoggerFactory.getLogger(BballPoseTaskServiceImpl.class);

    @Resource
    private BballPoseTaskMapper poseTaskMapper;

    @Resource
    private PoseApiClient poseApiClient;

    @Resource
    private PoseTaskAsyncExecutor poseTaskAsyncExecutor;

    @Resource
    private NbaStatsRemoteClient nbaStatsRemoteClient;

    @Value("${ballshow.profile}")
    private String uploadPath;

    @Override
    public Long submitAnalyzeTask(MultipartFile file)
    {
        return createAndSubmitImageTask(file, "analyze");
    }

    @Override
    public Long submitMatchTask(MultipartFile file)
    {
        return createAndSubmitImageTask(file, "match");
    }

    @Override
    public Long submitEnhancedTask(MultipartFile file)
    {
        return createAndSubmitImageTask(file, "enhanced");
    }

    @Override
    public Long submitVideoTask(MultipartFile file)
    {
        byte[] videoBytes = readMultipartBytes(file, "视频读取失败");
        Long taskId = createVideoTask(file);
        poseTaskAsyncExecutor.executeVideoTask(taskId, videoBytes, file.getOriginalFilename());
        return taskId;
    }

    // ========== 同步分析方法（直接返回结果） ==========

    @Override
    public PoseAnalyzeVO analyzeAndReturn(MultipartFile file)
    {
        Long taskId = createImageTask(file, "analyze");
        BballPoseTask update = new BballPoseTask();
        update.setTaskId(taskId);
        try
        {
            PoseAnalyzeVO result = poseApiClient.analyzeAction(file.getBytes());
            PoseTaskResultSupport.fillAnalyzeFields(update, result);
            update.setStatus("1");
            update.setUpdateTime(DateUtils.getNowDate());
            poseTaskMapper.updateBballPoseTask(update);
            result.setTaskId(taskId);
            return result;
        }
        catch (Exception e)
        {
            markFailed(update, e.getMessage());
            throw new RuntimeException("动作分析失败: " + e.getMessage());
        }
    }

    @Override
    public PoseMatchVO matchAndReturn(MultipartFile file)
    {
        Long taskId = createImageTask(file, "match");
        BballPoseTask update = new BballPoseTask();
        update.setTaskId(taskId);
        try
        {
            PoseMatchVO result = poseApiClient.matchStar(file.getBytes());
            enrichStarMatches(result);
            PoseTaskResultSupport.fillMatchFields(update, result);
            update.setStatus("1");
            update.setUpdateTime(DateUtils.getNowDate());
            poseTaskMapper.updateBballPoseTask(update);
            result.setTaskId(taskId);
            return result;
        }
        catch (Exception e)
        {
            markFailed(update, e.getMessage());
            throw new RuntimeException("姿态匹配失败: " + e.getMessage());
        }
    }

    @Override
    public EnhancedAnalyzeVO enhancedAndReturn(MultipartFile file)
    {
        Long taskId = createImageTask(file, "enhanced");
        BballPoseTask update = new BballPoseTask();
        update.setTaskId(taskId);
        try
        {
            EnhancedAnalyzeVO result = poseApiClient.analyzeEnhanced(file.getBytes());
            PoseTaskResultSupport.fillEnhancedFields(update, result);
            update.setStatus("1");
            update.setUpdateTime(DateUtils.getNowDate());
            poseTaskMapper.updateBballPoseTask(update);
            result.setTaskId(taskId);
            return result;
        }
        catch (Exception e)
        {
            markFailed(update, e.getMessage());
            throw new RuntimeException("增强分析失败: " + e.getMessage());
        }
    }

    @Override
    public VideoAnalyzeVO videoAndReturn(MultipartFile file)
    {
        Long taskId = createVideoTask(file);
        BballPoseTask update = new BballPoseTask();
        update.setTaskId(taskId);
        try
        {
            VideoAnalyzeVO result = poseApiClient.analyzeVideo(file.getBytes());
            PoseTaskResultSupport.backfillVideoSourceFileName(result, file.getOriginalFilename());
            PoseTaskResultSupport.fillVideoFields(update, result);
            update.setStatus("1");
            update.setUpdateTime(DateUtils.getNowDate());
            poseTaskMapper.updateBballPoseTask(update);
            result.setTaskId(taskId);
            return result;
        }
        catch (Exception e)
        {
            markFailed(update, e.getMessage());
            throw new RuntimeException("视频分析失败: " + e.getMessage());
        }
    }

    private void enrichStarMatches(PoseMatchVO result)
    {
        if (result == null || result.getTopMatches() == null)
        {
            return;
        }
        for (PoseMatchVO.StarMatchItem item : result.getTopMatches())
        {
            if (item == null || item.getStarName() == null || item.getStarName().trim().isEmpty())
            {
                continue;
            }
            try
            {
                List<Map<String, Object>> players = nbaStatsRemoteClient.searchPlayer(item.getStarName());
                if (players.isEmpty())
                {
                    continue;
                }
                Map<String, Object> player = players.get(0);
                String playerId = String.valueOf(player.getOrDefault("player_id", ""));
                String playerName = String.valueOf(player.getOrDefault("name", item.getStarName()));
                String teamAbbr = String.valueOf(player.getOrDefault("team_abbr", ""));
                item.setPlayerId(playerId);
                item.setPlayerName(playerName);
                item.setTeamAbbr(teamAbbr);
                if (playerId != null && !playerId.trim().isEmpty() && !"null".equalsIgnoreCase(playerId))
                {
                    item.setAvatarUrl("https://cdn.nba.com/headshots/nba/latest/1040x760/" + playerId.trim() + ".png");
                }
            }
            catch (Exception e)
            {
                log.warn("补齐姿态匹配球星资料失败 starName={}", item.getStarName(), e);
            }
        }
    }

    /**
     * 通用图片任务流程：保存图片 -> 创建任务 -> 异步处理
     */
    private Long createAndSubmitImageTask(MultipartFile file, String taskType)
    {
        byte[] imageBytes = readMultipartBytes(file, "图片读取失败");
        Long taskId = createImageTask(file, taskType);
        poseTaskAsyncExecutor.executeImageTask(taskId, imageBytes, taskType);
        return taskId;
    }

    /**
     * 创建图片类任务记录（保存图片 + 写DB），返回 taskId
     */
    private Long createImageTask(MultipartFile file, String taskType)
    {
        String imgUrl;
        try
        {
            imgUrl = FileUploadUtils.upload(uploadPath + "/pose/" + taskType, file);
        }
        catch (Exception e)
        {
            log.error("姿态图片保存失败: {}", e.getMessage());
            throw new RuntimeException("图片上传失败: " + e.getMessage());
        }

        BballPoseTask task = new BballPoseTask();
        task.setUserId(SecurityUtils.getUserId());
        task.setTaskType(taskType);
        task.setInputType("image");
        task.setImageUrl(imgUrl);
        task.setStatus("0");
        task.setCreateBy(SecurityUtils.getUsername());
        task.setCreateTime(DateUtils.getNowDate());
        poseTaskMapper.insertBballPoseTask(task);
        return task.getTaskId();
    }

    /**
     * 创建视频类任务记录（保存视频 + 写DB），返回 taskId
     */
    private Long createVideoTask(MultipartFile file)
    {
        String videoUrl;
        try
        {
            videoUrl = FileUploadUtils.upload(uploadPath + "/pose/video", file);
        }
        catch (Exception e)
        {
            log.error("视频保存失败: {}", e.getMessage());
            throw new RuntimeException("视频上传失败: " + e.getMessage());
        }

        BballPoseTask task = new BballPoseTask();
        task.setUserId(SecurityUtils.getUserId());
        task.setTaskType("video");
        task.setInputType("video");
        task.setVideoUrl(videoUrl);
        task.setStatus("0");
        task.setCreateBy(SecurityUtils.getUsername());
        task.setCreateTime(DateUtils.getNowDate());
        poseTaskMapper.insertBballPoseTask(task);
        return task.getTaskId();
    }

    /**
     * 标记任务为失败
     */
    private void markFailed(BballPoseTask update, String errorMsg)
    {
        update.setStatus("2");
        update.setErrorMsg(errorMsg);
        update.setUpdateTime(DateUtils.getNowDate());
        poseTaskMapper.updateBballPoseTask(update);
    }

    private byte[] readMultipartBytes(MultipartFile file, String errorPrefix)
    {
        try
        {
            return file.getBytes();
        }
        catch (IOException e)
        {
            throw new RuntimeException(errorPrefix + ": " + e.getMessage(), e);
        }
    }

    // ========== 查询方法 ==========

    @Override
    public BballPoseTask getTaskById(Long taskId)
    {
        return poseTaskMapper.selectBballPoseTaskById(taskId);
    }

    @Override
    public PoseAnalyzeVO getAnalyzeResult(Long taskId)
    {
        BballPoseTask task = getCompletedTask(taskId);
        if (task == null) return null;
        PoseAnalyzeVO vo = JSON.parseObject(task.getMatchResult(), PoseAnalyzeVO.class);
        if (vo != null) vo.setTaskId(taskId);
        return vo;
    }

    @Override
    public PoseMatchVO getMatchResult(Long taskId)
    {
        BballPoseTask task = getCompletedTask(taskId);
        if (task == null) return null;
        PoseMatchVO vo = JSON.parseObject(task.getMatchResult(), PoseMatchVO.class);
        if (vo != null) vo.setTaskId(taskId);
        return vo;
    }

    @Override
    public EnhancedAnalyzeVO getEnhancedResult(Long taskId)
    {
        BballPoseTask task = getCompletedTask(taskId);
        if (task == null) return null;
        EnhancedAnalyzeVO vo = JSON.parseObject(task.getMatchResult(), EnhancedAnalyzeVO.class);
        if (vo != null) vo.setTaskId(taskId);
        return vo;
    }

    @Override
    public VideoAnalyzeVO getVideoResult(Long taskId)
    {
        BballPoseTask task = getCompletedTask(taskId);
        if (task == null) return null;
        VideoAnalyzeVO vo = JSON.parseObject(task.getMatchResult(), VideoAnalyzeVO.class);
        if (vo != null) vo.setTaskId(taskId);
        return vo;
    }

    @Override
    public List<BballPoseTask> listHistory(BballPoseTask query)
    {
        query.setUserId(SecurityUtils.getUserId());
        return poseTaskMapper.selectBballPoseTaskList(query);
    }

    @Override
    public int deleteTaskByIds(Long[] taskIds)
    {
        return poseTaskMapper.deleteBballPoseTaskByIds(taskIds);
    }

    /**
     * 获取已完成的任务（status=1且matchResult非空）
     */
    private BballPoseTask getCompletedTask(Long taskId)
    {
        BballPoseTask task = poseTaskMapper.selectBballPoseTaskById(taskId);
        if (task == null || !"1".equals(task.getStatus()) || task.getMatchResult() == null)
        {
            return null;
        }
        return task;
    }
}
