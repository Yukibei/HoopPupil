# 智瞳篮途 · Hoop Pupil

从一段篮球训练录像开始，查看动作分析、检索同一球员的画面，再把训练记录和球员报告放在一起回顾。项目包含管理 Web、移动端 H5，以及处理篮球业务、视频和助手任务的三个服务。

![Java](https://img.shields.io/badge/Java-8-92512a) ![Spring Boot](https://img.shields.io/badge/Spring%20Boot-2.5.15-46782d) ![Vue](https://img.shields.io/badge/Vue-3-26785d) ![FastAPI](https://img.shields.io/badge/API-FastAPI-00796b) [![MIT](https://img.shields.io/badge/License-MIT-405774)](LICENSE)

[产品预览](#产品预览) · [核心功能](#核心功能) · [技术架构](#技术架构) · [快速开始](#快速开始) · [参与贡献](CONTRIBUTING.md)

## 产品预览

[![智瞳篮途首页，点击打开演示视频](assets/screenshots/index.png)](assets/videos/home.mp4)

[打开首页演示](assets/videos/home.mp4) · [下载 MP4（约 23.7 MB）](https://raw.githubusercontent.com/Yukibei/HoopPupil/main/assets/videos/home.mp4)

| 动作拆解 | 互动训练 |
| :---: | :---: |
| ![动作视频与评分](assets/screenshots/analyze.png) | ![训练模式选择](assets/screenshots/training.png) |
| **高光剪辑** | **篮球助手** |
| ![导入比赛视频](assets/screenshots/highlight.png) | ![助手会话入口](assets/screenshots/assistant.png) |

截图中的数字来自演示界面，不能用于评估模型精度或服务性能。

## 核心功能

| 使用场景 | 可以做什么 |
| --- | --- |
| 复盘投篮动作 | 导入录像，对照视频查看动作评分和分析结果 |
| 安排训练 | 选择互动训练模式，按日期回看训练记录与投篮明细 |
| 查找球员 | 以人物图片发起检索，浏览候选画面。真实检索依赖模型和图库 |
| 整理比赛片段 | 导入比赛录像，通过剪辑任务处理高光片段 |
| 阅读球员报告 | 按球员和赛季生成报告，回看已保存的分析 |
| 交流球场见闻 | 在移动端首页浏览社区动态 |

## 技术架构

页面交互和后台任务分别管理状态。浏览器负责定位当前页面可执行的动作，Java 后端校验业务结果，Agent 服务记录工作流进度。视频分析走独立的视觉接口。

~~~mermaid
flowchart TD
    Registry[页面能力注册表] --> Adapter[通用动作适配器] --> Web
    Web["管理 Web · Vue 3 + Element Plus"] --> Java["Spring Boot · 业务 API"]
    Mobile["H5 · uni-app + TypeScript"] --> Java
    Java --> DB[(MySQL)]
    Java --> Cache[(Redis)]
    Java --> Vision["FastAPI · 姿态分析 / ReID / 剪辑"]
    Java --> Agent["FastAPI · LangGraph 工作流"]
    Agent --> State[(SQLite 检查点)]
    Vision -.-> Model["按需加载模型与图库"]
    Java -.-> Cloud["可选 · 外部 AI 服务"]
~~~

- **页面调度**　[注册表](ballshow-front/BallShow/src/components/ai-agent/manifest/manifestRegistry.js)负责匹配页面能力，[通用适配器](ballshow-front/BallShow/src/components/ai-agent/page-adapters/universalAdapter.js)负责执行动作。可通过独立的 [Manifest Architecture Demo](https://github.com/Yukibei/manifest-architecture-demo) 阅读图片搜索和表单生成两个小例子。
- **报告与确认流程**　[工作流定义](ballshow-agent-service/report_graph.py)把用户确认、取消和过期建模为不同结果。以记忆写入为例，确认通过才进入保存步骤，拒绝则结束。Java 端负责核对业务结果。
- **视频服务**　[路由入口](ballshow-reid-service/app/main.py)分别注册姿态、球场和剪辑接口。服务健康检查通过后，仍需单独检查所选模型的权重和图库。
- **启动与部署**　[本地启动顺序](scripts/stack/start.sh)包含五个进程。全栈启动需要两个 Python 服务，Android 相机插件附带[篮球检测模型](ballshow-mobile/src/uni_modules/ballshow-training-camera/utssdk/app-android/assets/BALL_MODEL_README.md)，服务端 ReID 权重和图库需另行准备。外部 AI 调用可能产生费用。

## 快速开始

> 当前提供结构初始化和启动入口。仓库不含真实账号、角色绑定、菜单数据、ReID 权重或球员图库。空库尚未验证完整登录流程。

使用 Windows、Git Bash、PowerShell、JDK 8、Maven、Node.js 与 npm、uv、Python 3.11、MySQL 8 和 Redis。确保命令行可访问 mysql，数据库和 Redis 已在本机运行。首次安装视觉依赖可能下载数 GB 文件。

~~~bash
git clone https://github.com/Yukibei/HoopPupil.git
cd HoopPupil
cp .env.example .env
cp ballshow-front/BallShow/.env.example ballshow-front/BallShow/.env.development
cp ballshow-mobile/.env.example ballshow-mobile/.env.development
~~~

在本机 MySQL 中为独立开发库 ballshow 准备有建表和修改表权限的用户。在 .env 中填写该用户、密码、独立的 JWT_SECRET 和 DRUID_PASSWORD。使用 Bash 引号保护特殊字符，仅加载自己编辑的配置。

~~~bash
set -a
source .env
set +a
mysql -h 127.0.0.1 -u "$BALLSHOW_DB_USER" -p -e "CREATE DATABASE ballshow CHARACTER SET utf8mb4" &&
mysql -h 127.0.0.1 -u "$BALLSHOW_DB_USER" -p ballshow < sql/schema.sql
~~~

**仅对新建空库执行。** 如果建库失败或已有同名库，请停止。后端启动会自动执行 [增量迁移](deploy/hooppupil/migrations)，可能改变表结构和数据。请勿连接生产库。

~~~bash
bash scripts/all.sh start
bash scripts/all.sh status
~~~

启动脚本处理依赖安装。日志位于 logs/。检查 [管理 Web](http://localhost/)、[移动 H5](http://localhost:5174/)、[后端验证码](http://localhost:8080/captchaImage)、[视觉服务](http://localhost:18000/health) 和 [工作流服务](http://127.0.0.1:18001/health)。

~~~bash
bash scripts/all.sh stop
~~~

## 源码导航

| 目录 | 职责 |
| --- | --- |
| [ballshow-front/BallShow](ballshow-front/BallShow) | 管理 Web 与训练、视频交互界面 |
| [ballshow-mobile](ballshow-mobile) | uni-app 页面与移动端接口 |
| [ballshow-back/BallShow](ballshow-back/BallShow) | 若依多模块后端、权限与篮球业务 |
| [ballshow-reid-service](ballshow-reid-service) | 视觉接口、模型适配与视频处理 |
| [ballshow-agent-service](ballshow-agent-service) | 助手工作流和状态持久化 |
| [scripts](scripts) | 服务启停与本地迁移 |

## 许可

项目代码采用 [MIT](LICENSE)。保留若依 [后端](ballshow-back/BallShow/LICENSE) 和 [前端](ballshow-front/BallShow/LICENSE) 原始署名。第三方组件、字体及媒体素材依各自许可使用。代码许可不授予人物肖像、赛事影像或模型权重的使用权。
