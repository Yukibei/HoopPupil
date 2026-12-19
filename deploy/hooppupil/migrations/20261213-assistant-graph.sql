CREATE TABLE bball_ai_graph_run (
    run_id CHAR(36) PRIMARY KEY,
    user_id BIGINT NOT NULL,
    session_id BIGINT NOT NULL,
    message_id BIGINT NOT NULL UNIQUE,
    task_state JSON NOT NULL,
    workflow VARCHAR(48) NOT NULL DEFAULT 'report-v1',
    revision INT NOT NULL DEFAULT -1,
    step VARCHAR(48) NULL,
    interrupt_id VARCHAR(128) NULL,
    outcome VARCHAR(32) NULL,
    remaining_calls INT NOT NULL DEFAULT 6,
    remaining_ms INT NOT NULL DEFAULT 150000,
    finished_at DATETIME(3) NULL,
    active_session BIGINT GENERATED ALWAYS AS (IF(finished_at IS NULL, session_id, NULL)) STORED,
    UNIQUE KEY uk_graph_session (active_session),
    KEY idx_graph_owner (user_id, session_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE bball_ai_page_run (
    run_id CHAR(36) PRIMARY KEY,
    user_id BIGINT NOT NULL,
    session_id BIGINT NOT NULL,
    step_count INT NOT NULL,
    revision INT NOT NULL DEFAULT 0,
    phase VARCHAR(16) NOT NULL DEFAULT 'ready',
    expires_at DATETIME NOT NULL,
    KEY idx_page_owner (user_id,session_id,expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE bball_ai_graph_step (
    run_id CHAR(36) NOT NULL,
    revision INT NOT NULL,
    step VARCHAR(48) NOT NULL,
    interrupt_id VARCHAR(128) NOT NULL,
    event_id CHAR(36) NOT NULL,
    attempt INT NOT NULL DEFAULT 1,
    confirmation_id CHAR(36) NULL,
    outcome VARCHAR(32) NULL,
    result_ref VARCHAR(128) NULL,
    started_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    completed_at DATETIME(3) NULL,
    PRIMARY KEY (run_id, revision),
    UNIQUE KEY uk_graph_event (run_id, event_id),
    UNIQUE KEY uk_graph_confirmation (confirmation_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
