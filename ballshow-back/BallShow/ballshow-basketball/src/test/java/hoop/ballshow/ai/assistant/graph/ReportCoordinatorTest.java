package hoop.ballshow.ai.assistant.graph;

import hoop.ballshow.ai.assistant.graph.ReportGraphClient.Snapshot;
import hoop.ballshow.ai.assistant.mapper.AssistantGraphMapper;
import hoop.ballshow.ai.assistant.runtime.AssistantRunContext;
import hoop.ballshow.ai.assistant.runtime.AssistantRunRegistry;
import java.util.Collections;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertSame;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ReportCoordinatorTest
{
    @Test
    void unknownStepResultIsNotReplayed()
    {
        AssistantGraphMapper runs = mock(AssistantGraphMapper.class);
        ReportGraphClient graph = mock(ReportGraphClient.class);
        ReportCoordinator coordinator = new ReportCoordinator(runs, graph);
        Snapshot local = new Snapshot();
        local.runId = "run";
        local.revision = 3;
        local.step = "save_report";
        local.interruptId = "interrupt";
        Snapshot remote = new Snapshot();
        remote.runId = local.runId;
        remote.revision = local.revision;
        remote.step = local.step;
        remote.interruptId = local.interruptId;
        remote.outcome = "saved";
        AssistantRunRegistry registry = new AssistantRunRegistry();
        AssistantRunContext context = registry.open(7L, 11L, Collections.emptySet(), trace -> { });
        when(runs.owned(local.runId, 7L, 11L)).thenReturn(local);
        when(graph.read(local.runId)).thenReturn(remote);
        when(runs.completedOutcome(local)).thenReturn(null);

        try
        {
            assertSame(local, coordinator.synchronize(context, local.runId));
        }
        finally
        {
            context.close();
        }

        verify(graph, never()).advance(local, "saved");
        verify(runs, never()).project(remote, local.revision);
    }
}
