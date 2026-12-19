package hoop.ballshow.web.controller.community;

import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.community.domain.vo.TrtcTokenRequest;
import hoop.ballshow.community.service.ITrtcTokenService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/community/chat/trtc")
public class TrtcTokenController extends BaseController
{
    @Autowired
    private ITrtcTokenService trtcTokenService;

    @PreAuthorize("isAuthenticated()")
    @PostMapping("/token")
    public AjaxResult token(@RequestBody(required = false) TrtcTokenRequest request)
    {
        return success(trtcTokenService.createToken(SecurityUtils.getUserId(), request));
    }
}
