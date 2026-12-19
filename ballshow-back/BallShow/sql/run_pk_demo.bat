@echo off
REM 数据 PK 演示数据 - 执行脚本
REM 请根据实际情况修改下面的 密码
set MYSQL_USER=root
set MYSQL_PASS=root
set MYSQL_DB=ballshow
set SQL_FILE=%~dp0pk_demo_data.sql

echo 正在插入数据 PK 演示数据...
mysql -u %MYSQL_USER% -p%MYSQL_PASS% %MYSQL_DB% < "%SQL_FILE%"
if %ERRORLEVEL% EQU 0 (
    echo.
    echo 插入成功！请刷新数据 PK 页面，选择 詹姆斯哈登 vs 斯蒂芬库里 进行对比。
) else (
    echo.
    echo 执行失败。请检查：
    echo 1. MySQL 是否已启动
    echo 2. 用户名密码是否正确（可在本bat中修改 MYSQL_PASS）
    echo 3. 数据库 ballshow 是否存在
    echo 4. 或手动在 Navicat/DBeaver 中打开 pk_demo_data.sql 执行
)
pause
