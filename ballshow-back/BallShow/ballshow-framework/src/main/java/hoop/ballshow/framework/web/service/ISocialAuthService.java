package hoop.ballshow.framework.web.service;

import java.util.List;
import java.util.Map;
import hoop.ballshow.framework.web.service.dto.LoginTokenPair;

/**
 * 第三方登录服务接口
 */
public interface ISocialAuthService
{
    SocialAuthorizeInfo buildAuthorizeInfo(String provider, String origin);

    SocialAuthorizeInfo getAuthorizeInfo(String provider, String state);

    LoginTokenPair socialLogin(String provider, String code, String state, String authCodePayload);

    String getAuthorizeRedirectUrl(String provider, String state);

    Map<String, Object> providerHealth(String provider);

    List<String> getAllowedOrigins();
}
