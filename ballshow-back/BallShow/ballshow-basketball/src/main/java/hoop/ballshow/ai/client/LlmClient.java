package hoop.ballshow.ai.client;

/**
 * LLM大语言模型统一抽象接口
 * 所有LLM客户端实现此接口，通过 LlmClientFactory 统一调用
 *
 * @author ballshow
 * @date 2026-03-15
 */
public interface LlmClient
{
    hoop.ballshow.ai.client.tools.LlmChatMessage complete(
        java.util.List<hoop.ballshow.ai.client.tools.LlmChatMessage> messages,
        java.util.List<hoop.ballshow.ai.client.tools.LlmToolSpec> tools);

    /**
     * 发送对话请求
     *
     * @param prompt 拼接好的完整 prompt
     * @return AI 返回的文本内容
     */
    String chat(String prompt);

    /**
     * 使用自定义系统提示词发起对话。
     *
     * @param systemPrompt 自定义系统提示词
     * @param prompt 用户输入
     * @return 模型返回文本
     */
    String chatWithSystemPrompt(String systemPrompt, String prompt);

    /**
     * 获取当前使用的模型名称
     *
     * @return 模型名（如 qwen-plus, deepseek-chat 等）
     */
    String getModelName();
}
