<!--
姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
-->

# 项目约定（AGENTS.md）

## 项目结构与技术栈

- 前端：`frontend/` 目录
  - 原生 HTML、CSS、JavaScript，禁止使用第三方库、框架、CDN 链接（所需 CDN 资源一律下载到本地使用）
  - 目录结构：`frontend/` 下建 `css/`、`js/`、`fonts/`、`images/` 子目录；
    `fonts/` 存放 iconfont 图标文件（如果有）
- 后端：`backend/` 目录，Node.js + Express，RESTful + MVC 风格，
  所有接口以 `/api/` 为前缀，端口固定为 **9930**，
  并以 `express.static` 托管 `frontend/` 目录，支持所有跨域访问
- 后端依赖安装：优先 `cnpm i 包名`；失败或超时则使用 `npm i 包名`
- 数据库：MySQL；凭据写入 `backend/.env`（`DB_USER`、`DB_PASSWORD`、`DB_HOST`、
  `DB_PORT`、`DB_NAME`、`SERVER_PORT`），不得出现在后端代码或 AGENTS.md 中，`.env` 已在 `.gitignore` 中排除
  （仅 `frontend/database.html` 连接测试页预填本地课程演示账号）
- 每个表里有 20 条有意义的模拟数据

## 命名与注释

- CSS 类名、JS 变量名、JS 函数名、数据库表名（及字段相关命名）
  一律以 `lv_` 开头
- 每个文件头部包含注释块：

  ```
  姓名：【吕淼】 | 学号：【24001010930】 |
  时间：yyyy-mm-dd | 大模型：{本次使用的大模型名称}
  ```

## 代码风格

- 统一使用 2 空格缩进；字符串使用双引号；语句结尾加分号
- 前端使用 ES6+（`const` / `let`），禁用 `var`；脚本使用 `"use strict"`
- 变量与函数采用「`lv_` + 小写下划线」命名，常量使用全大写 `LV_XXX`
- CSS 每条规则两空格缩进，属性按「布局 → 盒模型 → 文字 → 装饰」顺序书写
- 后端控制器、路由、中间件文件均以 `lv_` 开头，接口统一通过
  `lv_success` / `lv_fail` 返回 `{code, msg, data}`
- 注释使用中文；文件头注明用途，关键逻辑需写明实现思路

## 记录文件（一律追加写入，禁止覆盖已有内容）

- `lvmiao_prompt.md`（项目根目录）：每次向 AI 发出开发指令后，
  追加记录：时间 | 提示词全文 | 大模型名称
- `lv_database.md`：每次建表、改表或插入数据后，
  按执行顺序追加对应 SQL 语句（含测试数据的 INSERT）

## 前端约定

- 服务器返回的数据和错误信息输出到浏览器控制台（`console.log` / `console.error`）
- 新建 HTML 页面后，在 `frontend/index.html` 中追加超链接入口；
  文件名包含 `detail` 的页面除外
