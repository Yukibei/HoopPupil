package hoop.ballshow.ai.assistant.support;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.test.util.ReflectionTestUtils;

import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class AiAssistantSchemaInitializerTest
{
    @Mock
    private AiAssistantSchemaSupport schemaSupport;

    @InjectMocks
    private AiAssistantSchemaInitializer initializer;

    @Test
    void run_shouldValidateSchemaWhenStartupValidationEnabled()
    {
        ReflectionTestUtils.setField(initializer, "validateOnStartup", true);

        initializer.run(new DefaultApplicationArguments(new String[0]));

        verify(schemaSupport).ensureSchemaReady();
    }

    @Test
    void run_shouldSkipValidationWhenStartupValidationDisabled()
    {
        ReflectionTestUtils.setField(initializer, "validateOnStartup", false);

        initializer.run(new DefaultApplicationArguments(new String[0]));

        verify(schemaSupport, never()).ensureSchemaReady();
    }
}
