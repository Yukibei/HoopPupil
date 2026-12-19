package hoop.ballshow.framework.web.service.social;

import java.util.Map;

/**
 * 第三方平台适配器
 */
public interface SocialProviderAdapter
{
    String getProvider();

    boolean isConfigured();

    String buildAuthorizeUrl(String state);

    SocialProviderProfile exchangeProfile(String code);

    Map<String, Object> health();
}

