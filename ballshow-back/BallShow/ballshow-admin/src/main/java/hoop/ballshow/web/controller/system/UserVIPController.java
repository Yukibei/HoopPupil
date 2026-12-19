package hoop.ballshow.web.controller.system;

import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.payment.service.IVipMemberService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * 用户VIP状态查询
 *
 * @author ballshow
 */
@RestController
@RequestMapping("/user/vip")
public class UserVIPController extends BaseController
{
    @Autowired
    private IVipMemberService vipMemberService;

    /**
     * 获取当前用户的VIP和资深用户状态
     */
    @GetMapping("/status")
    public AjaxResult getVipStatus()
    {
        AjaxResult result = AjaxResult.success();
        result.putAll(vipMemberService.getVipStatus(getUserId()));
        return result;
    }

    @GetMapping("/plans")
    public AjaxResult listPlans()
    {
        return success(vipMemberService.listPlans());
    }

    @PostMapping("/subscribe")
    public AjaxResult subscribe(@RequestBody Map<String, Object> params)
    {
        String planCode = params.get("planCode") == null ? "" : params.get("planCode").toString();
        String payChannel = params.get("payChannel") == null ? "mock" : params.get("payChannel").toString();
        return success(vipMemberService.subscribe(getUserId(), planCode, payChannel));
    }
}
