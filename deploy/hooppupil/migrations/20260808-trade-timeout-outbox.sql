-- RocketMQ 超时关单链路：Outbox 事件表 + 缓存补偿任务表
-- 可重入：重复执行不报错、不丢数据

CREATE TABLE IF NOT EXISTS bball_trade_timeout_event
(
    event_id        VARCHAR(64)  NOT NULL COMMENT '事件唯一ID（同时作为消息 Key）',
    event_version   INT          NOT NULL DEFAULT 1 COMMENT '事件版本，消费端拒绝不支持的版本',
    trade_id        BIGINT       NOT NULL COMMENT '交易ID',
    order_no        VARCHAR(64)  NULL COMMENT '关联订单编号',
    shoe_id         BIGINT       NULL COMMENT '球鞋ID',
    expire_time     DATETIME     NULL COMMENT '业务到期时间，决定延迟级别',
    send_status     VARCHAR(16)  NOT NULL DEFAULT 'PENDING' COMMENT '发送状态 PENDING/SENT/MANUAL',
    retry_count     INT          NOT NULL DEFAULT 0 COMMENT '发送重试次数',
    next_retry_time DATETIME     NULL COMMENT '下次允许重试时间（指数退避）',
    last_error      VARCHAR(512) NULL COMMENT '最近一次失败摘要',
    sent_time       DATETIME     NULL COMMENT '最近一次成功发送时间',
    create_time     DATETIME     NULL COMMENT '创建时间',
    update_time     DATETIME     NULL COMMENT '更新时间',
    PRIMARY KEY (event_id),
    -- 同一交易同一版本只允许一条事件，创建交易与对账补建共用该约束防重
    UNIQUE KEY uk_trade_timeout_event_trade_version (trade_id, event_version),
    -- Relay 扫描 PENDING 且到期可重试的事件
    KEY idx_trade_timeout_event_pending (send_status, next_retry_time)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci COMMENT = '交易超时事件 Outbox';

CREATE TABLE IF NOT EXISTS bball_trade_compensation
(
    compensation_id   BIGINT       NOT NULL AUTO_INCREMENT COMMENT '补偿任务ID',
    source_event_id   VARCHAR(64)  NOT NULL COMMENT '来源事件ID（MQ 事件ID或手动取消命令ID）',
    trade_id          BIGINT       NOT NULL COMMENT '交易ID',
    shoe_id           BIGINT       NULL COMMENT '球鞋ID',
    compensation_type VARCHAR(32)  NOT NULL COMMENT '补偿类型 EVICT_TRADE_CACHE',
    status            VARCHAR(16)  NOT NULL DEFAULT 'PENDING' COMMENT '状态 PENDING/SUCCESS/MANUAL',
    retry_count       INT          NOT NULL DEFAULT 0 COMMENT '重试次数',
    next_retry_time   DATETIME     NULL COMMENT '下次允许重试时间（指数退避）',
    last_error        VARCHAR(512) NULL COMMENT '最近一次失败摘要',
    create_time       DATETIME     NULL COMMENT '创建时间',
    update_time       DATETIME     NULL COMMENT '更新时间',
    PRIMARY KEY (compensation_id),
    -- 同一来源事件的同类补偿只登记一次，关单事务内重复插入由该约束吸收
    UNIQUE KEY uk_trade_compensation_source_type (source_event_id, compensation_type),
    -- 定时任务扫描 PENDING 且到期可重试的补偿
    KEY idx_trade_compensation_pending (status, next_retry_time)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci COMMENT = '交易关单缓存补偿任务';
