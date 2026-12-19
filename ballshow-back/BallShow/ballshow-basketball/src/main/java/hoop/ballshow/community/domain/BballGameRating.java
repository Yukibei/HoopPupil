package hoop.ballshow.community.domain;

import java.io.Serializable;
import java.util.Date;

/**
 * 比赛评分对象 bball_game_rating
 */
public class BballGameRating implements Serializable
{
    private static final long serialVersionUID = 1L;

    private Long id;
    private String gameId;
    private Long userId;
    private Integer score;
    private String comment;
    private Date createTime;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getGameId() { return gameId; }
    public void setGameId(String gameId) { this.gameId = gameId; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public Integer getScore() { return score; }
    public void setScore(Integer score) { this.score = score; }
    public String getComment() { return comment; }
    public void setComment(String comment) { this.comment = comment; }
    public Date getCreateTime() { return createTime; }
    public void setCreateTime(Date createTime) { this.createTime = createTime; }
}
