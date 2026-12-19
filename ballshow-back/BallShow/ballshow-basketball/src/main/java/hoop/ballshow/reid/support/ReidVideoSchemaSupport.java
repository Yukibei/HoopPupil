package hoop.ballshow.reid.support;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ScriptUtils;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;
import java.util.concurrent.atomic.AtomicBoolean;

@Component
public class ReidVideoSchemaSupport
{
    private static final Logger log = LoggerFactory.getLogger(ReidVideoSchemaSupport.class);

    private static final String TABLE_NAME = "bball_reid_video_result";
    private static final String COLUMN_NAME = "person_id";
    private static final String SCHEMA_RESOURCE_PATH = "classpath:schema/reid/reid-video-person-id.sql";
    private static final String COLUMN_EXISTS_SQL =
        "select count(1) from information_schema.columns where table_schema = database() and table_name = ? and column_name = ?";

    private final JdbcTemplate jdbcTemplate;
    private final DataSource dataSource;
    private final ResourceLoader resourceLoader;
    private final AtomicBoolean ready = new AtomicBoolean(false);

    public ReidVideoSchemaSupport(JdbcTemplate jdbcTemplate, DataSource dataSource, ResourceLoader resourceLoader)
    {
        this.jdbcTemplate = jdbcTemplate;
        this.dataSource = dataSource;
        this.resourceLoader = resourceLoader;
    }

    public void ensureSchemaReady()
    {
        if (ready.get())
        {
            return;
        }
        synchronized (this)
        {
            if (ready.get())
            {
                return;
            }
            initializeSchemaIfNeeded();
            ready.set(true);
        }
    }

    void initializeSchemaIfNeeded()
    {
        if (columnExists())
        {
            return;
        }
        Resource resource = resourceLoader.getResource(SCHEMA_RESOURCE_PATH);
        if (!resource.exists())
        {
            throw new IllegalStateException("ReID video schema script not found: " + SCHEMA_RESOURCE_PATH);
        }
        log.warn("ReID video result schema missing person_id, applying: {}", SCHEMA_RESOURCE_PATH);
        executeScript(resource);
        if (!columnExists())
        {
            throw new IllegalStateException("ReID video schema update completed but person_id column is still missing");
        }
        log.info("ReID video result schema is ready");
    }

    boolean columnExists()
    {
        Integer count = jdbcTemplate.queryForObject(COLUMN_EXISTS_SQL, Integer.class, TABLE_NAME, COLUMN_NAME);
        return count != null && count > 0;
    }

    void executeScript(Resource resource)
    {
        try (Connection connection = dataSource.getConnection())
        {
            ScriptUtils.executeSqlScript(connection, resource);
        }
        catch (SQLException e)
        {
            throw new IllegalStateException("Failed to initialize ReID video schema", e);
        }
    }
}
