package hoop.ballshow.ai.assistant.runtime;

import hoop.ballshow.common.exception.ServiceException;
import org.junit.jupiter.api.Test;

import java.util.Collections;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AssistantRunRegistryTest
{
    private final AssistantRunRegistry registry = new AssistantRunRegistry();

    @Test
    void cancellationIsScopedToUserAndSession()
    {
        AssistantRunContext first = registry.open(10L, 20L, Collections.emptySet(), trace -> { });
        AssistantRunContext anotherSession = registry.open(10L, 21L, Collections.emptySet(), trace -> { });
        AssistantRunContext anotherUser = registry.open(11L, 20L, Collections.emptySet(), trace -> { });

        registry.cancel(10L, 20L);

        assertTrue(first.isCancelled());
        assertFalse(anotherSession.isCancelled());
        assertFalse(anotherUser.isCancelled());
        first.close();
        anotherSession.close();
        anotherUser.close();
    }

    @Test
    void cancelledRunCannotStartGuardedSideEffect()
    {
        AssistantRunContext context = registry.open(10L, 20L, Collections.emptySet(), trace -> { });
        registry.cancel(10L, 20L);
        java.util.concurrent.atomic.AtomicBoolean invoked = new java.util.concurrent.atomic.AtomicBoolean();

        assertThrows(java.util.concurrent.CancellationException.class,
            () -> context.runWhileActive(() -> invoked.getAndSet(true)));
        assertFalse(invoked.get());
        context.close();
    }

    @Test
    void cancellationWaitsUntilGuardedProposalWriteFinishes() throws Exception
    {
        AssistantRunContext context = registry.open(10L, 20L, Collections.emptySet(), trace -> { });
        java.util.concurrent.CountDownLatch writeStarted = new java.util.concurrent.CountDownLatch(1);
        java.util.concurrent.CountDownLatch finishWrite = new java.util.concurrent.CountDownLatch(1);
        java.util.concurrent.CountDownLatch cancelStarted = new java.util.concurrent.CountDownLatch(1);
        java.util.concurrent.CountDownLatch cancelReturned = new java.util.concurrent.CountDownLatch(1);
        java.util.concurrent.ExecutorService workers = java.util.concurrent.Executors.newFixedThreadPool(2);
        try
        {
            java.util.concurrent.Future<Boolean> write = workers.submit(() -> context.runWhileActive(() -> {
                writeStarted.countDown();
                try { finishWrite.await(); }
                catch (InterruptedException error) { Thread.currentThread().interrupt(); throw new RuntimeException(error); }
                return true;
            }));
            assertTrue(writeStarted.await(1, java.util.concurrent.TimeUnit.SECONDS));
            java.util.concurrent.Future<?> cancel = workers.submit(() -> {
                cancelStarted.countDown();
                registry.cancel(10L, 20L);
                cancelReturned.countDown();
            });
            assertTrue(cancelStarted.await(1, java.util.concurrent.TimeUnit.SECONDS));
            assertFalse(cancelReturned.await(50, java.util.concurrent.TimeUnit.MILLISECONDS));
            finishWrite.countDown();
            assertTrue(write.get(1, java.util.concurrent.TimeUnit.SECONDS));
            cancel.get(1, java.util.concurrent.TimeUnit.SECONDS);
            assertTrue(context.isCancelled());
        }
        finally
        {
            finishWrite.countDown();
            workers.shutdownNow();
            context.close();
        }
    }

    @Test
    void duplicateRunIsRejectedAndClosingReleasesSession()
    {
        AssistantRunContext active = registry.open(10L, 20L, Collections.emptySet(), trace -> { });

        assertThrows(ServiceException.class,
            () -> registry.open(10L, 20L, Collections.emptySet(), trace -> { }));

        active.close();
        AssistantRunContext next = registry.open(10L, 20L, Collections.emptySet(), trace -> { });
        assertFalse(next.isCancelled());
        next.close();
    }

    @Test
    void confirmationCancellationRequiresMatchingActiveConfirmation()
    {
        AssistantRunContext active = registry.openConfirmation(10L, 20L, "confirmation-a",
            Collections.emptySet(), trace -> { });
        AssistantRunContext anotherSession = registry.openConfirmation(10L, 21L, "confirmation-a",
            Collections.emptySet(), trace -> { });
        AssistantRunContext anotherUser = registry.openConfirmation(11L, 20L, "confirmation-a",
            Collections.emptySet(), trace -> { });

        assertFalse(registry.cancelConfirmation(10L, 20L, "confirmation-b"));
        assertFalse(active.isCancelled());
        assertTrue(registry.cancelConfirmation(10L, 20L, "confirmation-a"));
        assertTrue(active.isCancelled());
        assertFalse(anotherSession.isCancelled());
        assertFalse(anotherUser.isCancelled());
        active.close();
        anotherSession.close();
        anotherUser.close();
    }
}
