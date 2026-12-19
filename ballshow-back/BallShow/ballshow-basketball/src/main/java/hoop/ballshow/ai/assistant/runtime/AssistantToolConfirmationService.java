package hoop.ballshow.ai.assistant.runtime;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import hoop.ballshow.ai.assistant.domain.AssistantToolConfirmation;
import hoop.ballshow.ai.assistant.mapper.AssistantToolConfirmationMapper;
import hoop.ballshow.common.exception.ServiceException;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;
import java.io.IOException;
import java.util.Date;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;

@Service
public class AssistantToolConfirmationService
{
    private static final long EXPIRY_MILLIS = TimeUnit.MINUTES.toMillis(10);
    private static final Pattern TOOL_NAME = Pattern.compile("[a-z][a-z0-9_]{1,63}");
    private static final Pattern CREDENTIAL_FIELD = Pattern.compile("(?i).*(password|secret|token|credential|api.?key).*");
    private static final Pattern CREDENTIAL_VALUE = Pattern.compile("(?i)(bearer\\s+[a-z0-9._-]+|(?:api.?key|token|password|secret)\\s*[:=]\\s*\\S+)");
    private final ObjectMapper json = new ObjectMapper();

    @Resource
    private AssistantToolConfirmationMapper mapper;

    public AssistantToolConfirmation create(Long userId, Long sessionId, Long messageId, String toolName,
        String argumentsJson, String summary)
    {
        requireOwner(userId, sessionId);
        if (messageId == null || messageId <= 0 || toolName == null || !TOOL_NAME.matcher(toolName).matches())
        {
            throw new ServiceException("操作确认信息无效");
        }
        AssistantToolConfirmation confirmation = new AssistantToolConfirmation();
        Date now = new Date();
        confirmation.setConfirmationId(UUID.randomUUID().toString());
        confirmation.setUserId(userId);
        confirmation.setSessionId(sessionId);
        confirmation.setMessageId(messageId);
        confirmation.setToolName(toolName);
        confirmation.setArgumentsJson(normalizeArguments(argumentsJson));
        confirmation.setSummary(safeSummary(summary));
        confirmation.setStatus(AssistantToolConfirmation.PENDING);
        confirmation.setCreateTime(now);
        confirmation.setExpiresAt(new Date(now.getTime() + EXPIRY_MILLIS));
        mapper.insert(confirmation);
        return confirmation;
    }

    public AssistantToolConfirmation findOwned(String confirmationId, Long userId, Long sessionId)
    {
        requireOwner(userId, sessionId);
        AssistantToolConfirmation confirmation = mapper.selectByIdAndOwner(confirmationId, userId, sessionId);
        if (confirmation == null) throw new ServiceException("确认记录不存在或无权访问");
        return confirmation;
    }

    public AssistantToolConfirmation findOwnedByUser(String confirmationId, Long userId)
    {
        if (userId == null || userId <= 0) throw new ServiceException("用户无效");
        AssistantToolConfirmation confirmation = mapper.selectByIdAndUser(confirmationId, userId);
        if (confirmation == null) throw new ServiceException("确认记录不存在或无权访问");
        return confirmation;
    }

    public AssistantToolConfirmation decide(String confirmationId, Long userId, Long sessionId, boolean confirm)
    {
        AssistantToolConfirmation current = findOwned(confirmationId, userId, sessionId);
        if (!AssistantToolConfirmation.PENDING.equals(current.getStatus()))
        {
            throw new ServiceException("该操作已处理，不能重复确认");
        }
        Date now = new Date();
        if (!current.getExpiresAt().after(now))
        {
            mapper.expirePending(confirmationId, userId, sessionId, now);
            throw new ServiceException("该操作确认已过期");
        }
        String status = confirm ? AssistantToolConfirmation.CONFIRMED : AssistantToolConfirmation.REJECTED;
        if (mapper.transitionPending(confirmationId, userId, sessionId, status, now) != 1)
        {
            throw new ServiceException("该操作已处理或已过期");
        }
        return findOwned(confirmationId, userId, sessionId);
    }

    public int cancelPendingForSession(Long userId, Long sessionId)
    {
        requireOwner(userId, sessionId);
        return mapper.cancelPendingForSession(userId, sessionId, new Date());
    }

    public int cancelPending(String confirmationId, Long userId, Long sessionId)
    {
        requireOwner(userId, sessionId);
        if (confirmationId == null || confirmationId.trim().isEmpty())
            throw new ServiceException("操作确认信息无效");
        return mapper.cancelPending(confirmationId, userId, sessionId, new Date());
    }

    public void markFailed(String confirmationId, Long userId, Long sessionId)
    {
        mapper.markFailed(confirmationId, userId, sessionId, new Date());
    }

    public void markCancelled(String confirmationId, Long userId, Long sessionId)
    {
        mapper.markCancelled(confirmationId, userId, sessionId, new Date());
    }

    public void markExecuted(String confirmationId, Long userId, Long sessionId)
    {
        if (mapper.markExecuted(confirmationId, userId, sessionId, new Date()) != 1)
            throw new ServiceException("操作已执行，但执行状态未能保存，请核对结果后再继续");
    }

    public int markInterrupted(String confirmationId, Long userId, Long sessionId)
    {
        return mapper.markInterrupted(confirmationId, userId, sessionId, new Date());
    }

    private String normalizeArguments(String argumentsJson)
    {
        if (argumentsJson == null || argumentsJson.length() > 3000)
            throw new ServiceException("操作参数无效或过长");
        try
        {
            JsonNode arguments = json.readTree(argumentsJson);
            if (arguments == null || !arguments.isObject() || containsCredentialField(arguments))
                throw new ServiceException("操作参数包含无效或敏感字段");
            return json.writeValueAsString(arguments);
        }
        catch (IOException error)
        {
            throw new ServiceException("操作参数格式无效");
        }
    }

    private boolean containsCredentialField(JsonNode node)
    {
        if (node.isObject())
        {
            java.util.Iterator<String> names = node.fieldNames();
            while (names.hasNext())
            {
                String name = names.next();
                if (CREDENTIAL_FIELD.matcher(name).matches() || containsCredentialField(node.get(name))) return true;
            }
        }
        else if (node.isArray())
        {
            for (JsonNode value : node) if (containsCredentialField(value)) return true;
        }
        return false;
    }

    private String safeSummary(String summary)
    {
        if (summary == null || summary.trim().isEmpty() || summary.length() > 300
            || CREDENTIAL_VALUE.matcher(summary).find())
        {
            throw new ServiceException("操作摘要无效或包含凭据");
        }
        return summary.trim();
    }

    private void requireOwner(Long userId, Long sessionId)
    {
        if (userId == null || userId <= 0 || sessionId == null || sessionId <= 0)
            throw new ServiceException("用户或会话无效");
    }
}
