package hoop.ballshow.ai.service;

import java.util.List;
import hoop.ballshow.ai.domain.BballAiVideo;

/**
 * AI视频创作Service接口
 *
 * @author yuki
 * @date 2026-03-04
 */
public interface IBballAiVideoService
{
    public BballAiVideo selectBballAiVideoByVideoId(Long videoId);

    public List<BballAiVideo> selectBballAiVideoList(BballAiVideo bballAiVideo);

    /**
     * 创建AI视频任务（同步插入记录，异步调AI生成）
     *
     * @param bballAiVideo 视频任务参数
     * @return 视频ID
     */
    public Long createVideoTask(BballAiVideo bballAiVideo);

    /**
     * 【新增】创建AI创意视频任务（支持文字/图片/视频输入）
     *
     * @param bballAiVideo 创意视频任务参数
     * @return 视频ID
     */
    public Long createCreativeVideoTask(BballAiVideo bballAiVideo);

    public int deleteBballAiVideoByVideoIds(Long[] videoIds);

    public int deleteBballAiVideoByVideoId(Long videoId);

    /**
     * 增加播放次数
     */
    public int incrementViewCount(Long videoId);

    /**
     * 【阶段五新增】主动同步外部API任务状态
     *
     * @param videoId 视频ID
     * @return 同步后的视频记录
     */
    public BballAiVideo syncExternalStatus(Long videoId);

    /**
     * 【阶段五新增】获取视频文件路径（供下载用）
     *
     * @param videoId 视频ID
     * @return 视频文件本地路径，不存在则返回null
     */
    public String getVideoFilePath(Long videoId);
}