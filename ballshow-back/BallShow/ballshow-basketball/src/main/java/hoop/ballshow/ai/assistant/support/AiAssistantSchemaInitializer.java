package hoop.ballshow.ai.assistant.support;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

@Component
public class AiAssistantSchemaInitializer implements ApplicationRunner
{
    private static final Logger log = LoggerFactory.getLogger(AiAssistantSchemaInitializer.class);

    private final AiAssistantSchemaSupport schemaSupport;

    @Value("${assistant.schema.validate-on-startup:true}")
    private boolean validateOnStartup = true;

    public AiAssistantSchemaInitializer(AiAssistantSchemaSupport schemaSupport)
    {
        this.schemaSupport = schemaSupport;
    }

    @Override
    public void run(ApplicationArguments args)
    {
        if (!validateOnStartup)
        {
            log.info("AI assistant startup schema validation disabled");
            return;
        }
        schemaSupport.ensureSchemaReady();
        log.info("AI assistant schema verified on startup");
    }
}
