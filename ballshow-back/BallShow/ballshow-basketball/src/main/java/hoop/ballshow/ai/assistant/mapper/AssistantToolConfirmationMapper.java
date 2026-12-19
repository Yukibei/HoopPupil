package hoop.ballshow.ai.assistant.mapper;

import hoop.ballshow.ai.assistant.domain.AssistantToolConfirmation;
import org.apache.ibatis.annotations.Param;

import java.util.List;

public interface AssistantToolConfirmationMapper
{
    int insert(AssistantToolConfirmation confirmation);

    AssistantToolConfirmation selectByIdAndOwner(@Param("confirmationId") String confirmationId,
        @Param("userId") Long userId, @Param("sessionId") Long sessionId);

    AssistantToolConfirmation selectByIdAndUser(@Param("confirmationId") String confirmationId,
        @Param("userId") Long userId);

    int transitionPending(@Param("confirmationId") String confirmationId, @Param("userId") Long userId,
        @Param("sessionId") Long sessionId, @Param("status") String status, @Param("resolvedAt") java.util.Date resolvedAt);

    int expirePending(@Param("confirmationId") String confirmationId, @Param("userId") Long userId,
        @Param("sessionId") Long sessionId, @Param("now") java.util.Date now);

    int cancelPendingForSession(@Param("userId") Long userId, @Param("sessionId") Long sessionId,
        @Param("resolvedAt") java.util.Date resolvedAt);

    int cancelPending(@Param("confirmationId") String confirmationId, @Param("userId") Long userId,
        @Param("sessionId") Long sessionId, @Param("resolvedAt") java.util.Date resolvedAt);

    int markFailed(@Param("confirmationId") String confirmationId, @Param("userId") Long userId,
        @Param("sessionId") Long sessionId, @Param("resolvedAt") java.util.Date resolvedAt);

    int markCancelled(@Param("confirmationId") String confirmationId, @Param("userId") Long userId,
        @Param("sessionId") Long sessionId, @Param("resolvedAt") java.util.Date resolvedAt);

    int markExecuted(@Param("confirmationId") String confirmationId, @Param("userId") Long userId,
        @Param("sessionId") Long sessionId, @Param("resolvedAt") java.util.Date resolvedAt);

    int markInterrupted(@Param("confirmationId") String confirmationId, @Param("userId") Long userId,
        @Param("sessionId") Long sessionId, @Param("resolvedAt") java.util.Date resolvedAt);
}
