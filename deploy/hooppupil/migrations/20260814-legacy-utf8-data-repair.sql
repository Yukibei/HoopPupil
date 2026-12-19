SET NAMES utf8mb4;

DROP PROCEDURE IF EXISTS repair_legacy_utf8_mojibake;

DELIMITER //

CREATE PROCEDURE repair_legacy_utf8_mojibake()
BEGIN
  DECLARE scan_complete BOOLEAN DEFAULT FALSE;
  DECLARE current_table VARCHAR(64);
  DECLARE current_column VARCHAR(64);
  DECLARE text_columns CURSOR FOR
    SELECT columns_info.TABLE_NAME, columns_info.COLUMN_NAME
    FROM information_schema.COLUMNS AS columns_info
    INNER JOIN information_schema.TABLES AS tables_info
      ON tables_info.TABLE_SCHEMA = columns_info.TABLE_SCHEMA
      AND tables_info.TABLE_NAME = columns_info.TABLE_NAME
      AND tables_info.TABLE_TYPE = 'BASE TABLE'
    WHERE columns_info.TABLE_SCHEMA = DATABASE()
      AND columns_info.DATA_TYPE IN ('char', 'varchar', 'tinytext', 'text', 'mediumtext', 'longtext')
      AND columns_info.CHARACTER_SET_NAME IN ('utf8mb3', 'utf8mb4')
      AND columns_info.EXTRA NOT LIKE '%GENERATED%'
    ORDER BY columns_info.TABLE_NAME, columns_info.ORDINAL_POSITION;
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET scan_complete = TRUE;

  OPEN text_columns;
  repair_columns: LOOP
    FETCH text_columns INTO current_table, current_column;
    IF scan_complete THEN
      LEAVE repair_columns;
    END IF;

    SET @repair_sql = CONCAT(
      'UPDATE `', current_table, '` ',
      'SET `', current_column, '` = ',
      'CONVERT(CAST(CONVERT(`', current_column, '` USING latin1) AS BINARY) USING utf8mb4) ',
      'WHERE `', current_column, '` IS NOT NULL ',
      'AND `', current_column, '` <> '''' ',
      'AND `', current_column, '` NOT REGEXP ''[一-龥]'' ',
      'AND CONVERT(CAST(CONVERT(`', current_column, '` USING latin1) AS BINARY) USING utf8mb4) ',
      'REGEXP ''[一-龥]'''
    );
    PREPARE repair_statement FROM @repair_sql;
    EXECUTE repair_statement;
    DEALLOCATE PREPARE repair_statement;
  END LOOP;
  CLOSE text_columns;
END//

DELIMITER ;

CALL repair_legacy_utf8_mojibake();
DROP PROCEDURE repair_legacy_utf8_mojibake;
