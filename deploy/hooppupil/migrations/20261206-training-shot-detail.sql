-- 训练投篮明细表

CREATE TABLE IF NOT EXISTS `bball_training_shot_detail` (
  `id`               BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `record_id`        BIGINT       NOT NULL                COMMENT '关联训练记录ID',
  `seq`              INT          NOT NULL DEFAULT 0      COMMENT '第几球(从1开始)',
  `result`           VARCHAR(10)  NOT NULL DEFAULT 'miss' COMMENT '投篮结果: make/miss',
  `court_x`          DECIMAL(8,3) NULL     DEFAULT NULL   COMMENT '球场坐标X(米)',
  `court_y`          DECIMAL(8,3) NULL     DEFAULT NULL   COMMENT '球场坐标Y(米)',
  `zone`             VARCHAR(20)  NULL     DEFAULT NULL   COMMENT '区域: restricted/paint/mid_range/three_point/corner_three',
  `arc_height`       DECIMAL(6,4) NULL     DEFAULT NULL   COMMENT '弧线高度(归一化)',
  `release_point_x`  DECIMAL(6,4) NULL     DEFAULT NULL   COMMENT '出手点X(归一化0-1)',
  `release_point_y`  DECIMAL(6,4) NULL     DEFAULT NULL   COMMENT '出手点Y(归一化0-1)',
  `shot_timestamp`   BIGINT       NULL     DEFAULT NULL   COMMENT '投篮时间戳(毫秒)',
  `source`           VARCHAR(30)  NULL     DEFAULT NULL   COMMENT '数据来源: court_aware/local_projection',
  `create_time`      DATETIME     NULL     DEFAULT NULL   COMMENT '创建时间',
  PRIMARY KEY (`id`),
  INDEX `idx_record_id` (`record_id`),
  INDEX `idx_record_zone` (`record_id`, `zone`),
  CONSTRAINT `fk_shot_detail_record` FOREIGN KEY (`record_id`)
    REFERENCES `bball_training_record` (`record_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='训练投篮明细';
