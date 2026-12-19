package hoop.ballshow.common.core.domain.model;

/**
 * OAuth 回调请求对象
 */
public class SocialCallbackBody
{
    /**
     * 授权码
     */
    private String code;

    /**
     * state
     */
    private String state;

    /**
     * 扩展负载（JSON 字符串）
     */
    private String authCodePayload;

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

