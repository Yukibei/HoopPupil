package hoop.ballshow.common.core.domain.model;

/**
 * 第三方登录请求对象
 */
public class SocialLoginBody
{
    /**
     * 平台标识，如 google/github/mock
     */
    private String provider;

    /**
     * 授权码（第一阶段为 mock code）
     */
    private String code;

    /**
     * 授权状态码，防 CSRF
     */
    private String state;

    /**
     * 扩展负载（JSON 字符串）
     */
    private String authCodePayload;

    public String getProvider()
    {
        return provider;
    }

    public void setProvider(String provider)
    {
        this.provider = provider;
    }

    public String getCode()
    {
        return code;
    }

    public void setCode(String code)
    {
        this.code = code;
    }

    public String getState()
    {
        return state;
    }

    public void setState(String state)
    {
        this.state = state;
    }

    public String getAuthCodePayload()
    {
        return authCodePayload;
    }

    public void setAuthCodePayload(String authCodePayload)
    {
        this.authCodePayload = authCodePayload;
    }
}

