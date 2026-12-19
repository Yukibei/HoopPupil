-- 数据大屏：补齐球队球员分布数据，避免 7 支球队都只有 3~4 人导致图表失真
-- 目标分布：勇士 9、湖人 8、凯尔特人 7、热火 7、快船 6、公牛 6、篮网 5

START TRANSACTION;

INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '米卡尔·布里奇斯', 1, '1', 'SF', 198.00, 95.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '米卡尔·布里奇斯' AND team_id = 1 AND del_flag = '0');
INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '卡梅伦·约翰逊', 1, '2', 'SF', 203.00, 95.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '卡梅伦·约翰逊' AND team_id = 1 AND del_flag = '0');

INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '乔纳森·库明加', 2, '00', 'PF', 201.00, 102.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '乔纳森·库明加' AND team_id = 2 AND del_flag = '0');
INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '布兰丁·波杰姆斯基', 2, '2', 'SG', 193.00, 93.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '布兰丁·波杰姆斯基' AND team_id = 2 AND del_flag = '0');
INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '凯文·鲁尼', 2, '5', 'C', 206.00, 100.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '凯文·鲁尼' AND team_id = 2 AND del_flag = '0');
INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '加里·佩顿二世', 2, '0', 'SG', 188.00, 88.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '加里·佩顿二世' AND team_id = 2 AND del_flag = '0');
INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '克里斯·保罗', 2, '3', 'PG', 183.00, 79.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '克里斯·保罗' AND team_id = 2 AND del_flag = '0');

INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '朱·霍勒迪', 3, '4', 'PG', 193.00, 93.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '朱·霍勒迪' AND team_id = 3 AND del_flag = '0');
INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '德里克·怀特', 3, '9', 'SG', 193.00, 86.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '德里克·怀特' AND team_id = 3 AND del_flag = '0');
INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '艾尔·霍福德', 3, '42', 'C', 206.00, 109.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '艾尔·霍福德' AND team_id = 3 AND del_flag = '0');
INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '萨姆·豪泽', 3, '30', 'SF', 201.00, 98.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '萨姆·豪泽' AND team_id = 3 AND del_flag = '0');

INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '伊维察·祖巴茨', 4, '40', 'C', 213.00, 109.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '伊维察·祖巴茨' AND team_id = 4 AND del_flag = '0');
INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '诺曼·鲍威尔', 4, '24', 'SG', 193.00, 98.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '诺曼·鲍威尔' AND team_id = 4 AND del_flag = '0');
INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '特伦斯·曼恩', 4, '14', 'SG', 196.00, 98.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '特伦斯·曼恩' AND team_id = 4 AND del_flag = '0');

INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '德安吉洛·拉塞尔', 5, '1', 'PG', 191.00, 88.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '德安吉洛·拉塞尔' AND team_id = 5 AND del_flag = '0');
INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '八村垒', 5, '28', 'PF', 203.00, 104.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '八村垒' AND team_id = 5 AND del_flag = '0');
INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '贾里德·范德比尔特', 5, '2', 'PF', 203.00, 97.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '贾里德·范德比尔特' AND team_id = 5 AND del_flag = '0');
INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '盖布·文森特', 5, '7', 'PG', 188.00, 91.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '盖布·文森特' AND team_id = 5 AND del_flag = '0');
INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '陶里恩·普林斯', 5, '12', 'SF', 198.00, 98.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '陶里恩·普林斯' AND team_id = 5 AND del_flag = '0');

INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '邓肯·罗宾逊', 6, '55', 'SG', 201.00, 98.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '邓肯·罗宾逊' AND team_id = 6 AND del_flag = '0');
INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '特里·罗齐尔', 6, '2', 'PG', 185.00, 86.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '特里·罗齐尔' AND team_id = 6 AND del_flag = '0');
INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '凯文·乐福', 6, '42', 'PF', 203.00, 113.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '凯文·乐福' AND team_id = 6 AND del_flag = '0');
INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '海梅·哈克斯', 6, '11', 'SF', 198.00, 102.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '海梅·哈克斯' AND team_id = 6 AND del_flag = '0');

INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '科比·怀特', 7, '0', 'PG', 196.00, 88.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '科比·怀特' AND team_id = 7 AND del_flag = '0');
INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '亚历克斯·卡鲁索', 7, '6', 'SG', 196.00, 84.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '亚历克斯·卡鲁索' AND team_id = 7 AND del_flag = '0');
INSERT INTO bball_player (player_name, team_id, jersey_number, position, height, weight, avatar_url, status, remark, create_by, create_time, del_flag)
SELECT '帕特里克·威廉姆斯', 7, '44', 'PF', 201.00, 97.00, '', '0', 'dashboard-team-dist-seed', 'codex', NOW(), '0' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM bball_player WHERE player_name = '帕特里克·威廉姆斯' AND team_id = 7 AND del_flag = '0');

COMMIT;
