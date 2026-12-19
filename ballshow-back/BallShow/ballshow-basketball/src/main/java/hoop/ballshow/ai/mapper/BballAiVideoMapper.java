package hoop.ballshow.ai.mapper;

import java.util.List;
import hoop.ballshow.ai.domain.BballAiVideo;

/**
 * AI视频创作Mapper接口
 *
 * @author yuki
 * @date 2026-03-04
 */
public interface BballAiVideoMapper
{
    public BballAiVideo selectBballAiVideoByVideoId(Long videoId);

    public List<BballAiVideo> selectBballAiVideoList(BballAiVideo bballAiVideo);

    public int insertBballAiVideo(BballAiVideo bballAiVideo);

    public int updateBballAiVideo(BballAiVideo bballAiVideo);

    public int deleteBballAiVideoByVideoId(Long videoId);

    public int deleteBballAiVideoByVideoIds(Long[] videoIds);

    /**
     * 增加播放次数
     */
    public int incrementViewCount(Long videoId);
}