package hoop.ballshow.ai.assistant.runtime;

import hoop.ballshow.common.exception.ServiceException;
import org.springframework.stereotype.Component;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Consumer;

@Component
public class AssistantRunRegistry
{
    private final ConcurrentHashMap<String, ActiveRun> active = new ConcurrentHashMap<>();

    public AssistantRunContext open(Long userId, Long sessionId, Set<String> permissions,
                                     Consumer<AssistantToolTrace> listener)
    {
        return open(userId, sessionId, null, permissions, listener);
    }

    public AssistantRunContext openConfirmation(Long userId, Long sessionId, String confirmationId,
                                                 Set<String> permissions, Consumer<AssistantToolTrace> listener)
    {
        if (confirmationId == null || confirmationId.trim().isEmpty())
            throw new ServiceException("确认任务无效");
        return open(userId, sessionId, confirmationId, permissions, listener);
    }

    private AssistantRunContext open(Long userId, Long sessionId, String confirmationId,
                                     Set<String> permissions, Consumer<AssistantToolTrace> listener)
    {
        String key = userId + ":" + sessionId;
        ActiveRun run = new ActiveRun(confirmationId);
        if (active.putIfAbsent(key, run) != null)
        {
            throw new ServiceException("当前会话还有任务正在结束，请稍后再发起");
        }
        return new AssistantRunContext(userId, sessionId, permissions, run.cancelled, listener,
            () -> active.remove(key, run));
    }

    public boolean cancel(Long userId, Long sessionId)
    {
        ActiveRun run = active.get(userId + ":" + sessionId);
        if (run == null) return false;
        synchronized (run.cancelled) { run.cancelled.set(true); }
        return true;
    }

    public boolean cancelConfirmation(Long userId, Long sessionId, String confirmationId)
    {
        if (confirmationId == null) return false;
        ActiveRun run = active.get(userId + ":" + sessionId);
        if (run == null || !confirmationId.equals(run.confirmationId)) return false;
        synchronized (run.cancelled) { run.cancelled.set(true); }
        return true;
    }

    public boolean isActiveConfirmation(Long userId, Long sessionId, String confirmationId)
    {
        if (confirmationId == null) return false;
        ActiveRun run = active.get(userId + ":" + sessionId);
        return run != null && confirmationId.equals(run.confirmationId);
    }

    private static final class ActiveRun
    {
        private final String confirmationId;
        private final AtomicBoolean cancelled = new AtomicBoolean(false);

        private ActiveRun(String confirmationId)
        {
            this.confirmationId = confirmationId;
        }
    }
}
