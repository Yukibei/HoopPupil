package hoop.ballshow.community.domain;

import java.io.Serializable;
import java.util.Date;
import java.util.List;

/**
 * 比赛球员评分对象 bball_game_player_rating
 */
public class BballGamePlayerRating implements Serializable
{
    private static final long serialVersionUID = 1L;

    private Long id;
    private String gameId;
    private String playerId;
    private String playerName;
    private Long userId;
    private Long parentId;
    private Integer score;
    private String comment;
    private Integer likeCount;
    private Boolean liked;
    private List<BballFileRecord> attachments;
    private Date createTime;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getGameId() { return gameId; }
    public void setGameId(String gameId) { this.gameId = gameId; }
    public String getPlayerId() { return playerId; }
    public void setPlayerId(String playerId) { this.playerId = playerId; }
    public String getPlayerName() { return playerName; }
    public void setPlayerName(String playerName) { this.playerName = playerName; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public Long getParentId() { return parentId; }
    public void setParentId(Long parentId) { this.parentId = parentId; }
    public Integer getScore() { return score; }
    public void setScore(Integer score) { this.score = score; }
    public String getComment() { return comment; }
    public void setComment(String comment) { this.comment = comment; }
    public Integer getLikeCount() { return likeCount; }
    public void setLikeCount(Integer likeCount) { this.likeCount = likeCount; }
    public Boolean getLiked() { return liked; }
    public void setLiked(Boolean liked) { this.liked = liked; }
    public List<BballFileRecord> getAttachments() { return attachments; }
    public void setAttachments(List<BballFileRecord> attachments) { this.attachments = attachments; }
    public Date getCreateTime() { return createTime; }
    public void setCreateTime(Date createTime) { this.createTime = createTime; }
}
