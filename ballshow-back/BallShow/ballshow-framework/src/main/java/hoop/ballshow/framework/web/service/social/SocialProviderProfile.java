package hoop.ballshow.framework.web.service.social;

/**
 * 第三方用户信息标准结构
 */
public class SocialProviderProfile
{
    private String providerUserId;

    private String nickName;

    private String email;

    private String avatar;

    public String getProviderUserId()
    {
        return providerUserId;
    }

    public void setProviderUserId(String providerUserId)
    {
        this.providerUserId = providerUserId;
    }

    public String getNickName()
    {
        return nickName;
    }

    public void setNickName(String nickName)
    {
        this.nickName = nickName;
    }

    public String getEmail()
    {
        return email;
    }

    public void setEmail(String email)
    {
        this.email = email;
    }

    public String getAvatar()
    {
        return avatar;
    }

    public void setAvatar(String avatar)
    {
        this.avatar = avatar;
    }
}

