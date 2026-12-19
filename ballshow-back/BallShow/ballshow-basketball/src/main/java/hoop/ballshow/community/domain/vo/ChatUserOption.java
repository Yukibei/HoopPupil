package hoop.ballshow.community.domain.vo;

public class ChatUserOption
{
    private Long userId;

    private String nickName;

    private String avatar;

    private Integer isOnline;

    public Long getUserId()
    {
        return userId;
    }

    public void setUserId(Long userId)
    {
        this.userId = userId;
    }

    public String getNickName()
    {
        return nickName;
    }

    public void setNickName(String nickName)
    {
        this.nickName = nickName;
    }

    public String getAvatar()
    {
        return avatar;
    }

    public void setAvatar(String avatar)
    {
        this.avatar = avatar;
    }

    public Integer getIsOnline()
    {
        return isOnline;
    }

    public void setIsOnline(Integer isOnline)
    {
        this.isOnline = isOnline;
    }
}
