# 传统非遗文化

- 学号：24001010930
- 姓名：吕淼
- 项目类别：自选

一个介绍中国非物质文化遗产的网页项目，前端使用原生 HTML / CSS / JavaScript，
后端使用 Node.js + Express，数据库使用 MySQL，所有第三方资源均下载到本地使用。

## 目录结构

```
├── frontend/                 # 前端
│   ├── index.html            # 首页（项目信息 + 页面导航）
│   ├── database.html         # 数据库连接测试页
│   ├── css/                  # 样式
│   ├── js/                   # 脚本（含本地化的 supabase-js）
│   ├── fonts/                # iconfont 图标文件
│   └── images/               # 图片资源
├── backend/                  # 后端（Express + MySQL，端口 9930）
│   ├── server.js             # 服务入口（静态托管 frontend + /api 接口）
│   ├── config/               # 数据库连接配置
│   ├── controllers/          # 控制器
│   ├── routes/               # 路由
│   ├── .env                  # 数据库配置（不提交到仓库）
│   └── lv_interface.md       # 接口文档（追加写入）
├── lvmiao_prompt.md          # 提示词记录（追加写入）
├── lv_database.md            # 数据库 SQL 记录（追加写入）
├── lv_start.bat              # 一键启动脚本
├── AGENTS.md                 # 项目开发约定
└── readme.md
```

## 运行方式

1. 首次运行先安装后端依赖：`cd backend` 后执行 `cnpm i`（或 `npm i`）。
2. 双击根目录下的 `lv_start.bat`，会在 9930 端口启动服务并自动打开首页；
   也可在 `backend` 目录执行 `npm start`。
3. 关闭窗口即停止服务。

## 页面

- 首页：`http://localhost:9930/index.html`
- 数据库连接测试：`http://localhost:9930/database.html`

## 说明

- 数据库账号密码配置在 `backend/.env`，不写入代码与仓库。
- 每张数据表包含 20 条有业务意义的模拟数据。
- 新建的 HTML 页面需在 `frontend/index.html` 的导航区追加超链接（文件名含 detail 的页面除外）。
