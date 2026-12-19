package hoop.ballshow.community.domain;

import java.io.Serializable;
import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;

public class BballFollow implements Serializable
{
    private static final long serialVersionUID = 1L;

    private Long followId;
    private Long followerId;
    private Long followeeId;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date createTime;

    /** 非数据库字段：被关注者昵称 */
    private String followeeNickName;
    /** 非数据库字段：被关注者头像 */
    private String followeeAvatar;
    /** 非数据库字段：关注者昵称（粉丝列表用） */
    private String followerNickName;
    /** 非数据库字段：关注者头像（粉丝列表用） */
    private String followerAvatar;

    public void setFollowId(Long followId) { this.followId = followId; }
    public Long getFollowId() { return followId; }
    public void setFollowerId(Long followerId) { this.followerId = followerId; }
    public Long getFollowerId() { return followerId; }
    public void setFolloweeId(Long followeeId) { this.followeeId = followeeId; }
    public Long getFolloweeId() { return followeeId; }
    public void setCreateTime(Date createTime) { this.createTime = createTime; }
    public Date getCreateTime() { return createTime; }
    public void setFolloweeNickName(String followeeNickName) { this.followeeNickName = followeeNickName; }
    public String getFolloweeNickName() { return followeeNickName; }
    public void setFolloweeAvatar(String followeeAvatar) { this.followeeAvatar = followeeAvatar; }
    public String getFolloweeAvatar() { return followeeAvatar; }
    public void setFollowerNickName(String followerNickName) { this.followerNickName = followerNickName; }
    public String getFollowerNickName() { return followerNickName; }
    public void setFollowerAvatar(String followerAvatar) { this.followerAvatar = followerAvatar; }
    public String getFollowerAvatar() { return followerAvatar; }
}