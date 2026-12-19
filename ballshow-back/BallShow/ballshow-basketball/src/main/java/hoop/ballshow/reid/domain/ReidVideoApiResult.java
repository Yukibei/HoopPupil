package hoop.ballshow.reid.domain;

import com.alibaba.fastjson2.annotation.JSONField;

import java.util.List;

/**
 * ReID 视频检索 API 返回结构
 * Python 服务 /reid/video/query 返回格式
 *
 * @author ballshow
 */
public class ReidVideoApiResult
{
    /** 每帧识别结果 */
    private List<FrameResult> frames;

    /** 总帧数 */
    @JSONField(name = "total_frames")
    private Integer totalFrames;

    /** 总耗时(毫秒) */
    @JSONField(name = "cost_ms")
    private Integer costMs;

    public List<FrameResult> getFrames()
    {
        return frames;
    }

    public void setFrames(List<FrameResult> frames)
    {
        this.frames = frames;
    }

    public Integer getTotalFrames()
    {
        return totalFrames;
    }

    public void setTotalFrames(Integer totalFrames)
    {
        this.totalFrames = totalFrames;
    }

    public Integer getCostMs()
    {
        return costMs;
    }

    public void setCostMs(Integer costMs)
    {
        this.costMs = costMs;
    }

    public static class FrameResult
    {
        @JSONField(name = "frame_index")
        private Integer frameIndex;

        @JSONField(name = "timestamp_sec")
        private Double timestampSec;

        private List<ReidApiResult.MatchItem> results;

        public Integer getFrameIndex()
        {
            return frameIndex;
        }

        public void setFrameIndex(Integer frameIndex)
        {
            this.frameIndex = frameIndex;
        }

        public Double getTimestampSec()
        {
            return timestampSec;
        }

        public void setTimestampSec(Double timestampSec)
        {
            this.timestampSec = timestampSec;
        }

        public List<ReidApiResult.MatchItem> getResults()
        {
            return results;
        }

        public void setResults(List<ReidApiResult.MatchItem> results)
        {
            this.results = results;
        }
    }
}
