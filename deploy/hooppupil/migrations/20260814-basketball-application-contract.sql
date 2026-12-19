-- 补齐篮球应用已使用、生产基线尚未具备的字段与索引。
-- 所有变更均可重入，兼容字段已部分存在的数据库。

DROP PROCEDURE IF EXISTS hooppupil_migrate_basketball_application_contract;

DELIMITER $$
CREATE PROCEDURE hooppupil_migrate_basketball_application_contract()
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'bball_team' AND column_name = 'external_team_id'
  ) THEN
    ALTER TABLE bball_team ADD COLUMN external_team_id BIGINT NULL COMMENT '外部数据源球队ID' AFTER team_id;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'bball_team' AND column_name = 'data_source'
  ) THEN
    ALTER TABLE bball_team ADD COLUMN data_source VARCHAR(32) DEFAULT '' COMMENT '数据来源' AFTER description;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'bball_team' AND column_name = 'last_sync_time'
  ) THEN
    ALTER TABLE bball_team ADD COLUMN last_sync_time DATETIME NULL COMMENT '最近同步时间' AFTER data_source;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'bball_player' AND column_name = 'external_player_id'
  ) THEN
    ALTER TABLE bball_player ADD COLUMN external_player_id BIGINT NULL COMMENT '外部数据源球员ID' AFTER team_id;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'bball_player' AND column_name = 'data_source'
  ) THEN
    ALTER TABLE bball_player ADD COLUMN data_source VARCHAR(32) DEFAULT '' COMMENT '数据来源' AFTER status;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'bball_player' AND column_name = 'last_sync_time'
  ) THEN
    ALTER TABLE bball_player ADD COLUMN last_sync_time DATETIME NULL COMMENT '最近同步时间' AFTER data_source;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'bball_user_profile' AND column_name = 'height'
  ) THEN
    ALTER TABLE bball_user_profile ADD COLUMN height INT NULL COMMENT '身高(cm)' AFTER portrait_url;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'bball_user_profile' AND column_name = 'weight'
  ) THEN
    ALTER TABLE bball_user_profile ADD COLUMN weight INT NULL COMMENT '体重(kg)' AFTER height;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'bball_user_profile' AND column_name = 'years_playing'
  ) THEN
    ALTER TABLE bball_user_profile ADD COLUMN years_playing INT NULL COMMENT '球龄(年)' AFTER weight;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'bball_team' AND index_name = 'idx_bball_team_external_team_id'
  ) THEN
    CREATE INDEX idx_bball_team_external_team_id ON bball_team (external_team_id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'bball_player' AND index_name = 'idx_bball_player_external_player_id'
  ) THEN
    CREATE INDEX idx_bball_player_external_player_id ON bball_player (external_player_id);
  END IF;
END$$
DELIMITER ;

CALL hooppupil_migrate_basketball_application_contract();
DROP PROCEDURE IF EXISTS hooppupil_migrate_basketball_application_contract;
