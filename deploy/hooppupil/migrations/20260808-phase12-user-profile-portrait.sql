-- Phase 12: 用户资料新增个人写真字段（可重入：information_schema 检查后再 ADD COLUMN）
DROP PROCEDURE IF EXISTS hooppupil_migrate_phase12_portrait;

DELIMITER $$
CREATE PROCEDURE hooppupil_migrate_phase12_portrait()
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'bball_user_profile'
      AND COLUMN_NAME = 'portrait_url'
  ) THEN
    ALTER TABLE bball_user_profile
      ADD COLUMN portrait_url VARCHAR(500) DEFAULT '' COMMENT '个人写真URL' AFTER avatar_frame;
  END IF;
END$$
DELIMITER ;

CALL hooppupil_migrate_phase12_portrait();
DROP PROCEDURE IF EXISTS hooppupil_migrate_phase12_portrait;
