package hoop.ballshow.ai.automanifest.client;

import hoop.ballshow.ai.automanifest.dto.AutoManifestVisionRequest;

/**
 * 多模态视觉模型统一抽象接口。
 */
public interface VisionModelClient
{
    /**
     * 识别页面截图与 DOM 摘要，返回模型原始 JSON 文本。
     *
     * @param request Auto-Manifest W1 视觉感知请求
     * @return 模型返回的 JSON 文本
     */
    String analyzePage(AutoManifestVisionRequest request);

    /**
     * 当前视觉模型名称。
     *
     * @return 模型名
     */
    String getModelName();
}
