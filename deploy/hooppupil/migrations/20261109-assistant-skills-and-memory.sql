CREATE TABLE IF NOT EXISTS bball_ai_assistant_session (
    session_id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    assistant_code VARCHAR(64) NOT NULL DEFAULT 'lobster-ai',
    title VARCHAR(128) NOT NULL DEFAULT '',
    last_message_preview VARCHAR(255) NOT NULL DEFAULT '',
    last_message_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(32) NOT NULL DEFAULT 'active',
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (session_id), KEY idx_ai_assistant_session_user_time(user_id,last_message_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='助手会话';

CREATE TABLE IF NOT EXISTS bball_ai_assistant_message (
    message_id BIGINT NOT NULL AUTO_INCREMENT,
    session_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    role VARCHAR(32) NOT NULL,
    content TEXT,
    model_name VARCHAR(128) DEFAULT '',
    stream_status VARCHAR(32) NOT NULL DEFAULT 'done',
    error_message VARCHAR(500) DEFAULT '',
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (message_id), KEY idx_ai_assistant_message_session(session_id,create_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='助手消息';

ALTER TABLE bball_ai_assistant_message ADD COLUMN tool_trace_json MEDIUMTEXT NULL COMMENT '实际工具调用与结果';
ALTER TABLE bball_ai_report ADD COLUMN evidence_json MEDIUMTEXT NULL COMMENT '生成时的球员赛季数据快照';

CREATE TABLE bball_ai_assistant_memory (
    memory_id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    title VARCHAR(40) NOT NULL,
    content VARCHAR(400) NOT NULL,
    source_message_id BIGINT NULL,
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (memory_id),
    KEY idx_assistant_memory_owner (user_id, update_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户明确保存的助手记忆';

UPDATE sys_menu SET menu_type='F', visible='1', component='', path='', menu_name='球员数据解读权限'
WHERE menu_type='C' AND (component='basketball/ai-report/index'
    OR (path='ai-report' AND component LIKE '%ai-report%'));
