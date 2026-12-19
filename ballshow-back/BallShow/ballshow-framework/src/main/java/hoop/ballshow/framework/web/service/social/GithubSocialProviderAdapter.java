package hoop.ballshow.framework.web.service.social;

import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriUtils;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.utils.StringUtils;
import hoop.ballshow.framework.config.properties.SocialAuthProperties;
import hoop.ballshow.framework.config.properties.SocialAuthProperties.ProviderConfig;

@Component
public class GithubSocialProviderAdapter implements SocialProviderAdapter
{
    @Autowired
    private SocialAuthProperties socialAuthProperties;

    @Autowired
    private RestTemplate restTemplate;

    @Override
    public String getProvider()
    {
        return "github";
    }

    @Override
    public boolean isConfigured()
    {
        ProviderConfig cfg = getConfig();
        return cfg != null && cfg.isEnabled()
                && StringUtils.isNotEmpty(cfg.getClientId())
                && StringUtils.isNotEmpty(cfg.getClientSecret())
                && StringUtils.isNotEmpty(cfg.getAuthorizeUrl())
                && StringUtils.isNotEmpty(cfg.getTokenUrl())
                && StringUtils.isNotEmpty(cfg.getUserInfoUrl())
                && StringUtils.isNotEmpty(cfg.getRedirectUri());
    }

    @Override
    public String buildAuthorizeUrl(String state)
    {
        ProviderConfig cfg = getConfig();
        String scope = StringUtils.isEmpty(cfg.getScope()) ? "read:user user:email" : cfg.getScope();
        return cfg.getAuthorizeUrl()
                + "?client_id=" + enc(cfg.getClientId())
                + "&redirect_uri=" + enc(cfg.getRedirectUri())
                + "&scope=" + enc(scope)
                + "&state=" + enc(state);
    }

    @Override
    public SocialProviderProfile exchangeProfile(String code)
    {
        ProviderConfig cfg = getConfig();
        String form = "client_id=" + enc(cfg.getClientId())
                + "&client_secret=" + enc(cfg.getClientSecret())
                + "&code=" + enc(code)
                + "&redirect_uri=" + enc(cfg.getRedirectUri());

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
        headers.set("Accept", "application/json");
        ResponseEntity<String> tokenResp = restTemplate.postForEntity(cfg.getTokenUrl(), new HttpEntity<String>(form, headers), String.class);
        JSONObject tokenObj = JSONObject.parseObject(tokenResp.getBody());
        String accessToken = tokenObj == null ? null : tokenObj.getString("access_token");
        if (StringUtils.isEmpty(accessToken))
        {
            throw new ServiceException("GitHub token 兑换失败");
        }

        HttpHeaders userHeaders = new HttpHeaders();
        userHeaders.setBearerAuth(accessToken);
        userHeaders.set("Accept", "application/vnd.github+json");
        ResponseEntity<String> userResp = restTemplate.exchange(cfg.getUserInfoUrl(), org.springframework.http.HttpMethod.GET, new HttpEntity<String>("", userHeaders), String.class);
        JSONObject userObj = JSONObject.parseObject(userResp.getBody());
        if (userObj == null || userObj.getLong("id") == null)
        {
            throw new ServiceException("GitHub 用户信息获取失败");
        }

        String email = userObj.getString("email");
        if (StringUtils.isEmpty(email))
        {
            try
            {
                ResponseEntity<String> emailResp = restTemplate.exchange("https://api.github.com/user/emails", org.springframework.http.HttpMethod.GET, new HttpEntity<String>("", userHeaders), String.class);
                JSONArray emails = JSONArray.parseArray(emailResp.getBody());
                if (emails != null && !emails.isEmpty())
                {
                    for (int i = 0; i < emails.size(); i++)
                    {
                        JSONObject item = emails.getJSONObject(i);
                        if (item != null && item.getBooleanValue("primary"))
                        {
                            email = item.getString("email");
                            break;
                        }
                    }
                    if (StringUtils.isEmpty(email))
                    {
                        email = emails.getJSONObject(0).getString("email");
                    }
                }
            }
            catch (Exception ignored)
            {
                // GitHub 邮箱权限不足时允许为空
            }
        }

        SocialProviderProfile profile = new SocialProviderProfile();
        profile.setProviderUserId(String.valueOf(userObj.getLong("id")));
        profile.setNickName(StringUtils.nvl(userObj.getString("name"), userObj.getString("login")));
        profile.setEmail(email);
        profile.setAvatar(userObj.getString("avatar_url"));
        return profile;
    }

    @Override
    public Map<String, Object> health()
    {
        Map<String, Object> map = new HashMap<String, Object>();
        ProviderConfig cfg = getConfig();
        map.put("provider", getProvider());
        map.put("enabled", cfg != null && cfg.isEnabled());
        map.put("configured", isConfigured());
        map.put("redirectUri", cfg == null ? "" : cfg.getRedirectUri());
        return map;
    }

    private ProviderConfig getConfig()
    {
        return socialAuthProperties.getProviders().get(getProvider());
    }

    private String enc(String value)
    {
        return UriUtils.encode(StringUtils.nvl(value, ""), StandardCharsets.UTF_8);
    }
}

