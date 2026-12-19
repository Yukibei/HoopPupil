package hoop.ballshow.ai.assistant.service.impl;

import hoop.ballshow.ai.assistant.domain.BballAiAssistantSession;
import hoop.ballshow.ai.assistant.mapper.BballAiAssistantMessageMapper;
import hoop.ballshow.ai.assistant.mapper.BballAiAssistantSessionMapper;
import hoop.ballshow.ai.assistant.support.AiAssistantSchemaSupport;
import hoop.ballshow.common.exception.ServiceException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BballAiAssistantSessionServiceTest
{
    @Mock
    private BballAiAssistantSessionMapper sessionMapper;

    @Mock
    private BballAiAssistantMessageMapper messageMapper;

    @Mock
    private AiAssistantSchemaSupport schemaSupport;

    @InjectMocks
    private BballAiAssistantServiceImpl service;

    @Test
    void listSessions_shouldReturnMapperHistory()
    {
        BballAiAssistantSession session = buildSession(8L, 10L, "历史会话", "lobster-ai");
        when(sessionMapper.selectSessionHistoryByUserId(10L)).thenReturn(Collections.singletonList(session));

        assertEquals(1, service.listSessions(10L).size());
        verify(sessionMapper).selectSessionHistoryByUserId(10L);
    }

    @Test
    void resolveSession_shouldBackfillAssistantCodeWhenMissing()
    {
        BballAiAssistantSession session = buildSession(8L, 10L, "历史会话", null);
        when(sessionMapper.selectSessionById(8L)).thenReturn(session);

        BballAiAssistantSession resolved = service.resolveSession(10L, 8L, "coach-ai");

        assertEquals("coach-ai", resolved.getAssistantCode());
        verify(sessionMapper).updateSession(session);
    }

    @Test
    void resolveSession_shouldRejectForeignSession()
    {
        when(sessionMapper.selectSessionById(8L)).thenReturn(buildSession(8L, 20L, "其他人会话", "lobster-ai"));

        assertThrows(ServiceException.class, () -> service.resolveSession(10L, 8L, "lobster-ai"));
    }

    private BballAiAssistantSession buildSession(Long sessionId, Long userId, String title, String assistantCode)
    {
        BballAiAssistantSession session = new BballAiAssistantSession();
        session.setSessionId(sessionId);
        session.setUserId(userId);
        session.setTitle(title);
        session.setAssistantCode(assistantCode);
        return session;
    }
}
