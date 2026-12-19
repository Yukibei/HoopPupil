package hoop.ballshow.ai.assistant.graph;

import hoop.ballshow.ai.assistant.graph.ReportGraphClient.Snapshot;
import hoop.ballshow.common.exception.ServiceException;
import java.math.BigDecimal;
import java.util.Arrays;
import java.util.Collections;
import java.util.concurrent.TimeUnit;
import java.util.function.Supplier;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class VideoHighlightTest
{
    @Mock private ReportCoordinator coordinator;
    @InjectMocks private VideoHighlight video;

    @Test
    void selectedSegmentsAreShownBeforeTheUserConfirms()
    {
        Snapshot current = snapshot("pick_segment");
        Snapshot next = snapshot("confirm_clip");
        ReportTask task = task();
        when(coordinator.execute(any(), eq(current), eq(task), eq(false), any())).thenAnswer(call -> {
            Supplier<String> action = call.getArgument(4);
            assertEquals("selected", action.get());
            return next;
        });

        ReportView view = video.respond(null, current, task, "0,1");

        assertEquals(Arrays.asList(0, 1), task.selectedSegments);
        assertEquals(2, view.options.size());
        org.junit.jupiter.api.Assertions.assertTrue(view.prompt.contains("10 至 12 秒"));
        org.junit.jupiter.api.Assertions.assertTrue(view.prompt.contains("20 至 22 秒"));
    }

    @Test
    void duplicateSelectionIsRejectedBeforeTheGraphAdvances()
    {
        Snapshot current = snapshot("pick_segment");

        assertThrows(ServiceException.class, () -> video.respond(null, current, task(), "1,1"));
        verify(coordinator, org.mockito.Mockito.never()).execute(any(), any(), any(), eq(false), any());
    }

    private ReportTask task()
    {
        ReportTask task = new ReportTask();
        task.videoId = 42L;
        task.deadline = System.currentTimeMillis() + TimeUnit.MINUTES.toMillis(5);
        VideoHighlight.Segment first = new VideoHighlight.Segment();
        first.startSec = new BigDecimal("10");
        first.endSec = new BigDecimal("12");
        VideoHighlight.Segment second = new VideoHighlight.Segment();
        second.startSec = new BigDecimal("20");
        second.endSec = new BigDecimal("22");
        task.segments = Arrays.asList(first, second);
        return task;
    }

    private Snapshot snapshot(String step)
    {
        Snapshot snapshot = new Snapshot();
        snapshot.runId = "run";
        snapshot.revision = 1;
        snapshot.step = step;
        snapshot.interruptId = "interrupt";
        snapshot.outcome = "selected";
        return snapshot;
    }
}
