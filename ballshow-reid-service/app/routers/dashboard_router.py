from fastapi import APIRouter
from pydantic import BaseModel
from typing import List
import sqlite3
import os

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

# 数据库放在项目根目录 data/ 下，方便你直接操作
_APP_DIR = os.path.dirname(os.path.dirname(__file__))
_PROJECT_ROOT = os.path.dirname(_APP_DIR)
DB_PATH = os.path.join(_PROJECT_ROOT, "data", "dashboard.db")

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = get_db()
    cursor = conn.cursor()
    # 用户地域分布表
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS user_location (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            province TEXT NOT NULL,
            search_count INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    # 仅当表为空时写入初始数据，之后由你通过脚本或 SQL 维护，不会覆盖
    cursor.execute("SELECT COUNT(*) FROM user_location")
    if cursor.fetchone()[0] == 0:
        data = [
            ("北京市", 3987), ("天津市", 1584), ("河北省", 2198), ("山西省", 1532), ("内蒙古自治区", 1262),
            ("辽宁省", 2312), ("吉林省", 1188), ("黑龙江省", 876), ("上海市", 4856), ("江苏省", 3621),
            ("浙江省", 3743), ("安徽省", 2221), ("福建省", 2889), ("江西省", 1665), ("山东省", 3423),
            ("河南省", 2356), ("湖北省", 3487), ("湖南省", 2187), ("广东省", 6256), ("广西壮族自治区", 1118),
            ("海南省", 858), ("重庆市", 2176), ("四川省", 3534), ("贵州省", 1105), ("云南省", 1448),
            ("西藏自治区", 428), ("陕西省", 2254), ("甘肃省", 1092), ("青海省", 538), ("宁夏回族自治区", 645),
            ("新疆维吾尔自治区", 868), ("台湾省", 2156), ("香港特别行政区", 1895), ("澳门特别行政区", 622)
        ]
        cursor.executemany("INSERT INTO user_location (province, search_count) VALUES (?, ?)", data)
        conn.commit()
        print(f"Initialized user_location table with {len(data)} records")
    conn.close()

# 启动时初始化数据库
init_db()

class UserLocationItem(BaseModel):
    province: str
    searchCount: int

@router.get("/user-location", response_model=List[UserLocationItem])
async def get_user_location():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT province, search_count FROM user_location ORDER BY search_count DESC")
    rows = cursor.fetchall()
    conn.close()
    return [{"province": row["province"], "searchCount": int(row["search_count"])} for row in rows]
