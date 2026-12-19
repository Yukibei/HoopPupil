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
import com.alibaba.fastjson2.JSONObject;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.utils.StringUtils;
import hoop.ballshow.framework.config.properties.SocialAuthProperties;
import hoop.ballshow.framework.config.properties.SocialAuthProperties.ProviderConfig;

@Component
public class GoogleSocialProviderAdapter implements SocialProviderAdapter
{
    @Autowired
    private SocialAuthProperties socialAuthProperties;

    @Autowired
    private RestTemplate restTemplate;

    @Override
    public String getProvider()
    {
        return "google";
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
        String scope = StringUtils.isEmpty(cfg.getScope()) ? "openid profile email" : cfg.getScope();
        return cfg.getAuthorizeUrl()
                + "?client_id=" + enc(cfg.getClientId())
                + "&redirect_uri=" + enc(cfg.getRedirectUri())
                + "&response_type=code"
                + "&scope=" + enc(scope)
                + "&state=" + enc(state)
                + "&access_type=offline"
                + "&prompt=consent";
    }

    @Override
    public SocialProviderProfile exchangeProfile(String code)
    {
        ProviderConfig cfg = getConfig();
        String form = "client_id=" + enc(cfg.getClientId())
                + "&client_secret=" + enc(cfg.getClientSecret())
                + "&code=" + enc(code)
                + "&grant_type=authorization_code"
                + "&redirect_uri=" + enc(cfg.getRedirectUri());

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
        headers.setAccept(java.util.Collections.singletonList(MediaType.APPLICATION_JSON));
        ResponseEntity<String> tokenResp = restTemplate.postForEntity(cfg.getTokenUrl(), new HttpEntity<String>(form, headers), String.class);
        JSONObject tokenObj = JSONObject.parseObject(tokenResp.getBody());
        String accessToken = tokenObj == null ? null : tokenObj.getString("access_token");
        if (StringUtils.isEmpty(accessToken))
        {
            throw new ServiceException("Google token 兑换失败");
        }

        ResponseEntity<String> userResp = restTemplate.getForEntity(cfg.getUserInfoUrl() + "?access_token=" + enc(accessToken), String.class);
        JSONObject userObj = JSONObject.parseObject(userResp.getBody());
        if (userObj == null || StringUtils.isEmpty(userObj.getString("sub")))
        {
            throw new ServiceException("Google 用户信息获取失败");
        }
        SocialProviderProfile profile = new SocialProviderProfile();
        profile.setProviderUserId(userObj.getString("sub"));
        profile.setNickName(userObj.getString("name"));
        profile.setEmail(userObj.getString("email"));
        profile.setAvatar(userObj.getString("picture"));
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

