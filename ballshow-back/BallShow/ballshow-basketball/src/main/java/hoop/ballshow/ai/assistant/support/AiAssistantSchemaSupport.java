package hoop.ballshow.ai.assistant.support;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import javax.annotation.Resource;
import java.util.concurrent.atomic.AtomicBoolean;

@Component
public class AiAssistantSchemaSupport
{
    @Resource
    private JdbcTemplate jdbc;
    private final AtomicBoolean ready = new AtomicBoolean(false);

    public void ensureSchemaReady()
    {
        if (ready.get()) return;
        synchronized (this)
        {
            if (ready.get()) return;
            Integer columns = jdbc.queryForObject("select count(*) from information_schema.columns "
                + "where table_schema=database() and ((table_name='bball_ai_assistant_message' "
                + "and column_name='tool_trace_json') or (table_name='bball_ai_report' "
                + "and column_name='evidence_json') or (table_name='bball_ai_assistant_memory' "
                + "and column_name='memory_id'))", Integer.class);
            if (columns == null || columns != 3)
                throw new IllegalStateException("助手数据库尚未升级，请通过 scripts/backend.sh migrate 应用本地迁移");
            ready.set(true);
        }
    }
}
