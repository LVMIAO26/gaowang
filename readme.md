# 传统非遗文化

- 学号：24001010930
- 姓名：吕淼
- 项目类别：自选

一个介绍中国非物质文化遗产的网页项目，前端使用原生 HTML / CSS / JavaScript，
数据存储使用 Supabase，所有第三方资源均下载到本地使用。

## 目录结构

```
├── frontend/            # 前端根目录（唯一修改的代码目录）
│   ├── index.html       # 首页（项目信息 + 页面导航）
│   ├── css/             # 样式
│   ├── js/              # 脚本（含本地化的 supabase-js）
│   ├── fonts/           # iconfont 图标文件
│   └── images/          # 图片资源
├── lvmiao_prompt.md     # 提示词记录（追加写入）
├── lv_database.md       # 数据库 SQL 记录（追加写入）
├── AGENTS.md            # 项目开发约定
└── readme.md
```

## 运行方式

双击根目录下的 `lv_start.bat`，会在 9930 端口启动本地静态服务并自动打开首页。
也可以直接用浏览器打开 `frontend/index.html`，或在该目录下启动任意静态文件服务后访问。

## 说明

- 后端与数据库使用 Supabase，前端通过本地化的 `supabase-js` 访问。
- 每张数据表包含 20 条有业务意义的模拟数据。
- 新建的 HTML 页面需在 `frontend/index.html` 的导航区追加超链接（文件名含 detail 的页面除外）。
