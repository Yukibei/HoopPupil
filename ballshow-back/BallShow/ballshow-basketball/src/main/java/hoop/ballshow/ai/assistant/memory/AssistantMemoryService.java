package hoop.ballshow.ai.assistant.memory;

import hoop.ballshow.common.exception.ServiceException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;
import javax.annotation.Resource;
import java.util.List;

@Service
public class AssistantMemoryService
{
    private static final RowMapper<AssistantMemory> ROW_MAPPER = (row, index) -> {
        AssistantMemory memory = new AssistantMemory();
        memory.memoryId = row.getLong("memory_id");
        memory.title = row.getString("title");
        memory.content = row.getString("content");
        long source = row.getLong("source_message_id");
        memory.sourceMessageId = row.wasNull() ? null : source;
        memory.updateTime = row.getTimestamp("update_time");
        return memory;
    };

    @Resource
    private JdbcTemplate jdbc;

    public List<AssistantMemory> list(Long userId)
    {
        return jdbc.query("select memory_id,title,content,source_message_id,update_time "
            + "from bball_ai_assistant_memory where user_id=? order by update_time desc,memory_id desc limit 30",
            ROW_MAPPER, userId);
    }

    public AssistantMemory save(Long userId, AssistantMemory memory, Long sourceMessageId)
    {
        if (memory == null || memory.title == null || memory.title.trim().isEmpty()
            || memory.title.length() > 40 || memory.content == null || memory.content.trim().isEmpty()
            || memory.content.length() > 400)
        {
            throw new ServiceException("记忆标题需为 1–40 字，内容需为 1–400 字");
        }
        if (memory.memoryId != null)
        {
            int changed = jdbc.update("update bball_ai_assistant_memory set title=?,content=?,"
                + "source_message_id=?,update_time=now() where memory_id=? and user_id=?",
                memory.title.trim(), memory.content.trim(), sourceMessageId, memory.memoryId, userId);
            if (changed == 0) throw new ServiceException("记忆不存在或无权修改");
        }
        else
        {
            Integer count = jdbc.queryForObject("select count(*) from bball_ai_assistant_memory where user_id=?",
                Integer.class, userId);
            if (count != null && count >= 30) throw new ServiceException("最多保存 30 条记忆，请先整理已有记忆");
            org.springframework.jdbc.support.KeyHolder key = new org.springframework.jdbc.support.GeneratedKeyHolder();
            jdbc.update(connection -> {
                java.sql.PreparedStatement statement = connection.prepareStatement(
                    "insert into bball_ai_assistant_memory(user_id,title,content,source_message_id) values(?,?,?,?)",
                    java.sql.Statement.RETURN_GENERATED_KEYS);
                statement.setLong(1, userId);
                statement.setString(2, memory.title.trim());
                statement.setString(3, memory.content.trim());
                if (sourceMessageId == null) statement.setNull(4, java.sql.Types.BIGINT);
                else statement.setLong(4, sourceMessageId);
                return statement;
            }, key);
            if (key.getKey() == null) throw new ServiceException("记忆保存失败");
            memory.memoryId = key.getKey().longValue();
        }
        return list(userId).stream().filter(item -> item.memoryId.equals(memory.memoryId))
            .findFirst().orElseThrow(() -> new ServiceException("记忆保存失败"));
    }

    public void delete(Long userId, Long memoryId)
    {
        int changed = jdbc.update("delete from bball_ai_assistant_memory where memory_id=? and user_id=?",
            memoryId, userId);
        if (changed == 0) throw new ServiceException("记忆不存在或无权删除");
    }
}
