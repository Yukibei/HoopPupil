package hoop.ballshow.web.controller.system;

import javax.servlet.http.HttpServletResponse;
import hoop.ballshow.common.constant.Constants;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.core.domain.model.SocialCallbackBody;
import hoop.ballshow.common.core.domain.model.SocialLoginBody;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.framework.web.service.ISocialAuthService;
import hoop.ballshow.framework.web.service.SocialAuthorizeInfo;
import hoop.ballshow.framework.web.service.dto.LoginTokenPair;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/social")
public class SocialAuthController
{
    @Autowired
    private ISocialAuthService socialAuthService;

    @GetMapping("/{provider}/authorize")
    public AjaxResult authorize(@PathVariable String provider, @RequestParam(value = "origin", required = false) String origin)
    {
        SocialAuthorizeInfo info = socialAuthService.buildAuthorizeInfo(provider, origin);
        AjaxResult ajax = AjaxResult.success();
        ajax.put("provider", info.getProvider());
        ajax.put("mode", info.getMode());
        ajax.put("state", info.getState());
        ajax.put("authorizeUrl", info.getAuthorizeUrl());
        ajax.put("expiresIn", 300);
        return ajax;
    }

    @PostMapping("/{provider}/callback")
    public AjaxResult callback(@PathVariable String provider, @RequestBody SocialCallbackBody callbackBody)
    {
        if (callbackBody == null)
        {
            throw new ServiceException("回调参数不能为空");
        }
        LoginTokenPair tokenPair = socialAuthService.socialLogin(
            provider,
            callbackBody.getCode(),
            callbackBody.getState(),
            callbackBody.getAuthCodePayload()
        );
        return toTokenResult(tokenPair);
    }

    @GetMapping(value = "/{provider}/callback", produces = MediaType.TEXT_HTML_VALUE)
    public String callbackByGet(@PathVariable String provider,
        @RequestParam("code") String code,
        @RequestParam("state") String state)
    {
        SocialAuthorizeInfo info = socialAuthService.getAuthorizeInfo(provider, state);
        LoginTokenPair tokenPair = socialAuthService.socialLogin(provider, code, state, null);
        String safeOrigin = (info.getOrigin() == null || info.getOrigin().isEmpty()) ? "*" : info.getOrigin();
        String escapedOrigin = safeOrigin.replace("'", "\\'");
        String escapedToken = tokenPair.getToken().replace("'", "\\'");
        String escapedRefreshToken = tokenPair.getRefreshToken().replace("'", "\\'");
        return "<!doctype html>"
            + "<html><head><meta charset='utf-8'><title>Social Callback</title></head>"
            + "<body><script>"
            + "const payload={type:'SOCIAL_LOGIN_SUCCESS',token:'" + escapedToken + "',refreshToken:'" + escapedRefreshToken + "'};"
            + "if(window.opener){window.opener.postMessage(payload,'" + escapedOrigin + "');}"
            + "window.close();"
            + "</script></body></html>";
    }

    @GetMapping("/{provider}/oauth/redirect")
    public void oauthRedirect(@PathVariable String provider, @RequestParam("state") String state, HttpServletResponse response) throws Exception
    {
        String authorizeUrl = socialAuthService.getAuthorizeRedirectUrl(provider, state);
        response.sendRedirect(authorizeUrl);
    }

    @PostMapping("/login")
    public AjaxResult socialLogin(@RequestBody SocialLoginBody loginBody)
    {
        if (loginBody == null)
        {
            throw new ServiceException("请求参数不能为空");
        }
        LoginTokenPair tokenPair = socialAuthService.socialLogin(
            loginBody.getProvider(),
            loginBody.getCode(),
            loginBody.getState(),
            loginBody.getAuthCodePayload()
        );
        return toTokenResult(tokenPair);
    }

    @GetMapping(value = "/{provider}/mock/consent", produces = MediaType.TEXT_HTML_VALUE)
    public String mockConsent(@PathVariable String provider, @RequestParam("state") String state)
    {
        SocialAuthorizeInfo info = socialAuthService.getAuthorizeInfo(provider, state);
        String safeOrigin = (info.getOrigin() == null || info.getOrigin().isEmpty()) ? "*" : info.getOrigin();
        String escapedProvider = info.getProvider().replace("'", "\\'");
        String escapedCode = info.getCode().replace("'", "\\'");
        String escapedState = info.getState().replace("'", "\\'");
        String escapedOrigin = safeOrigin.replace("'", "\\'");
        return "<!doctype html>"
            + "<html><head><meta charset='utf-8'><title>Social Mock Consent</title>"
            + "<style>body{font-family:Arial,sans-serif;background:#0f172a;color:#e2e8f0;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0}"
            + ".card{width:360px;background:#111827;border:1px solid #334155;border-radius:14px;padding:20px;box-shadow:0 12px 24px rgba(0,0,0,.4)}"
            + "h3{margin:0 0 8px 0;font-size:18px}.desc{font-size:13px;opacity:.85;margin-bottom:16px}"
            + "button{width:100%;height:40px;border:none;border-radius:10px;background:#2563eb;color:#fff;font-weight:700;cursor:pointer}"
            + "button:hover{background:#1d4ed8}.cancel{margin-top:8px;background:#334155}</style></head>"
            + "<body><div class='card'><h3>Mock Authorization</h3>"
            + "<div class='desc'>Provider: " + escapedProvider + "</div>"
            + "<button onclick='approve()'>Authorize and Sign In</button>"
            + "<button class='cancel' onclick='window.close()'>Cancel</button></div>"
            + "<script>"
            + "function approve(){"
            + "const payload={type:'SOCIAL_AUTH_SUCCESS',provider:'" + escapedProvider + "',code:'" + escapedCode + "',state:'" + escapedState + "'};"
            + "if(window.opener){window.opener.postMessage(payload,'" + escapedOrigin + "');}"
            + "window.close();"
            + "}"
            + "</script></body></html>";
    }

    @GetMapping("/{provider}/health")
    public AjaxResult health(@PathVariable String provider)
    {
        return AjaxResult.success(socialAuthService.providerHealth(provider));
    }

    private AjaxResult toTokenResult(LoginTokenPair tokenPair)
    {
        AjaxResult ajax = AjaxResult.success();
        ajax.put(Constants.TOKEN, tokenPair.getToken());
        ajax.put("refreshToken", tokenPair.getRefreshToken());
        return ajax;
    }
}
