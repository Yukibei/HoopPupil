package hoop.ballshow.ai.assistant.support;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.util.ReflectionTestUtils;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

class AiAssistantSchemaSupportTest
{
    @Test
    void missingMigrationMustFailWithoutWritingSchema()
    {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        when(jdbc.queryForObject(anyString(), eq(Integer.class))).thenReturn(2);
        AiAssistantSchemaSupport support = new AiAssistantSchemaSupport();
        ReflectionTestUtils.setField(support, "jdbc", jdbc);
        assertThrows(IllegalStateException.class, support::ensureSchemaReady);
        verify(jdbc, never()).execute(anyString());
    }

    @Test
    void migratedSchemaIsCheckedOnce()
    {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        when(jdbc.queryForObject(anyString(), eq(Integer.class))).thenReturn(3);
        AiAssistantSchemaSupport support = new AiAssistantSchemaSupport();
        ReflectionTestUtils.setField(support, "jdbc", jdbc);
        support.ensureSchemaReady();
        support.ensureSchemaReady();
        verify(jdbc, times(1)).queryForObject(anyString(), eq(Integer.class));
    }
}
