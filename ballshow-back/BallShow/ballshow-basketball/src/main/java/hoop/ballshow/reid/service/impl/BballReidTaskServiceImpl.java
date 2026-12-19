package hoop.ballshow.reid.service.impl;

import com.alibaba.fastjson2.JSON;
import hoop.ballshow.basketball.player.domain.BballGallery;
import hoop.ballshow.basketball.player.domain.BballPlayer;
import hoop.ballshow.basketball.player.mapper.BballGalleryMapper;
import hoop.ballshow.basketball.player.mapper.BballPlayerMapper;
import hoop.ballshow.basketball.player.service.IBballUserProfileService;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.common.utils.file.FileUploadUtils;
import hoop.ballshow.reid.client.ReidApiClient;
import hoop.ballshow.reid.domain.BballReidTask;
import hoop.ballshow.reid.domain.ReidApiResult;
import hoop.ballshow.reid.mapper.BballReidTaskMapper;
import hoop.ballshow.reid.service.IBballReidTaskService;
import hoop.ballshow.reid.support.ReidGalleryMatchSupport;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.annotation.Resource;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * ReID检索任务Service实现（阶段二：含结果富化 + 用户画像更新）
 *
 * @author ballshow
 * @date 2026-03-03
 */
@Service
public class BballReidTaskServiceImpl implements IBballReidTaskService
{
    private static final Logger log = LoggerFactory.getLogger(BballReidTaskServiceImpl.class);

    @Resource
    private BballReidTaskMapper reidTaskMapper;

    @Resource
    private ReidApiClient reidApiClient;

    @Resource
    private BballGalleryMapper galleryMapper;

    @Resource
    private BballPlayerMapper playerMapper;

    @Resource
    private IBballUserProfileService userProfileService;

    @Value("${ballshow.profile}")
    private String uploadPath;

    @Override
    public Long submitTask(MultipartFile file, Integer topK, Long matchId)
    {
        // 1. 保存查询图片到本地
        String imgUrl;
        try
        {
            imgUrl = FileUploadUtils.upload(uploadPath + "/reid/query", file);
        }
        catch (Exception e)
        {
            log.error("查询图片保存失败：{}", e.getMessage());
            throw new RuntimeException("图片上传失败：" + e.getMessage());
        }

        // 2. 创建任务记录（状态：处理中）
        BballReidTask task = new BballReidTask();
        task.setUserId(SecurityUtils.getUserId());
        task.setMatchId(matchId);
        task.setQueryImgUrl(imgUrl);
        task.setTopK(topK != null ? topK : 10);
        task.setStatus("0");
        task.setCreateBy(SecurityUtils.getUsername());
        reidTaskMapper.insertBballReidTask(task);

        // 3. 异步执行ReID检索
        Long taskId = task.getTaskId();
        executeReidAsync(taskId, file, task.getTopK(), SecurityUtils.getUserId());

        return taskId;
    }

    /**
     * 异步执行ReID检索 + 结果富化 + 用户画像更新
     */
    @Async("reidTaskExecutor")
    public void executeReidAsync(Long taskId, MultipartFile file, int topK, Long userId)
    {
        BballReidTask updateTask = new BballReidTask();
        updateTask.setTaskId(taskId);

        try
        {
            byte[] imageBytes = file.getBytes();
            ReidApiResult result = reidApiClient.query(imageBytes, topK);

            // ===== 阶段二新增：结果富化 =====
            enrichResults(result, updateTask);

            // 更新任务状态：成功
            updateTask.setStatus("1");
            updateTask.setResultJson(JSON.toJSONString(result));
            updateTask.setCostMs(result.getCostMs() != null ? result.getCostMs() : 0);
            log.info("ReID任务[{}]执行成功，耗时{}ms", taskId, updateTask.getCostMs());

            // ===== 阶段二新增：更新用户画像检索次数 =====
            try
            {
                userProfileService.incrementTotalSearches(userId);
            }
            catch (Exception e)
            {
                log.warn("更新用户画像检索次数失败（不影响主流程）：{}", e.getMessage());
            }
        }
        catch (Exception e)
        {
            updateTask.setStatus("2");
            updateTask.setErrorMsg(e.getMessage());
            log.error("ReID任务[{}]执行失败：{}", taskId, e.getMessage());
        }

        reidTaskMapper.updateBballReidTask(updateTask);
    }

    /**
     * 结果富化：根据 imgId 查 Gallery 得到 imgUrl/playerId，再查 Player 得到 playerName
     */
    private void enrichResults(ReidApiResult result, BballReidTask updateTask)
    {
        if (result == null || result.getResults() == null || result.getResults().isEmpty())
        {
            return;
        }

        // 1. 收集所有 imgId，并兼容算法返回带扩展名、图库 img_label 去扩展名的情况
        List<String> imgLabels = ReidGalleryMatchSupport.expandImgLabels(result.getResults().stream()
                .map(ReidApiResult.MatchItem::getImgId)
                .collect(Collectors.toList()));

        // 2. 批量查 Gallery
        List<BballGallery> galleries = imgLabels.isEmpty()
                ? Collections.emptyList()
                : galleryMapper.selectBballGalleryByImgLabels(imgLabels);
        Map<String, BballGallery> galleryMap = ReidGalleryMatchSupport.buildGalleryMap(galleries);

        // 3. 遍历结果，填充 imgUrl / playerId / playerName
        Long firstPlayerId = null;
        for (ReidApiResult.MatchItem item : result.getResults())
        {
            BballGallery gallery = ReidGalleryMatchSupport.findGallery(galleryMap, item.getImgId());
            item.setImgUrl(ReidGalleryMatchSupport.resolveImageUrl(gallery, item.getImgId()));
            if (gallery != null && gallery.getPlayerId() != null)
            {
                item.setPlayerId(gallery.getPlayerId());
                // 查球员名
                BballPlayer player = playerMapper.selectBballPlayerByPlayerId(gallery.getPlayerId());
                if (player != null)
                {
                    item.setPlayerName(player.getPlayerName());
                }
                // 记录第一个匹配的球员ID
                if (firstPlayerId == null)
                {
                    firstPlayerId = gallery.getPlayerId();
                }
            }
        }

        // 4. 设置 top-1 球员ID
        if (firstPlayerId != null)
        {
            updateTask.setMatchedPlayerId(firstPlayerId);
        }
    }

    @Override
    public BballReidTask getTaskById(Long taskId)
    {
        return reidTaskMapper.selectBballReidTaskById(taskId);
    }

    @Override
    public List<BballReidTask> getTaskHistory(BballReidTask query)
    {
        query.setUserId(SecurityUtils.getUserId());
        return reidTaskMapper.selectBballReidTaskList(query);
    }

    @Override
    public int deleteTaskById(Long taskId)
    {
        return reidTaskMapper.deleteBballReidTaskById(taskId);
    }

    @Override
    public int deleteTaskByIds(Long[] taskIds)
    {
        return reidTaskMapper.deleteBballReidTaskByIds(taskIds);
    }
}
