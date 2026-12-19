package hoop.ballshow.reid.domain;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;

/**
 * 视频帧级ReID检索结果对象 bball_reid_video_result
 *
 * @author ballshow
 * @date 2026-03-09
 */
public class BballReidVideoResult implements Serializable
{
    private static final long serialVersionUID = 1L;

    /** 结果ID */
    private Long resultId;

    /** 任务ID */
    private Long taskId;

    /** 帧序号 */
    private Integer frameIndex;

    /** 帧对应的视频时间(秒) */
    private BigDecimal timestampSec;

    /** 识别到的球员ID */
    private Long playerId;

    /** 球员名称 */
    private String playerName;

    /** 视频内稳定人物ID */
    private Long personId;

    /** 匹配的图库图片标识 */
    private String imgId;

    /** 匹配置信度(0~1) */
    private BigDecimal score;

    /** 抽帧图片存储路径 */
    private String frameImgUrl;

    /** 创建时间 */
    private Date createTime;

    public Long getResultId() { return resultId; }
    public void setResultId(Long resultId) { this.resultId = resultId; }

    public Long getTaskId() { return taskId; }
    public void setTaskId(Long taskId) { this.taskId = taskId; }

    public Integer getFrameIndex() { return frameIndex; }
    public void setFrameIndex(Integer frameIndex) { this.frameIndex = frameIndex; }

    public BigDecimal getTimestampSec() { return timestampSec; }
    public void setTimestampSec(BigDecimal timestampSec) { this.timestampSec = timestampSec; }

    public Long getPlayerId() { return playerId; }
    public void setPlayerId(Long playerId) { this.playerId = playerId; }

    public String getPlayerName() { return playerName; }
    public void setPlayerName(String playerName) { this.playerName = playerName; }

    public Long getPersonId() { return personId; }
    public void setPersonId(Long personId) { this.personId = personId; }

    public String getImgId() { return imgId; }
    public void setImgId(String imgId) { this.imgId = imgId; }

    public BigDecimal getScore() { return score; }
    public void setScore(BigDecimal score) { this.score = score; }

    public String getFrameImgUrl() { return frameImgUrl; }
    public void setFrameImgUrl(String frameImgUrl) { this.frameImgUrl = frameImgUrl; }

    public Date getCreateTime() { return createTime; }
    public void setCreateTime(Date createTime) { this.createTime = createTime; }
}
