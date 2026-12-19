package hoop.ballshow.ai.assistant.mapper;

import hoop.ballshow.ai.assistant.domain.BballAiAssistantSession;
import org.apache.ibatis.annotations.Param;

import java.util.List;

public interface BballAiAssistantSessionMapper
{
    BballAiAssistantSession selectLatestSessionByUserId(@Param("userId") Long userId);

    BballAiAssistantSession selectSessionById(@Param("sessionId") Long sessionId);

    List<BballAiAssistantSession> selectSessionHistoryByUserId(@Param("userId") Long userId);

    int insertSession(BballAiAssistantSession session);

    int updateSession(BballAiAssistantSession session);

    int deleteSessionByIdAndUserId(@Param("sessionId") Long sessionId, @Param("userId") Long userId);
}
