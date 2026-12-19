package hoop.ballshow.ai.assistant.runtime;

import hoop.ballshow.ai.assistant.domain.AssistantToolConfirmation;
import hoop.ballshow.ai.assistant.mapper.AssistantToolConfirmationMapper;
import hoop.ballshow.common.exception.ServiceException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Date;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AssistantToolConfirmationServiceTest
{
    @Mock
    private AssistantToolConfirmationMapper mapper;

    @InjectMocks
    private AssistantToolConfirmationService service;

    @Test
    void create_shouldPersistNormalizedArgumentsWithExpiry()
    {
        AssistantToolConfirmation created = service.create(7L, 11L, 19L, "generate_report",
            "{ \"playerId\" : 4 }", "为球员生成解读");

        assertEquals(36, created.getConfirmationId().length());
        assertEquals("{\"playerId\":4}", created.getArgumentsJson());
        assertEquals(AssistantToolConfirmation.PENDING, created.getStatus());
        assertEquals(600000L, created.getExpiresAt().getTime() - created.getCreateTime().getTime());
        verify(mapper).insert(created);
    }

    @Test
    void decide_shouldRejectForeignOwnerWithoutChangingState()
    {
        when(mapper.selectByIdAndOwner("id", 7L, 11L)).thenReturn(null);

        assertThrows(ServiceException.class, () -> service.decide("id", 7L, 11L, true));

        verify(mapper, never()).transitionPending(anyString(), anyLong(), anyLong(), anyString(), any(Date.class));
    }

    @Test
    void decide_shouldExpireBeforeAnyConfirmation()
    {
        AssistantToolConfirmation expired = confirmation(AssistantToolConfirmation.PENDING,
            new Date(System.currentTimeMillis() - 1));
        when(mapper.selectByIdAndOwner("id", 7L, 11L)).thenReturn(expired);

        assertThrows(ServiceException.class, () -> service.decide("id", 7L, 11L, true));

        verify(mapper).expirePending(eq("id"), eq(7L), eq(11L), any(Date.class));
        verify(mapper, never()).transitionPending(anyString(), anyLong(), anyLong(), anyString(), any(Date.class));
    }

    @Test
    void decide_shouldRejectRepeatedDecision()
    {
        when(mapper.selectByIdAndOwner("id", 7L, 11L)).thenReturn(confirmation("CONFIRMED", futureDate()));

        assertThrows(ServiceException.class, () -> service.decide("id", 7L, 11L, true));

        verify(mapper, never()).transitionPending(anyString(), anyLong(), anyLong(), anyString(), any(Date.class));
    }

    @Test
    void decide_shouldAllowOnlyOneConcurrentTransition()
    {
        when(mapper.selectByIdAndOwner("id", 7L, 11L)).thenReturn(confirmation("PENDING", futureDate()));
        when(mapper.transitionPending(eq("id"), eq(7L), eq(11L), eq("CONFIRMED"), any(Date.class))).thenReturn(0);

        assertThrows(ServiceException.class, () -> service.decide("id", 7L, 11L, true));

        verify(mapper).transitionPending(eq("id"), eq(7L), eq(11L), eq("CONFIRMED"), any(Date.class));
    }

    @Test
    void create_shouldRejectCredentialFields()
    {
        assertThrows(ServiceException.class, () -> service.create(7L, 11L, 19L, "save_memory",
            "{\"apiKey\":\"secret\"}", "保存偏好"));

        verifyNoInteractions(mapper);
    }

    @Test
    void cancelPending_shouldUseOwnerScopedConditionalTransition()
    {
        when(mapper.cancelPending(eq("id"), eq(7L), eq(11L), any(Date.class))).thenReturn(1);

        assertEquals(1, service.cancelPending("id", 7L, 11L));

        verify(mapper).cancelPending(eq("id"), eq(7L), eq(11L), any(Date.class));
    }

    @Test
    void markExecuted_shouldRequireConfirmedStateTransition()
    {
        when(mapper.markExecuted(eq("id"), eq(7L), eq(11L), any(Date.class))).thenReturn(1);

        service.markExecuted("id", 7L, 11L);

        verify(mapper).markExecuted(eq("id"), eq(7L), eq(11L), any(Date.class));
    }

    @Test
    void markExecuted_shouldRejectLostStateTransition()
    {
        when(mapper.markExecuted(eq("id"), eq(7L), eq(11L), any(Date.class))).thenReturn(0);

        assertThrows(ServiceException.class, () -> service.markExecuted("id", 7L, 11L));
    }

    @Test
    void markInterrupted_shouldUseOwnerScopedConditionalTransition()
    {
        when(mapper.markInterrupted(eq("id"), eq(7L), eq(11L), any(Date.class))).thenReturn(1);

        assertEquals(1, service.markInterrupted("id", 7L, 11L));

        verify(mapper).markInterrupted(eq("id"), eq(7L), eq(11L), any(Date.class));
    }

    @Test
    void markInterrupted_shouldReportWhenAnotherRequestAlreadyResolvedIt()
    {
        when(mapper.markInterrupted(eq("id"), eq(7L), eq(11L), any(Date.class))).thenReturn(0);

        assertEquals(0, service.markInterrupted("id", 7L, 11L));

        verify(mapper).markInterrupted(eq("id"), eq(7L), eq(11L), any(Date.class));
    }

    private AssistantToolConfirmation confirmation(String status, Date expiresAt)
    {
        AssistantToolConfirmation confirmation = new AssistantToolConfirmation();
        confirmation.setConfirmationId("id");
        confirmation.setUserId(7L);
        confirmation.setSessionId(11L);
        confirmation.setStatus(status);
        confirmation.setExpiresAt(expiresAt);
        return confirmation;
    }

    private Date futureDate()
    {
        return new Date(System.currentTimeMillis() + 60000);
    }
}
