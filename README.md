# 传统非遗文化（PC 端）

- 学号：24001010930
- 姓名：吕淼
- 项目名称：传统非遗文化网页
- 项目类别：自选
- 技术栈：原生 HTML / CSS / JavaScript + Node.js + Express + MySQL 8

一个介绍中国非物质文化遗产的课程项目：前台提供非遗分类、项目库、搜索、详情、收藏、
AI 深度解读与个人中心；后台提供分类、项目、传承人管理与数据统计仪表盘。
所有第三方资源（Swiper、ECharts、animate.css）均已下载到本地使用，页面无任何 CDN 引用。

## 项目地址

- GitHub：<https://github.com/LVMIAO26/gaowang>

## 快速开始

1. 安装后端依赖（首次）：

   ```bash
   cd backend
   cnpm i
   ```

2. 初始化数据库（MySQL 需已启动，账号密码写在 `backend/.env`）：

   ```bash
   node backend/scripts/lv_init_db.js
   ```

   该脚本会读取项目根目录 `lv_database.md` 中的 SQL，按顺序重建 `lv_feiyi` 库、6 张表与全部种子数据。

3. 启动服务（任选其一）：

   - 双击根目录 `lv_start.bat`
   - 或在 `backend` 目录执行 `npm start`
   - 或在项目根目录执行 `node backend/server.js`

4. 浏览器访问：

   - 前台首页：<http://localhost:9930/index.html>
   - 后台登录：<http://localhost:9930/admin-login.html>
   - 后台首页：<http://localhost:9930/admin-index.html>

## 演示账号

| 角色 | 用户名 | 密码 |
| --- | --- | --- |
| 管理员 | admin | admin123 |
| 普通用户 | user01 | 123456 |

密码在数据库中仅保存 MD5，不保存明文。

## 页面清单

### 前台

| 文件 | 页面 | 说明 |
| --- | --- | --- |
| `index.html` | 首页 | 非遗万象式长首页：Hero、数据统计、品牌定位、20 个非遗分类、百科库、传承人、等级体系、地图探索、资讯中心、非遗文创与页脚 |
| `categories.html` | 非遗百科 | 分类卡片与项目数量 |
| `list.html` | 项目库 | 分类筛选、最新/最热排序、分页 |
| `search.html` | 搜索结果 | 关键词搜索、搜索历史、分页 |
| `detail.html` | 项目详情 | `?id=` 取数、工艺步骤、传承人、收藏、AI 解读、相关推荐 |
| `ai.html` | AI 非遗助手 | 对话式问答、项目聚焦、快捷提问、会话记录 |
| `login.html` / `register.html` | 登录 / 注册 | 表单校验、MD5 密码、token 写入 localStorage |
| `profile.html` | 个人中心 | 资料与邮箱修改、完善度、我的收藏、最近浏览、快捷入口、管理端入口 |
| `inheritor.html` | 传承档案 | 传承人列表、搜索、分页 |
| `inheritor_detail.html` | 传承人详情 | `?id=` 取数、代表项目、同分类传承人 |
| `map.html` | 地图探索 | ECharts 中国地图、省份项目分布与筛选 |
| `craft.html` | 非遗文创 | 8 类非遗文创产品、技艺来源与参与方式 |
| `levels.html` | 等级体系 | 四级名录、本站收录统计、认定流程与代表项目 |
| `news.html` | 资讯中心 | 10 条真实非遗资讯、分类筛选、来源链接 |
| `message.html` | 互动留言 | 登录后发布留言、留言列表与分页 |
| `about.html` | 关于我们 | 项目简介、数据来源、技术栈与作者信息 |
| `database.html` | 数据库连接测试 | 调用 `/api/lv_db_test` |

### 后台

| 文件 | 页面 |
| --- | --- |
| `admin-login.html` | 后台登录 |
| `admin-index.html` | 仪表盘（ECharts 分类饼图 + 近 7 天浏览量折线图） |
| `admin-fei.html` | 非遗项目管理（搜索 / 分页 / 增删改） |
| `admin-master.html` | 传承人管理（搜索 / 分页 / 增删改） |
| `admin-category.html` | 分类管理（搜索 / 分页 / 增删改） |

所有前台页面页脚均提供「管理端」入口。

## 目录结构

```text
├── frontend/                     # 前端（原生 HTML/CSS/JS）
│   ├── *.html                    # 前台与后台页面
│   ├── css/                      # 样式与本地化第三方样式
│   ├── js/                       # 公共脚本、页面脚本与本地化第三方脚本
│   ├── fonts/                    # 图标字体目录
│   └── images/                   # 本地图片、SVG 图标与封面
├── backend/                      # 后端（Express + MySQL）
│   ├── server.js                 # 服务入口（端口 9930，静态托管 frontend）
│   ├── config/                   # 数据库连接与连接池
│   ├── controllers/              # 控制器
│   ├── routes/                   # 路由
│   ├── middleware/               # token 鉴权中间件
│   ├── services/                 # 热度排序算法
│   ├── utils/                    # 统一响应工具
│   ├── scripts/lv_init_db.js     # 执行 lv_database.md 的初始化脚本
│   ├── .env                      # 数据库与 AI 密钥（不提交）
│   └── lv_interface.md           # 接口文档（追加写入）
├── lv_database.md                # 全部 SQL（建库、建表、种子数据）
├── lvmiao_prompt.md              # 提示词记录（追加写入）
├── lv_start.bat                  # 一键启动脚本
├── AGENTS.md                     # 项目开发约定
└── readme.md
```

## 核心接口（前缀 `/api`，统一响应 `{code,msg,data}`）

- 分类：`GET /api/lv_category/list`
- 列表：`GET /api/lv_heritage/list?page=&size=&cate_id=&sort=hot|new`
- 详情：`GET /api/lv_heritage/detail?id=`（浏览量 +1，含传承人与相关推荐）
- 搜索：`GET /api/lv_heritage/search?kw=&page=&size=`
- 传承人：`GET /api/lv_master/list`、`GET /api/lv_master/detail?id=`
- 留言：`GET /api/lv_message/list`、`POST /api/lv_message/add`（需登录）
- 注册 / 登录：`POST /api/lv_user/register`、`POST /api/lv_user/login`
- 个人资料：`GET/PUT /api/lv_user/profile`
- 收藏：`POST /api/lv_collect/toggle`、`GET /api/lv_collect/list`
- AI 解读：`POST /api/lv_ai/explain`、`POST /api/lv_ai/explain/stream`（SSE 流式，硅基流动 `deepseek-ai/DeepSeek-V4.1-Flash`）
- AI 助手：`POST /api/lv_ai/chat`、`POST /api/lv_ai/chat/stream`（多轮对话，可传 `heritage_id` 聚焦项目，回答附知识库引用）
- 后台增删改查：`/api/lv_admin/category`、`/api/lv_admin/heritage`、`/api/lv_admin/master`
- 后台统计：`GET /api/lv_admin/stat`

完整参数与响应示例见 [backend/lv_interface.md](backend/lv_interface.md)。

## 算法说明

- **热度排序**：`score = view_count * 0.4 + collect_num * 0.6 + level_weight`，
  国家级 100、省级 60、市级 20。首页「热门非遗」与列表页「最热」共用。
- **AI 解读**：后端读取项目数据组装 Prompt，调用硅基流动大模型，按「历史溯源 / 工艺拆解 / 现代价值」三个维度输出科普文本；密钥仅存于 `backend/.env`。

## 说明

- 数据库账号、AI 密钥配置在 `backend/.env`，不写入代码与仓库。
- `其他信息.txt` 含明文密钥，已加入 `.gitignore`，请勿提交，并建议定期更换密钥。
- 新建 HTML 页面需在 `frontend/index.html` 页脚追加超链接入口（文件名含 detail 的页面除外）。
