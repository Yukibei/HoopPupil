package hoop.ballshow.ai.assistant.mapper;

import hoop.ballshow.ai.assistant.domain.BballAiAssistantMessage;
import org.apache.ibatis.annotations.Param;

import java.util.List;

public interface BballAiAssistantMessageMapper
{
    List<BballAiAssistantMessage> selectMessagesBySessionId(@Param("sessionId") Long sessionId);

    List<BballAiAssistantMessage> selectRecentCompletedMessages(@Param("sessionId") Long sessionId,
        @Param("userId") Long userId, @Param("currentMessageId") Long currentMessageId);

    int insertMessage(BballAiAssistantMessage message);

    int updateMessage(BballAiAssistantMessage message);

    int stopMessages(@Param("sessionId") Long sessionId, @Param("userId") Long userId);

    int deleteMessagesBySessionId(@Param("sessionId") Long sessionId);
}
