package hoop.ballshow.framework.web.service;

import java.io.Serializable;

/**
 * 第三方授权上下文
 */
public class SocialAuthorizeInfo implements Serializable
{
    private static final long serialVersionUID = 1L;

    private String provider;

    /**
     * 授权模式：mock / real
     */
    private String mode;

    private String state;

    private String code;

    private String authorizeUrl;

    private String origin;

    private String providerUserId;

    private String nickName;

    private String email;

    private String avatar;

    public String getProvider()
    {
        return provider;
    }

    public void setProvider(String provider)
    {
        this.provider = provider;
    }

    public String getMode()
    {
        return mode;
    }

    public void setMode(String mode)
    {
        this.mode = mode;
    }

    public String getState()
    {
        return state;
    }

    public void setState(String state)
    {
        this.state = state;
    }

    public String getCode()
    {
        return code;
    }

    public void setCode(String code)
    {
        this.code = code;
    }

    public String getAuthorizeUrl()
    {
        return authorizeUrl;
    }

    public void setAuthorizeUrl(String authorizeUrl)
    {
        this.authorizeUrl = authorizeUrl;
    }

    public String getOrigin()
    {
        return origin;
    }

    public void setOrigin(String origin)
    {
        this.origin = origin;
    }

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

