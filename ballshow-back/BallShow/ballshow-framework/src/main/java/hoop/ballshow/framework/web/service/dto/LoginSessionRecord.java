package hoop.ballshow.framework.web.service.dto;

import java.io.Serializable;

/**
 * 当前用户有效登录会话索引。
 */
public class LoginSessionRecord implements Serializable
{
    private static final long serialVersionUID = 1L;

    private Long userId;

    private String accessToken;

    private String refreshToken;

    public LoginSessionRecord()
    {
    }

    public LoginSessionRecord(Long userId, String accessToken, String refreshToken)
    {
        this.userId = userId;
        this.accessToken = accessToken;
        this.refreshToken = refreshToken;
    }

    public Long getUserId()
    {
        return userId;
    }

    public void setUserId(Long userId)
    {
        this.userId = userId;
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
}
