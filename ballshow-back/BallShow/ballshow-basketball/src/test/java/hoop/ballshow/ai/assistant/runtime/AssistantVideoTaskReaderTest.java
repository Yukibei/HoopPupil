package hoop.ballshow.ai.assistant.runtime;

import hoop.ballshow.reid.domain.BballReidVideoTask;
import hoop.ballshow.reid.mapper.BballReidVideoTaskMapper;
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
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AssistantVideoTaskReaderTest
{
    @Mock
    private BballReidVideoTaskMapper taskMapper;

    @InjectMocks
    private AssistantVideoTaskReader reader;

    @Test
    void readRecentUsesCurrentUserAndFixedLimit()
    {
        BballReidVideoTask task = new BballReidVideoTask();
        task.setTaskId(17L);
        task.setUserId(88L);
        task.setStatus("2");
        when(taskMapper.selectRecentTasksByUserId(88L, 10)).thenReturn(Collections.singletonList(task));

        AssistantToolRegistry.VideoTaskStatus result = reader.readRecent(88L).get(0);

        verify(taskMapper).selectRecentTasksByUserId(88L, 10);
        assertEquals(17L, result.taskId);
        assertEquals(100, result.progress);
    }

    @Test
    void readRecentRejectsMissingUser()
    {
        assertThrows(ServiceException.class, () -> reader.readRecent(null));
        verifyNoInteractions(taskMapper);
    }
}
