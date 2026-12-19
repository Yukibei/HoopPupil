package hoop.ballshow.ai.client;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.annotation.Resource;

/**
 * LLM客户端工厂
 * 根据配置 llm.provider 返回对应的 LlmClient 实现
 *
 * @author ballshow
 * @date 2026-03-15
 */
@Component
public class LlmClientFactory
{
    private static final Logger log = LoggerFactory.getLogger(LlmClientFactory.class);

    @Resource
    private DashScopeClient dashScopeClient;

    @Resource
    private DeepSeekClient deepSeekClient;

    /** LLM 提供商: dashscope / deepseek */
    @Value("${llm.provider:dashscope}")
    private String provider;

    /**
     * 获取当前配置的 LLM 客户端
     *
     * @return LlmClient 实例
     */
    public LlmClient getClient()
    {
        if ("deepseek".equalsIgnoreCase(provider))
        {
            log.debug("使用 DeepSeek LLM 客户端");
            return deepSeekClient;
        }
        // 默认使用 DashScope
        log.debug("使用 DashScope LLM 客户端");
        return dashScopeClient;
    }

    /**
     * 获取指定提供商的客户端
     *
     * @param providerName 提供商名称
     * @return LlmClient 实例
     */
    public LlmClient getClient(String providerName)
    {
        if ("deepseek".equalsIgnoreCase(providerName))
        {
            return deepSeekClient;
        }
        return dashScopeClient;
    }
}
