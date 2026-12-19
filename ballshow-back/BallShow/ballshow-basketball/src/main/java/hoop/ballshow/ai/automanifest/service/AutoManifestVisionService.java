package hoop.ballshow.ai.automanifest.service;

import hoop.ballshow.ai.automanifest.dto.AutoManifestVisionRequest;
import hoop.ballshow.ai.automanifest.dto.AutoManifestVisionResponse;

/**
 * Auto-Manifest W1 多模态视觉感知服务。
 */
public interface AutoManifestVisionService
{
    /**
     * 调用视觉模型识别页面截图和 DOM 摘要。
     *
     * @param request 视觉感知请求
     * @return 结构化视觉识别结果
     */
    AutoManifestVisionResponse perceive(AutoManifestVisionRequest request);
}
