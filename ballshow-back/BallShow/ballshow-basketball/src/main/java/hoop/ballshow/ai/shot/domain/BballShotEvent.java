package hoop.ballshow.ai.shot.domain;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Date;

/**
 * 投篮检测事件对象 bball_shot_event
 *
 * @author ballshow
 */
public class BballShotEvent implements Serializable
{
    private static final long serialVersionUID = 1L;

    private Long eventId;
    private Long taskId;
    private Integer frameIndex;
    private BigDecimal timestampSec;
    private Integer clusterId;
    private Long playerId;
    private String playerName;
    private String zoneCode;
    private BigDecimal actionScore;
    private BigDecimal hipX;
    private BigDecimal hipY;
    private Integer fgMade;
    private String frameImgUrl;
    private String delFlag;
    private Date createTime;

    public Long getEventId() { return eventId; }
    public void setEventId(Long eventId) { this.eventId = eventId; }
    public Long getTaskId() { return taskId; }
    public void setTaskId(Long taskId) { this.taskId = taskId; }
    public Integer getFrameIndex() { return frameIndex; }
    public void setFrameIndex(Integer frameIndex) { this.frameIndex = frameIndex; }
    public BigDecimal getTimestampSec() { return timestampSec; }
    public void setTimestampSec(BigDecimal timestampSec) { this.timestampSec = timestampSec; }
    public Integer getClusterId() { return clusterId; }
    public void setClusterId(Integer clusterId) { this.clusterId = clusterId; }
    public Long getPlayerId() { return playerId; }
    public void setPlayerId(Long playerId) { this.playerId = playerId; }
    public String getPlayerName() { return playerName; }
    public void setPlayerName(String playerName) { this.playerName = playerName; }
    public String getZoneCode() { return zoneCode; }
    public void setZoneCode(String zoneCode) { this.zoneCode = zoneCode; }
    public BigDecimal getActionScore() { return actionScore; }
    public void setActionScore(BigDecimal actionScore) { this.actionScore = actionScore; }
    public BigDecimal getHipX() { return hipX; }
    public void setHipX(BigDecimal hipX) { this.hipX = hipX; }
    public BigDecimal getHipY() { return hipY; }
    public void setHipY(BigDecimal hipY) { this.hipY = hipY; }
    public Integer getFgMade() { return fgMade; }
    public void setFgMade(Integer fgMade) { this.fgMade = fgMade; }
    public String getFrameImgUrl() { return frameImgUrl; }
    public void setFrameImgUrl(String frameImgUrl) { this.frameImgUrl = frameImgUrl; }
    public String getDelFlag() { return delFlag; }
    public void setDelFlag(String delFlag) { this.delFlag = delFlag; }
    public Date getCreateTime() { return createTime; }
    public void setCreateTime(Date createTime) { this.createTime = createTime; }
}
