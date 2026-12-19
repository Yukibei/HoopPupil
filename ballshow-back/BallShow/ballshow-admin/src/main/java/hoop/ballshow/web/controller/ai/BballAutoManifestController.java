package hoop.ballshow.web.controller.ai;

import hoop.ballshow.ai.automanifest.dto.AutoManifestVisionRequest;
import hoop.ballshow.ai.automanifest.service.AutoManifestVisionService;
import hoop.ballshow.common.annotation.Anonymous;
import hoop.ballshow.common.annotation.RateLimiter;
import hoop.ballshow.common.core.controller.BaseController;
import hoop.ballshow.common.core.domain.AjaxResult;
import hoop.ballshow.common.enums.LimitType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.annotation.Resource;

/**
 * Auto-Manifest 工程工具接口。
 */
@RestController
@RequestMapping("/ai/auto-manifest")
public class BballAutoManifestController extends BaseController
{
    @Resource
    private AutoManifestVisionService visionService;

    @Anonymous
    @RateLimiter(count = 12, time = 60, limitType = LimitType.USER)
    @PostMapping("/vision")
    public AjaxResult vision(@RequestBody AutoManifestVisionRequest request)
    {
        return success(visionService.perceive(request));
    }
}
