-- 球鞋交易支付字段与索引（可重入改造版）
--
-- 为什么必须逐项判断而不是整体跳过：
-- 生产库基线里 7 个列均已存在（线上支付链路在用），但 uk_bball_shoe_trade_order_no
-- 与 idx_bball_shoe_trade_expire 两个索引缺失。若用单一守卫整体跳过，索引将永远补不上；
-- 若维持原裸 ALTER，schema_migrations 首次为空时会重跑并报 1060 Duplicate column，
-- 使 apply_migrations.sh 在 set -euo pipefail 下触发部署回滚。
-- 因此每个列、每个索引各自独立判断，无论服务器处于哪种中间状态都能收敛到同一结果。

DROP PROCEDURE IF EXISTS hooppupil_migrate_20260804_trade_payment;

DELIMITER $$
CREATE PROCEDURE hooppupil_migrate_20260804_trade_payment()
BEGIN
  DECLARE dup_order_no INT DEFAULT 0;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bball_shoe_trade'
      AND COLUMN_NAME = 'order_no'
  ) THEN
    ALTER TABLE bball_shoe_trade
      ADD COLUMN order_no VARCHAR(64) NULL COMMENT '关联订单编号' AFTER remark;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bball_shoe_trade'
      AND COLUMN_NAME = 'pay_channel'
  ) THEN
    ALTER TABLE bball_shoe_trade
      ADD COLUMN pay_channel VARCHAR(16) NULL COMMENT '支付渠道' AFTER order_no;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bball_shoe_trade'
      AND COLUMN_NAME = 'pay_time'
  ) THEN
    ALTER TABLE bball_shoe_trade
      ADD COLUMN pay_time DATETIME NULL COMMENT '支付时间' AFTER pay_channel;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bball_shoe_trade'
      AND COLUMN_NAME = 'expire_time'
  ) THEN
    ALTER TABLE bball_shoe_trade
      ADD COLUMN expire_time DATETIME NULL COMMENT '支付过期时间' AFTER pay_time;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bball_shoe_trade'
      AND COLUMN_NAME = 'ship_no'
  ) THEN
    ALTER TABLE bball_shoe_trade
      ADD COLUMN ship_no VARCHAR(64) NULL COMMENT '物流单号' AFTER expire_time;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bball_shoe_trade'
      AND COLUMN_NAME = 'address'
  ) THEN
    ALTER TABLE bball_shoe_trade
      ADD COLUMN address VARCHAR(500) NULL COMMENT '收货地址' AFTER ship_no;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bball_shoe_trade'
      AND COLUMN_NAME = 'version'
  ) THEN
    ALTER TABLE bball_shoe_trade
      ADD COLUMN version INT NOT NULL DEFAULT 0 COMMENT '乐观锁版本' AFTER address;
  END IF;

  -- 唯一索引：MySQL 允许多个 NULL，历史未成单记录不受影响。
  -- 但若存在重复的非空 order_no，加索引会以 1062 失败；这里先自检并给出可读原因，
  -- 避免部署时只看到裸报错而无法判断是数据问题还是脚本问题。
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bball_shoe_trade'
      AND INDEX_NAME = 'uk_bball_shoe_trade_order_no'
  ) THEN
    SELECT COUNT(*) INTO dup_order_no FROM (
      SELECT order_no FROM bball_shoe_trade
      WHERE order_no IS NOT NULL
      GROUP BY order_no HAVING COUNT(*) > 1
    ) d;

    IF dup_order_no > 0 THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = '存在重复的 bball_shoe_trade.order_no，无法建唯一索引，请先人工清理重复数据';
    END IF;

    ALTER TABLE bball_shoe_trade
      ADD UNIQUE INDEX uk_bball_shoe_trade_order_no (order_no);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bball_shoe_trade'
      AND INDEX_NAME = 'idx_bball_shoe_trade_expire'
  ) THEN
    ALTER TABLE bball_shoe_trade
      ADD INDEX idx_bball_shoe_trade_expire (status, expire_time);
  END IF;
END$$
DELIMITER ;

CALL hooppupil_migrate_20260804_trade_payment();
DROP PROCEDURE IF EXISTS hooppupil_migrate_20260804_trade_payment;
