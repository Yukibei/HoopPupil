package hoop.ballshow.ai.assistant.support;

import hoop.ballshow.ai.assistant.domain.BballAiAssistantMessage;
import hoop.ballshow.ai.assistant.dto.AssistantAgentContext;
import hoop.ballshow.ai.assistant.dto.AssistantAgentContext.AssistantAttachmentIntent;
import hoop.ballshow.ai.assistant.dto.AssistantAgentContext.AssistantCapabilitySummary;
import hoop.ballshow.ai.assistant.dto.AssistantAgentContext.AssistantPageSummary;
import hoop.ballshow.ai.assistant.dto.AssistantAgentContext.AssistantScriptSummary;
import hoop.ballshow.ai.assistant.dto.AssistantAgentContext.AssistantUserAttachment;
import hoop.ballshow.ai.assistant.dto.AssistantChatRequest;
import hoop.ballshow.common.utils.StringUtils;

import java.util.List;

public class AssistantPromptBuilder
{
    public static final String DEFAULT_ASSISTANT_CODE = "lobster-ai";

    public static final String ASSISTANT_SYSTEM_PROMPT =
        BallShowProjectKnowledge.getSystemKnowledge();

    private static final int MAX_HISTORY_MESSAGES = 12;
    private static final int MAX_CAPABILITIES = 6;
    private static final int MAX_PAGES = 36;
    private static final int MAX_SCRIPTS = 6;
    private static final int MAX_ATTACHMENTS = 4;

    private AssistantPromptBuilder()
    {
    }

    public static String buildPrompt(List<BballAiAssistantMessage> history, String userPrompt)
    {
        return buildPrompt(history, userPrompt, null);
    }

    public static String buildPrompt(List<BballAiAssistantMessage> history, AssistantChatRequest request)
    {
        String userPrompt = request == null ? null : request.getContent();
        AssistantAgentContext agentContext = request == null ? null : request.getAgentContext();
        return buildPrompt(history, userPrompt, agentContext);
    }

    private static String buildPrompt(List<BballAiAssistantMessage> history, String userPrompt,
                                      AssistantAgentContext agentContext)
    {
        StringBuilder builder = new StringBuilder(512);
        builder.append("以下是最近会话上下文，请基于上下文继续回答。\n");
        appendHistory(builder, history);
        appendAgentContext(builder, agentContext);
        builder.append("用户: ").append(userPrompt == null ? "" : userPrompt.trim()).append('\n');
        builder.append("助手: ");
        return builder.toString();
    }

    public static String buildSessionTitle(String text)
    {
        String normalized = preview(text, 18);
        return StringUtils.hasText(normalized) ? normalized : "新对话";
    }

    public static String preview(String text, int maxLength)
    {
        if (!StringUtils.hasText(text))
        {
            return "";
        }
        String normalized = text.trim().replaceAll("\\s+", " ");
        if (normalized.length() <= maxLength)
        {
            return normalized;
        }
        return normalized.substring(0, maxLength) + "...";
    }

    private static void appendHistory(StringBuilder builder, List<BballAiAssistantMessage> history)
    {
        if (history == null || history.isEmpty())
        {
            return;
        }
        int start = Math.max(history.size() - MAX_HISTORY_MESSAGES, 0);
        for (int i = start; i < history.size(); i++)
        {
            BballAiAssistantMessage message = history.get(i);
            if (message == null || !StringUtils.hasText(message.getContent()))
            {
                continue;
            }
            builder.append("user".equals(message.getRole()) ? "用户: " : "助手: ")
                .append(message.getContent().trim())
                .append('\n');
        }
    }

    private static void appendAgentContext(StringBuilder builder, AssistantAgentContext agentContext)
    {
        if (agentContext == null || !hasStructuredContext(agentContext))
        {
            return;
        }
        builder.append("以下是当前 Agent上下文，仅在有帮助时参考，不要编造不存在的页面结果。\n");
        appendScalarContext(builder, "当前页面", agentContext.getCurrentPage());
        appendScalarContext(builder, "最近结果", agentContext.getLastResult());
        appendScalarContext(builder, "当前任务目标", agentContext.getTaskTarget());
        appendPages(builder, agentContext.getPages());
        appendMatchedCapabilities(builder, agentContext.getMatchedCapabilities());
        appendAttachmentIntent(builder, agentContext.getAttachmentIntent());
        appendAttachments(builder, agentContext.getUserAttachments());
        appendCapabilities(builder, agentContext.getCapabilities());
        appendScripts(builder, agentContext.getScripts());
    }

    private static boolean hasStructuredContext(AssistantAgentContext agentContext)
    {
        return StringUtils.hasText(agentContext.getCurrentPage())
            || StringUtils.hasText(agentContext.getLastResult())
            || StringUtils.hasText(agentContext.getTaskTarget())
            || (agentContext.getPages() != null && !agentContext.getPages().isEmpty())
            || (agentContext.getMatchedCapabilities() != null && !agentContext.getMatchedCapabilities().isEmpty())
            || (agentContext.getUserAttachments() != null && !agentContext.getUserAttachments().isEmpty())
            || agentContext.getAttachmentIntent() != null
            || (agentContext.getCapabilities() != null && !agentContext.getCapabilities().isEmpty())
            || (agentContext.getScripts() != null && !agentContext.getScripts().isEmpty());
    }

    private static void appendScalarContext(StringBuilder builder, String label, String value)
    {
        if (StringUtils.hasText(value))
        {
            builder.append(label).append(": ").append(value.trim()).append('\n');
        }
    }

    private static void appendMatchedCapabilities(StringBuilder builder, List<String> matchedCapabilities)
    {
        if (matchedCapabilities != null && !matchedCapabilities.isEmpty())
        {
            builder.append("命中能力: ").append(String.join(", ", matchedCapabilities)).append('\n');
        }
    }

    private static void appendPages(StringBuilder builder, List<AssistantPageSummary> pages)
    {
        if (pages == null || pages.isEmpty())
        {
            return;
        }
        builder.append("项目可访问页面（仅按用户请求导航）:\n");
        int count = Math.min(pages.size(), MAX_PAGES);
        for (int i = 0; i < count; i++)
        {
            AssistantPageSummary page = pages.get(i);
            if (page == null || !StringUtils.hasText(page.getRoute()))
            {
                continue;
            }
            builder.append("- ").append(nullToEmpty(page.getTitle()))
                .append(" route=").append(page.getRoute().trim()).append('\n');
        }
    }

    private static void appendAttachmentIntent(StringBuilder builder, AssistantAttachmentIntent attachmentIntent)
    {
        if (attachmentIntent == null)
        {
            return;
        }
        if (StringUtils.hasText(attachmentIntent.getMode()))
        {
            builder.append("附件意图模式: ").append(attachmentIntent.getMode().trim()).append('\n');
        }
        if (StringUtils.hasText(attachmentIntent.getReason()))
        {
            builder.append("附件意图原因: ").append(attachmentIntent.getReason().trim()).append('\n');
        }
        if (StringUtils.hasText(attachmentIntent.getGuidance()))
        {
            builder.append("附件处理建议: ").append(attachmentIntent.getGuidance().trim()).append('\n');
        }
    }

    private static void appendAttachments(StringBuilder builder, List<AssistantUserAttachment> attachments)
    {
        if (attachments == null || attachments.isEmpty())
        {
            return;
        }
        builder.append("用户附件:\n");
        int count = Math.min(attachments.size(), MAX_ATTACHMENTS);
        for (int i = 0; i < count; i++)
        {
            AssistantUserAttachment attachment = attachments.get(i);
            if (attachment == null)
            {
                continue;
            }
            builder.append("- id=").append(nullToEmpty(attachment.getAttachmentId()))
                .append(", name=").append(nullToEmpty(attachment.getName()))
                .append(", kind=").append(nullToEmpty(attachment.getKind()))
                .append(", mime=").append(nullToEmpty(attachment.getMimeType()))
                .append(", size=").append(attachment.getSize() == null ? 0L : attachment.getSize())
                .append('\n');
        }
    }

    private static void appendCapabilities(StringBuilder builder, List<AssistantCapabilitySummary> capabilities)
    {
        if (capabilities == null || capabilities.isEmpty())
        {
            return;
        }
        builder.append("可用能力摘要:\n");
        int count = Math.min(capabilities.size(), MAX_CAPABILITIES);
        for (int i = 0; i < count; i++)
        {
            AssistantCapabilitySummary capability = capabilities.get(i);
            if (capability == null || !StringUtils.hasText(capability.getKey()))
            {
                continue;
            }
            builder.append("- ").append(capability.getKey().trim())
                .append(": ").append(nullToEmpty(capability.getDescription()))
                .append("; route=").append(nullToEmpty(capability.getRoute()))
                .append("; tags=").append(nullToEmpty(capability.getTags()))
                .append("; input=").append(nullToEmpty(capability.getInput()))
                .append("; output=").append(nullToEmpty(capability.getOutput()))
                .append("; requiresConfirm=").append(capability.getRequiresConfirm())
                .append("; safeButtons=").append(capability.getSafeButtons() == null
                    ? "" : String.join(",", capability.getSafeButtons()))
                .append('\n');
        }
    }

    private static void appendScripts(StringBuilder builder, List<AssistantScriptSummary> scripts)
    {
        if (scripts == null || scripts.isEmpty())
        {
            return;
        }
        builder.append("可用剧本摘要:\n");
        int count = Math.min(scripts.size(), MAX_SCRIPTS);
        for (int i = 0; i < count; i++)
        {
            AssistantScriptSummary script = scripts.get(i);
            if (script == null || !StringUtils.hasText(script.getScriptKey()))
            {
                continue;
            }
            builder.append("- ").append(script.getScriptKey().trim())
                .append(": ").append(nullToEmpty(script.getGoal()))
                .append("; triggers=").append(nullToEmpty(script.getTriggers()))
                .append("; stepCount=").append(script.getStepCount() == null ? 0 : script.getStepCount())
                .append('\n');
        }
    }

    private static String nullToEmpty(String value)
    {
        return StringUtils.hasText(value) ? value.trim() : "";
    }
}
