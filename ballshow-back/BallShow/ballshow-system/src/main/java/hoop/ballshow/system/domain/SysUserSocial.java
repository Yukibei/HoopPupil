package hoop.ballshow.system.domain;

import java.util.Date;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

/**
 * 用户第三方登录绑定对象 sys_user_social
 */
public class SysUserSocial
{
    private Long id;

    private Long userId;

    private String provider;

    private String providerUserId;

    private String providerUnionId;

    private String accessToken;

    private String refreshToken;

    private Date expiresAt;

    private String profileJson;

    private Date createTime;

    private Date updateTime;

    public Long getId()
    {
        return id;
    }

    public void setId(Long id)
    {
        this.id = id;
    }

    public Long getUserId()
    {
        return userId;
    }

    public void setUserId(Long userId)
    {
        this.userId = userId;
    }

    public String getProvider()
    {
        return provider;
    }

    public void setProvider(String provider)
    {
        this.provider = provider;
    }

    public String getProviderUserId()
    {
        return providerUserId;
    }

    public void setProviderUserId(String providerUserId)
    {
        this.providerUserId = providerUserId;
    }

    public String getProviderUnionId()
    {
        return providerUnionId;
    }

    public void setProviderUnionId(String providerUnionId)
    {
        this.providerUnionId = providerUnionId;
    }

    public String getAccessToken()
    {
        return accessToken;
    }

    public void setAccessToken(String accessToken)
    {
        this.accessToken = accessToken;
    }

    public String getRefreshToken()
    {
        return refreshToken;
    }

    public void setRefreshToken(String refreshToken)
    {
        this.refreshToken = refreshToken;
    }

    public Date getExpiresAt()
    {
        return expiresAt;
    }

    public void setExpiresAt(Date expiresAt)
    {
        this.expiresAt = expiresAt;
    }

    public String getProfileJson()
    {
        return profileJson;
    }

    public void setProfileJson(String profileJson)
    {
        this.profileJson = profileJson;
    }

    public Date getCreateTime()
    {
        return createTime;
    }

    public void setCreateTime(Date createTime)
    {
        this.createTime = createTime;
    }

    public Date getUpdateTime()
    {
        return updateTime;
    }

    public void setUpdateTime(Date updateTime)
    {
        this.updateTime = updateTime;
    }

    @Override
    public String toString()
    {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
                .append("id", id)
                .append("userId", userId)
                .append("provider", provider)
                .append("providerUserId", providerUserId)
                .append("providerUnionId", providerUnionId)
                .append("expiresAt", expiresAt)
                .append("createTime", createTime)
                .append("updateTime", updateTime)
                .toString();
    }
}

