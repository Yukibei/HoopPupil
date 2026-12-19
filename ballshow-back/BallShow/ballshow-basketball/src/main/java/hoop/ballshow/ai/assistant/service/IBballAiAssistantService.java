package hoop.ballshow.ai.assistant.service;

import hoop.ballshow.ai.assistant.domain.BballAiAssistantMessage;
import hoop.ballshow.ai.assistant.domain.BballAiAssistantSession;
import hoop.ballshow.ai.assistant.dto.AssistantChatReply;
import hoop.ballshow.ai.assistant.dto.AssistantChatRequest;

import java.util.List;

public interface IBballAiAssistantService
{
    BballAiAssistantSession getLatestSession(Long userId);

    BballAiAssistantSession createSession(Long userId, String assistantCode);

    BballAiAssistantSession resolveSession(Long userId, Long sessionId, String assistantCode);

    List<BballAiAssistantSession> listSessions(Long userId);

    List<BballAiAssistantMessage> listMessages(Long userId, Long sessionId);

    void deleteSession(Long userId, Long sessionId);

    AssistantChatReply chat(Long userId, AssistantChatRequest request);

    AssistantChatReply chat(Long userId, AssistantChatRequest request,
        hoop.ballshow.ai.assistant.runtime.AssistantRunContext context);

    default AssistantChatReply chat(Long userId, Long sessionId, String assistantCode, String content)
    {
        AssistantChatRequest request = new AssistantChatRequest();
        request.setSessionId(sessionId);
        request.setAssistantCode(assistantCode);
        request.setContent(content);
        return chat(userId, request);
    }
}
