## 姿态匹配真实功能：模板数据准备说明

本说明用于配合已实现的真实链路（Python `/pose/extract-features`、`/pose/embedding`、`/pose/match` + MySQL `bball_nba_star.pose_templates`）。

---

### 推荐方案：SpaceJam 数据集（已带关键点，最快落地）

**SpaceJam Dataset** 是最合适的篮球动作数据集，已包含关键点坐标，可直接用于模板入库：

- **来源**：
  - GitHub: https://github.com/simonefrancia/SpaceJam
  - Kaggle: https://www.kaggle.com/datasets/antocommii/spacejam-action-recognition
- **内容**：
  - 151 位 NBA 球星
  - 10 种动作类别（shoot, pass, dribble, block, dunk, layup 等）
  - 16 帧视频片段 + **已提取的 joint 坐标**（关键点数据）
  - 视频来源：YouTube 赛事实拍

- **为什么最合适**：
  - ✅ 已带关键点数据（`/pose/extract-features` 可直接对比校验）
  - ✅ 动作分类已标注好
  - ✅ 球星覆盖广（151 人）

- **落地步骤**：
  1. 下载 SpaceJam 数据集
  2. 过滤出与你 `bball_nba_star` 表匹配的球星
  3. 选取关键帧 → 提取/校验关键点 → 写入 `pose_templates`

---

### 一、核心 `star_id` 的获取方式

- **球星**：对应 `bball_nba_star.star_id`（建议先从已有球星表里挑 10~30 个）
- **动作类型**：`shoot | dribble | pass | defend | layup | dunk`
- **模板图片**（建议每个球星每个动作 3~10 张）：
  - 正面/侧面/斜侧各 1 张更稳
  - 人体尽量完整入镜，避免遮挡
  - 尽量包含关键发力姿态（例如扣篮：起跳腾空/扣篮下压）
- **模板图片 URL**（如果你已上传到对象存储/静态资源服务器）或本地文件路径（用于后端批处理）

### 2) 关键接口（Python）

在 `ballshow-reid-service` 已提供：

- `POST /pose/extract-features`：图片 -> 17 点关键点（入库用）
- `POST /pose/embedding`：图片 -> embedding 向量（入库/算法迭代用）
- `POST /pose/match`：图片 -> 动作类型 + top3 球星匹配（线上匹配用）

> 注意：MediaPipe 未安装时 `/pose/*` 会 503；需要在 Python 环境安装 `mediapipe` 并确保服务启动成功。

### 3) 入库方式 A（推荐）：写入 `bball_nba_star.pose_templates`

`StarLibrary` 支持从 `bball_nba_star.pose_templates` 加载模板，期望 JSON 结构（示例）：

```json
{
  "dunk": {
    "template_img": "https://cdn.xxx/lebron_dunk_01.jpg",
    "keypoints": [
      { "name": "nose", "x": 0.52, "y": 0.18, "confidence": 0.98 }
    ],
    "embedding": [0.123, -0.045],
    "version": "v1"
  },
  "shoot": {
    "template_img": "https://cdn.xxx/lebron_shoot_03.jpg",
    "keypoints": [],
    "embedding": [],
    "version": "v1"
  }
}
```

其中：
- **必须**：`keypoints`（`/pose/extract-features` 的 `keypoints` 原样写入即可）
- **可选**：`template_img`
- **可选**：`embedding`（当前匹配算法用 OKS，不依赖 embedding，但建议存，便于后续切换余弦相似度等）
- **可选**：`version`（特征/算法版本）

更新 SQL 示例：

```sql
UPDATE bball_nba_star
SET pose_templates = JSON_SET(
  COALESCE(pose_templates, JSON_OBJECT()),
  '$.dunk',
  JSON_OBJECT(
    'template_img', 'https://cdn.xxx/lebron_dunk_01.jpg',
    'keypoints', CAST(:keypoints_json AS JSON),
    'embedding', CAST(:embedding_json AS JSON),
    'version', 'v1'
  )
)
WHERE star_id = :star_id;
```

### 4) 入库方式 B（可选）：写入 `pose_template_images`

适用于“多模板图片/多版本/后期做模板管理后台”的场景。字段：
- `star_id`、`action_type`、`image_url`
- `keypoints_json`：`/pose/extract-features` 的 `keypoints` JSON 字符串
- `embedding_vector`：`/pose/embedding` 的 `embedding` JSON 字符串

> 当前 Python 的 `StarLibrary` 默认从 `bball_nba_star.pose_templates` 读取；如果要改为从 `pose_template_images` 读取，需要再扩展 `StarLibrary` 的 MySQL 查询逻辑（后续迭代）。

### 5) 让真实匹配生效（运行开关）

Python 服务：
- 设置 `POSE_TEMPLATE_SOURCE=mysql`
- 配置：
  - `POSE_DB_HOST`
  - `POSE_DB_PORT`
  - `POSE_DB_USER`
  - `POSE_DB_PASSWORD`
  - `POSE_DB_NAME`（默认 `ballshow`）

Java 服务：
- 将 `pose.api.mock` 设为 `false`
- `pose.api.url` 指向 Python 服务的 `.../pose`

