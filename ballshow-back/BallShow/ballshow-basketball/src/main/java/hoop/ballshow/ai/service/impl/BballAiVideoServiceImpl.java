package hoop.ballshow.ai.service.impl;

import java.util.List;
import java.io.File;
import java.io.InputStream;
import java.io.FileOutputStream;
import java.net.URL;
import java.net.HttpURLConnection;
import com.alibaba.fastjson2.JSON;
import hoop.ballshow.ai.cache.service.AiContentCacheService;
import hoop.ballshow.ai.cache.support.AiContentCacheHit;
import hoop.ballshow.ai.client.AiVideoClient;
import hoop.ballshow.ai.domain.BballAiVideo;
import hoop.ballshow.ai.mapper.BballAiVideoMapper;
import hoop.ballshow.ai.service.IBballAiVideoService;
import hoop.ballshow.ai.service.support.AiVideoCacheSupport;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.common.utils.SecurityUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;
import java.util.concurrent.Executor;

/**
 * AI视频创作Service实现
 *
 * @author yuki
 * @date 2026-03-04
 */
@Service
public class BballAiVideoServiceImpl implements IBballAiVideoService
{
    private static final Logger log = LoggerFactory.getLogger(BballAiVideoServiceImpl.class);

    @Resource
    private BballAiVideoMapper aiVideoMapper;

    @Resource
    private AiVideoClient aiVideoClient;

    @Resource
    private VideoPromptBuilder promptBuilder;

    @Resource
    private AiContentCacheService aiContentCacheService;

    @Resource
    private AiVideoCacheSupport aiVideoCacheSupport;

    @Resource
    @Qualifier("aiTaskExecutor")
    private Executor aiTaskExecutor;

    @Value("${ballshow.profile}")
    private String uploadPath;

    @Override
    public BballAiVideo selectBballAiVideoByVideoId(Long videoId)
    {
        return aiVideoMapper.selectBballAiVideoByVideoId(videoId);
    }

    @Override
    public List<BballAiVideo> selectBballAiVideoList(BballAiVideo bballAiVideo)
    {
        return aiVideoMapper.selectBballAiVideoList(bballAiVideo);
    }

    @Override
    public Long createVideoTask(BballAiVideo video)
    {
        video.setUserId(SecurityUtils.getUserId());
        VideoPromptBuilder.PromptResult promptResult = buildStandardPromptResult(video);
        List<String> imgUrls = mergeVideoImageUrls(video, promptResult);
        AiContentCacheHit cacheHit = aiContentCacheService.findHit(
            aiVideoCacheSupport.buildLookup(video, promptResult.getPrompt(), imgUrls)
        );
        if (cacheHit != null && cacheHit.getSourceRecordId() != null)
        {
            return cacheHit.getSourceRecordId();
        }

        video.setStatus("0");
        video.setCreateBy(SecurityUtils.getUsername());
        video.setCreateTime(DateUtils.getNowDate());
        aiVideoMapper.insertBballAiVideo(video);

        // 通过线程池异步执行（避免同类自调用导致@Async失效）
        final Long vid = video.getVideoId();
        final BballAiVideo snapshot = video;
        final String prompt = promptResult.getPrompt();
        aiTaskExecutor.execute(() -> doGenerateAsync(vid, snapshot, prompt, imgUrls));

        return video.getVideoId();
    }

    /**
     * 【新增】创建AI创意视频任务（支持文字/图片/视频输入）
     */
    @Override
    public Long createCreativeVideoTask(BballAiVideo video)
    {
        video.setUserId(SecurityUtils.getUserId());
        List<String> inputUrls = buildCreativeInputUrls(video);
        if ("kling".equalsIgnoreCase(video.getAiProvider()))
        {
            if ("video".equals(video.getInputType()))
                throw new IllegalArgumentException("可灵仅支持文字或图片输入");
            if ("image".equals(video.getInputType()) && (inputUrls.isEmpty() || video.getInputUrl().trim().isEmpty()))
                throw new IllegalArgumentException("请上传可灵首帧图片");
        }
        String fullPrompt = buildCreativePrompt(video);
        AiContentCacheHit cacheHit = aiContentCacheService.findHit(
            aiVideoCacheSupport.buildLookup(video, fullPrompt, inputUrls)
        );
        if (cacheHit != null && cacheHit.getSourceRecordId() != null)
        {
            return cacheHit.getSourceRecordId();
        }

        video.setStatus("0");
        video.setCreateBy(SecurityUtils.getUsername());
        video.setCreateTime(DateUtils.getNowDate());

        // 默认设置视频类型为创意视频
        if (video.getVideoType() == null || video.getVideoType().isEmpty())
        {
            video.setVideoType("creative");
        }

        aiVideoMapper.insertBballAiVideo(video);

        // 通过线程池异步执行（避免同类自调用导致@Async失效）
        final Long vid = video.getVideoId();
        final BballAiVideo snapshot = video;
        aiTaskExecutor.execute(() -> doGenerateCreativeAsync(vid, snapshot, fullPrompt, inputUrls));

        return video.getVideoId();
    }

    /**
     * 异步生成创意视频（由线程池调用，勿直接在本类中调用）
     */
    private void doGenerateCreativeAsync(Long videoId, BballAiVideo video, String fullPrompt, List<String> inputUrls)
    {
        BballAiVideo update = new BballAiVideo();
        update.setVideoId(videoId);

        try
        {
            // 1. 更新状态为处理中
            update.setStatus("1");
            update.setUpdateTime(DateUtils.getNowDate());
            aiVideoMapper.updateBballAiVideo(update);

            String inputType = video.getInputType();

            // 4. 提交任务到AI服务商
            long startTime = System.currentTimeMillis();
            AiVideoClient.VideoTaskResult submitResult = aiVideoClient.submitTask(
                    fullPrompt, inputUrls, video.getStyle(),
                    video.getDuration() != null ? video.getDuration() : 5,
                    video.getAiProvider(), video.getAspectRatio());

            if ("failed".equals(submitResult.getStatus()))
            {
                throw new RuntimeException(submitResult.getErrorMsg());
            }

            // 5. 保存外部任务ID
            if (submitResult.getExternalTaskId() != null)
            {
                update.setProviderTaskId(submitResult.getExternalTaskId());
                aiVideoMapper.updateBballAiVideo(update);
            }

            // 6. 轮询结果
            AiVideoClient.VideoTaskResult pollResult = aiVideoClient.pollTask(
                    submitResult.getExternalTaskId(), video.getAiProvider(), !inputUrls.isEmpty());
            if ("processing".equals(pollResult.getStatus()))
            {
                throw new RuntimeException("AI视频生成超时，请稍后重试");
            }
            long costSeconds = (System.currentTimeMillis() - startTime) / 1000;

            // 7. 下载视频到本地（防盗链CDN无法直接前端访问）
            String localVideoUrl = downloadToLocal(pollResult.getVideoUrl(), videoId, "video");
            String localThumbUrl = downloadToLocal(pollResult.getThumbnailUrl(), videoId, "thumb");

            // 8. 更新结果
            update.setStatus("2");
            update.setVideoUrl(localVideoUrl != null ? localVideoUrl : pollResult.getVideoUrl());
            update.setThumbnailUrl(localThumbUrl != null ? localThumbUrl : pollResult.getThumbnailUrl());
            update.setCostSeconds((int) costSeconds);
            update.setAiProvider(video.getAiProvider() == null ? aiVideoClient.getProviderName() : video.getAiProvider());
            update.setUpdateTime(DateUtils.getNowDate());
            aiContentCacheService.save(
                aiVideoCacheSupport.buildSaveRequest(videoId, buildFinishedVideo(video, update), fullPrompt, inputUrls, SecurityUtils.getUsername())
            );

            log.info("AI创意视频[{}]生成成功，耗时{}秒，输入类型:{}", videoId, costSeconds, inputType);
        }
        catch (Exception e)
        {
            update.setStatus("3");
            update.setErrorMsg(e.getMessage() == null ? "AI生成失败" : e.getMessage());
            update.setUpdateTime(DateUtils.getNowDate());
            log.error("AI创意视频[{}]生成失败", videoId, e);
        }

        aiVideoMapper.updateBballAiVideo(update);
    }

    /**
     * 异步生成球员视频（由线程池调用，勿直接在本类中调用）
     */
    private void doGenerateAsync(Long videoId, BballAiVideo video, String prompt, List<String> imgUrls)
    {
        BballAiVideo update = new BballAiVideo();
        update.setVideoId(videoId);

        try
        {
            // 1. 更新状态为处理中
            update.setStatus("1");
            update.setUpdateTime(DateUtils.getNowDate());
            aiVideoMapper.updateBballAiVideo(update);

            // 2. 提交任务
            long startTime = System.currentTimeMillis();
            AiVideoClient.VideoTaskResult submitResult = aiVideoClient.submitTask(
                    prompt, imgUrls, video.getStyle(), video.getDuration() != null ? video.getDuration() : 15);

            if ("failed".equals(submitResult.getStatus()))
            {
                throw new RuntimeException(submitResult.getErrorMsg());
            }

            // 【阶段五新增】保存外部任务ID
            if (submitResult.getExternalTaskId() != null)
            {
                update.setProviderTaskId(submitResult.getExternalTaskId());
                aiVideoMapper.updateBballAiVideo(update);
            }

            // 5. 轮询结果（Mock模式直接返回完成）
            AiVideoClient.VideoTaskResult pollResult = aiVideoClient.pollTask(submitResult.getExternalTaskId());
            if ("processing".equals(pollResult.getStatus())) {
                throw new RuntimeException("AI视频生成超时，请稍后重试");
            }
            long costSeconds = (System.currentTimeMillis() - startTime) / 1000;

            // 6. 下载视频到本地（防盗链CDN无法直接前端访问）
            String localVideoUrl = downloadToLocal(pollResult.getVideoUrl(), videoId, "video");
            String localThumbUrl = downloadToLocal(pollResult.getThumbnailUrl(), videoId, "thumb");

            // 7. 更新结果
            update.setStatus("2");
            update.setVideoUrl(localVideoUrl != null ? localVideoUrl : pollResult.getVideoUrl());
            update.setThumbnailUrl(localThumbUrl != null ? localThumbUrl : pollResult.getThumbnailUrl());
            update.setCostSeconds((int) costSeconds);
            update.setAiProvider(aiVideoClient.getProviderName());
            update.setUpdateTime(DateUtils.getNowDate());
            aiContentCacheService.save(
                aiVideoCacheSupport.buildSaveRequest(videoId, buildFinishedVideo(video, update), prompt, imgUrls, SecurityUtils.getUsername())
            );

            log.info("AI视频[{}]生成成功，耗时{}秒", videoId, costSeconds);
        }
        catch (Exception e)
        {
            update.setStatus("3");
            update.setErrorMsg(e.getMessage() == null ? "AI生成失败" : e.getMessage());
            update.setUpdateTime(DateUtils.getNowDate());
            log.error("AI视频[{}]生成失败", videoId, e);
        }

        aiVideoMapper.updateBballAiVideo(update);
    }

    @Override
    public int deleteBballAiVideoByVideoIds(Long[] videoIds)
    {
        return aiVideoMapper.deleteBballAiVideoByVideoIds(videoIds);
    }

    @Override
    public int deleteBballAiVideoByVideoId(Long videoId)
    {
        return aiVideoMapper.deleteBballAiVideoByVideoId(videoId);
    }

    @Override
    public int incrementViewCount(Long videoId)
    {
        return aiVideoMapper.incrementViewCount(videoId);
    }

    /**
     * 【阶段五新增】主动同步外部API任务状态
     */
    @Override
    public BballAiVideo syncExternalStatus(Long videoId)
    {
        BballAiVideo video = aiVideoMapper.selectBballAiVideoByVideoId(videoId);
        if (video == null)
        {
            return null;
        }

        // 仅处理中的任务才需要同步
        if (!"0".equals(video.getStatus()) && !"1".equals(video.getStatus()))
        {
            return video;
        }

        String providerTaskId = video.getProviderTaskId();
        if (providerTaskId == null || providerTaskId.isEmpty())
        {
            log.warn("视频[{}]没有外部任务ID，无法同步", videoId);
            return video;
        }

        try
        {
            AiVideoClient.VideoTaskResult pollResult = aiVideoClient.pollTask(
                    providerTaskId, video.getAiProvider(), "image".equals(video.getInputType()));

            BballAiVideo update = new BballAiVideo();
            update.setVideoId(videoId);
            update.setUpdateTime(DateUtils.getNowDate());

            if ("done".equals(pollResult.getStatus()))
            {
                update.setStatus("2");
                update.setVideoUrl(pollResult.getVideoUrl());
                update.setThumbnailUrl(pollResult.getThumbnailUrl());
                if (pollResult.getCostSeconds() != null)
                {
                    update.setCostSeconds(pollResult.getCostSeconds());
                }
                log.info("视频[{}]外部状态同步完成: 已完成", videoId);
            }
            else if ("failed".equals(pollResult.getStatus()))
            {
                update.setStatus("3");
                update.setErrorMsg(pollResult.getErrorMsg());
                log.info("视频[{}]外部状态同步完成: 失败", videoId);
            }
            else
            {
                log.info("视频[{}]外部状态同步: 仍在处理中", videoId);
                return video;
            }

            aiVideoMapper.updateBballAiVideo(update);
            return aiVideoMapper.selectBballAiVideoByVideoId(videoId);
        }
        catch (Exception e)
        {
            log.error("视频[{}]同步外部状态失败: {}", videoId, e.getMessage());
            return video;
        }
    }

    /**
     * 【阶段五新增】获取视频文件路径
     */
    @Override
    public String getVideoFilePath(Long videoId)
    {
        BballAiVideo video = aiVideoMapper.selectBballAiVideoByVideoId(videoId);
        if (video == null || video.getVideoUrl() == null || video.getVideoUrl().isEmpty())
        {
            return null;
        }

        // 视频URL可能是 /profile/xxx 格式的相对路径
        String videoUrl = video.getVideoUrl();
        if (videoUrl.startsWith("/profile"))
        {
            return uploadPath + videoUrl.substring("/profile".length());
        }

        return videoUrl;
    }

    /**
     * 将远程URL的文件下载到本地存储，返回本地访问路径
     * <p>即梦等AI服务商的CDN有防盗链，前端无法直接访问，需转存到本地</p>
     *
     * @param remoteUrl 远程文件URL
     * @param videoId   视频ID（用于命名）
     * @param type      文件类型标识（video/thumb）
     * @return 本地访问路径（如 /profile/ai-video/video_123.mp4）, 失败返回null
     */
    private String downloadToLocal(String remoteUrl, Long videoId, String type)
    {
        if (remoteUrl == null || remoteUrl.trim().isEmpty())
        {
            return null;
        }
        // 跳过已经是本地路径的
        if (remoteUrl.startsWith("/profile") || remoteUrl.startsWith(uploadPath))
        {
            return remoteUrl;
        }

        try
        {
            String ext = "video".equals(type) ? ".mp4" : ".jpg";
            String fileName = type + "_" + videoId + "_" + System.currentTimeMillis() + ext;
            String subDir = "/ai-video";

            // 确保目录存在
            File dir = new File(uploadPath + subDir);
            if (!dir.exists())
            {
                dir.mkdirs();
            }

            File targetFile = new File(dir, fileName);

            // 下载文件
            HttpURLConnection conn = (HttpURLConnection) new URL(remoteUrl).openConnection();
            conn.setConnectTimeout(15000);
            conn.setReadTimeout(60000);
            conn.setRequestProperty("User-Agent", "BallShow/1.0");
            conn.connect();

            if (conn.getResponseCode() != 200)
            {
                log.warn("下载远程文件失败: HTTP {}, url={}", conn.getResponseCode(), remoteUrl);
                return null;
            }

            try (InputStream in = conn.getInputStream();
                 FileOutputStream out = new FileOutputStream(targetFile))
            {
                byte[] buf = new byte[8192];
                int len;
                while ((len = in.read(buf)) != -1)
                {
                    out.write(buf, 0, len);
                }
            }

            String localPath = "/profile" + subDir + "/" + fileName;
            log.info("远程文件已下载到本地: {} -> {} ({}KB)", type, localPath, targetFile.length() / 1024);
            return localPath;
        }
        catch (Exception e)
        {
            log.warn("下载远程文件异常: type={}, videoId={}, error={}", type, videoId, e.getMessage());
            return null;
        }
    }

    private VideoPromptBuilder.PromptResult buildStandardPromptResult(BballAiVideo video)
    {
        String videoType = video.getVideoType();
        if ("star_compare".equals(videoType))
        {
            return promptBuilder.buildStarComparePrompt(video);
        }
        if ("custom".equals(videoType))
        {
            return promptBuilder.buildCustomPrompt(video);
        }
        return promptBuilder.buildHighlightPrompt(video);
    }

    private List<String> mergeVideoImageUrls(BballAiVideo video, VideoPromptBuilder.PromptResult promptResult)
    {
        List<String> imgUrls = new java.util.ArrayList<>(promptResult.getImgUrls());
        if (video.getSourceImgIds() != null)
        {
            List<String> userImgs = JSON.parseArray(video.getSourceImgIds(), String.class);
            if (userImgs != null)
            {
                imgUrls.addAll(userImgs);
            }
        }
        return imgUrls;
    }

    private List<String> buildCreativeInputUrls(BballAiVideo video)
    {
        List<String> inputUrls = new java.util.ArrayList<>();
        if (("image".equals(video.getInputType()) || "video".equals(video.getInputType()))
            && video.getInputUrl() != null)
        {
            inputUrls.add(video.getInputUrl());
        }
        return inputUrls;
    }

    private String buildCreativePrompt(BballAiVideo video)
    {
        StringBuilder promptSb = new StringBuilder();
        if (video.getPrompt() != null && !video.getPrompt().isEmpty())
        {
            promptSb.append(video.getPrompt());
        }
        else
        {
            promptSb.append("创意篮球主题视频");
        }
        if (video.getStyle() != null && !video.getStyle().isEmpty())
        {
            promptSb.append("，风格：").append(video.getStyle());
        }
        if (video.getDuration() != null)
        {
            promptSb.append("，时长：").append(video.getDuration()).append("秒");
        }
        return promptSb.toString();
    }

    private BballAiVideo buildFinishedVideo(BballAiVideo source, BballAiVideo update)
    {
        BballAiVideo finished = new BballAiVideo();
        finished.setUserId(source.getUserId());
        finished.setPlayerId(source.getPlayerId());
        finished.setVideoType(source.getVideoType());
        finished.setSourceImgIds(source.getSourceImgIds());
        finished.setSourceMatchId(source.getSourceMatchId());
        finished.setStarPlayerName(source.getStarPlayerName());
        finished.setNbaStarId(source.getNbaStarId());
        finished.setPrompt(source.getPrompt());
        finished.setInputType(source.getInputType());
        finished.setInputUrl(source.getInputUrl());
        finished.setStyle(source.getStyle());
        finished.setDuration(source.getDuration());
        finished.setVideoUrl(update.getVideoUrl());
        finished.setThumbnailUrl(update.getThumbnailUrl());
        finished.setAiProvider(update.getAiProvider());
        return finished;
    }
}
