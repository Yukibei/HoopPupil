package hoop.ballshow.reid.domain;

import com.alibaba.fastjson2.annotation.JSONField;

import java.util.List;

/**
 * 算法API返回结果结构
 * 约定格式：{"results":[{"img_id":"xxx","score":0.98}],"cost_ms":35}
 *
 * @author ballshow
 * @date 2026-03-03
 */
public class ReidApiResult
{
    /** 匹配结果列表 */
    private List<MatchItem> results;

    /** 算法耗时(毫秒) */
    @JSONField(name = "cost_ms")
    private Integer costMs;

    /** 是否Mock数据 */
    private Boolean mock;

    public List<MatchItem> getResults()
    {
        return results;
    }

    public void setResults(List<MatchItem> results)
    {
        this.results = results;
    }

    public Integer getCostMs()
    {
        return costMs;
    }

    public void setCostMs(Integer costMs)
    {
        this.costMs = costMs;
    }

    public Boolean getMock()
    {
        return mock;
    }

    public void setMock(Boolean mock)
    {
        this.mock = mock;
    }

    /**
     * 单条匹配结果
     */
    public static class MatchItem
    {
        /** 图片ID（对应 bball_gallery.img_label） */
        @JSONField(name = "img_id")
        private String imgId;

        /** 相似度分数（0-1） */
        private Double score;

        /** 图片URL（查库后填充，非算法返回） */
        private String imgUrl;

        /** 球员ID（查库后填充） */
        private Long playerId;

        /** 球员名称（查库后填充） */
        private String playerName;

        /** 稳定人物ID（视频跟踪链路返回） */
        @JSONField(name = "person_id")
        private Long personId;

        /** 当前轨迹ID（视频跟踪链路返回） */
        @JSONField(name = "track_id")
        private Long trackId;

        public String getImgId()
        {
            return imgId;
        }

        public void setImgId(String imgId)
        {
            this.imgId = imgId;
        }

        public Double getScore()
        {
            return score;
        }

        public void setScore(Double score)
        {
            this.score = score;
        }

        public String getImgUrl()
        {
            return imgUrl;
        }

        public void setImgUrl(String imgUrl)
        {
            this.imgUrl = imgUrl;
        }

        public Long getPlayerId()
        {
            return playerId;
        }

        public void setPlayerId(Long playerId)
        {
            this.playerId = playerId;
        }

        public String getPlayerName()
        {
            return playerName;
        }

        public void setPlayerName(String playerName)
        {
            this.playerName = playerName;
        }

        public Long getPersonId()
        {
            return personId;
        }

        public void setPersonId(Long personId)
        {
            this.personId = personId;
        }

        public Long getTrackId()
        {
            return trackId;
        }

        public void setTrackId(Long trackId)
        {
            this.trackId = trackId;
        }
    }
}
