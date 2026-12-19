CREATE TABLE bball_ai_assistant_tool_confirmation (
    confirmation_id CHAR(36) NOT NULL,
    user_id BIGINT NOT NULL,
    session_id BIGINT NOT NULL,
    message_id BIGINT NOT NULL,
    tool_name VARCHAR(64) NOT NULL,
    arguments_json JSON NOT NULL,
    summary VARCHAR(300) NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'PENDING',
    expires_at DATETIME NOT NULL,
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_at DATETIME NULL,
    PRIMARY KEY (confirmation_id),
    KEY idx_tool_confirmation_owner_session (user_id, session_id, create_time),
    KEY idx_tool_confirmation_pending_expiry (status, expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='助手业务工具操作确认记录';
