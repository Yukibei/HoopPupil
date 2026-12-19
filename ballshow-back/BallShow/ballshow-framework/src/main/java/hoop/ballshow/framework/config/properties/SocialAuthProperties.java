package hoop.ballshow.framework.config.properties;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * 第三方登录配置
 */
@Component
@ConfigurationProperties(prefix = "social")
public class SocialAuthProperties
{
    /**
     * 允许的前端来源白名单
     */
    private List<String> allowedOrigins = new ArrayList<String>();

    /**
     * 平台配置
     */
    private Map<String, ProviderConfig> providers = new HashMap<String, ProviderConfig>();

    public List<String> getAllowedOrigins()
    {
        return allowedOrigins;
    }

    public void setAllowedOrigins(List<String> allowedOrigins)
    {
        this.allowedOrigins = allowedOrigins;
    }

    public Map<String, ProviderConfig> getProviders()
    {
        return providers;
    }

    public void setProviders(Map<String, ProviderConfig> providers)
    {
        this.providers = providers;
    }

    public static class ProviderConfig
    {
        /**
         * 是否启用真实 OAuth
         */
        private boolean enabled;

        private String clientId;

        private String clientSecret;

        private String authorizeUrl;

        private String tokenUrl;

        private String userInfoUrl;

        private String redirectUri;

        private String scope;

        public boolean isEnabled()
        {
            return enabled;
        }

        public void setEnabled(boolean enabled)
        {
            this.enabled = enabled;
        }

        public String getClientId()
        {
            return clientId;
        }

        public void setClientId(String clientId)
        {
            this.clientId = clientId;
        }

        public String getClientSecret()
        {
            return clientSecret;
        }

        public void setClientSecret(String clientSecret)
        {
            this.clientSecret = clientSecret;
        }

        public String getAuthorizeUrl()
        {
            return authorizeUrl;
        }

        public void setAuthorizeUrl(String authorizeUrl)
        {
            this.authorizeUrl = authorizeUrl;
        }

        public String getTokenUrl()
        {
            return tokenUrl;
        }

        public void setTokenUrl(String tokenUrl)
        {
            this.tokenUrl = tokenUrl;
        }

        public String getUserInfoUrl()
        {
            return userInfoUrl;
        }

        public void setUserInfoUrl(String userInfoUrl)
        {
            this.userInfoUrl = userInfoUrl;
        }

        public String getRedirectUri()
        {
            return redirectUri;
        }

        public void setRedirectUri(String redirectUri)
        {
            this.redirectUri = redirectUri;
        }

        public String getScope()
        {
            return scope;
        }

        public void setScope(String scope)
        {
            this.scope = scope;
        }
    }
}

