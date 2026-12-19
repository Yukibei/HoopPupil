"""
用户地域分布 - 数据库维护脚本
用法：在项目根目录执行  python scripts/init_dashboard_db.py
或直接改下面 DATA 后运行，用于批量更新/重置数据。
"""
import sqlite3
import os

# 与后端 dashboard_router 使用同一路径：项目根/data/dashboard.db
_SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
_PROJECT_ROOT = os.path.dirname(_SCRIPT_DIR)
DB_PATH = os.path.join(_PROJECT_ROOT, "data", "dashboard.db")
os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)

conn = sqlite3.connect(DB_PATH)
cursor = conn.cursor()

# 创建表
cursor.execute("""
    CREATE TABLE IF NOT EXISTS user_location (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        province TEXT NOT NULL,
        search_count INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
""")

# 写入数据
data = [
    ("北京市", 3987), ("天津市", 1584), ("河北省", 2198), ("山西省", 1532), ("内蒙古自治区", 1262),
    ("辽宁省", 2312), ("吉林省", 1188), ("黑龙江省", 876), ("上海市", 4856), ("江苏省", 3621),
    ("浙江省", 3743), ("安徽省", 2221), ("福建省", 2889), ("江西省", 1665), ("山东省", 3423),
    ("河南省", 2356), ("湖北省", 3487), ("湖南省", 2187), ("广东省", 6256), ("广西壮族自治区", 1118),
    ("海南省", 858), ("重庆市", 2176), ("四川省", 3534), ("贵州省", 1105), ("云南省", 1448),
    ("西藏自治区", 428), ("陕西省", 2254), ("甘肃省", 1092), ("青海省", 538), ("宁夏回族自治区", 645),
    ("新疆维吾尔自治区", 868), ("台湾省", 2156), ("香港特别行政区", 1895), ("澳门特别行政区", 622)
]

cursor.execute("DELETE FROM user_location")
cursor.executemany("INSERT INTO user_location (province, search_count) VALUES (?, ?)", data)
conn.commit()

# 验证
cursor.execute("SELECT province, search_count FROM user_location")
rows = cursor.fetchall()
print(f"Database updated. Total records: {len(rows)}")
for r in rows:
    print(f"  {r[0]}: {r[1]}")

conn.close()
