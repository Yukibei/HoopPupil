package hoop.ballshow.web.controller.community;

import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.community.domain.vo.RtcTokenRequest;
import hoop.ballshow.community.service.IRtcTokenService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/community/chat/rtc")
public class RtcTokenController extends BaseController
{
    @Autowired
    private IRtcTokenService rtcTokenService;

    @PreAuthorize("isAuthenticated()")
    @PostMapping("/token")
    public AjaxResult token(@RequestBody(required = false) RtcTokenRequest request)
    {
        return success(rtcTokenService.createToken(SecurityUtils.getUserId(), request));
    }
}
