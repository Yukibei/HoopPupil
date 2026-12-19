package hoop.ballshow.ai.assistant.runtime;

import hoop.ballshow.common.utils.SecurityUtils;
import java.util.Collections;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.CancellationException;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Consumer;
import java.util.function.Supplier;

public class AssistantRunContext implements AutoCloseable
{
    public final Long userId;
    public final Long sessionId;
    public final Set<String> permissions;
    private final AtomicBoolean cancelled;
    private final Consumer<AssistantToolTrace> listener;
    private final Runnable release;
    private Consumer<AssistantToolTrace> recorder = trace -> { };

    public void recordToolsWith(Consumer<AssistantToolTrace> recorder) { this.recorder = recorder; }
    private final long deadline = System.currentTimeMillis() + 150000;

    public AssistantRunContext(Long userId, Long sessionId, Set<String> permissions,
                               AtomicBoolean cancelled, Consumer<AssistantToolTrace> listener, Runnable release)
    {
        this.userId = userId;
        this.sessionId = sessionId;
        this.permissions = Collections.unmodifiableSet(new HashSet<>(permissions));
        this.cancelled = cancelled;
        this.listener = listener;
        this.release = release;
    }

    public boolean hasPermission(String permission)
    {
        return SecurityUtils.hasPermi(permissions, permission);
    }

    public boolean isCancelled()
    {
        return cancelled.get() || Thread.currentThread().isInterrupted() || System.currentTimeMillis() > deadline;
    }

    public void checkRunning()
    {
        if (isCancelled()) throw new CancellationException("任务已停止或超过执行时限");
    }

    public <T> T runWhileActive(Supplier<T> operation)
    {
        synchronized (cancelled)
        {
            checkRunning();
            return operation.get();
        }
    }

    public void emit(AssistantToolTrace trace)
    {
        recorder.accept(trace);
        try { listener.accept(trace); }
        catch (java.io.UncheckedIOException disconnected)
        {
            synchronized (cancelled) { cancelled.set(true); }
        }
    }

    @Override
    public void close()
    {
        release.run();
    }
}
