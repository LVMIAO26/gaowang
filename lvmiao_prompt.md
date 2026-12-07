# 提示词记录（lvmiao_prompt.md）

> 姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
> 规则：每次向 AI 发出开发指令后，在此追加：时间 | 提示词全文 | 大模型名称。禁止覆盖已有内容。

---

## 2026-11-30（补录）

**大模型：DeepSeek-V4.1-Flash**

**提示词全文：**

> 在当前项目根目录创建 AGENTS.md，写入以下规则。
>
> ## 项目结构与技术栈
> - 前端：frontend/ 目录
>   - 原生 HTML、CSS、JavaScript，禁止使用任何第三方库、框架、CDN 链接（supabase和eecharts可以用）
>   - 目录结构：frontend/ 下建 css/、js/、fonts/、images/ 子目录；
>     fonts/ 存放 iconfont 图标文件（如果有）
> - 后端：backend/ 目录，Node.js + Express，RESTful+MVC 风格，
>   所有接口以 /api/ 为前缀，端口固定为 9930（你的学号后3位），
>   并以 express.static 托管 frontend/ 目录
>   后端支持所有跨域访问。
> - 后端依赖安装：优先 cnpm i 包名；失败或超时则使用 npm i 包名
> - 数据库： MySQL （用户名root、密码：）
> - 数据库凭据写入 backend/.env（变量名：DB_USER、DB_PASSWORD、
>   DB_HOST、DB_NAME），不得出现在代码或 AGENTS.md 中；
>   .env 同时加入 .gitignore
> - 根据后端的要求自行建立和修改数据库表，每张表建立后，插入至少 8 条有真实业务意义的测试数据
>
> ## 命名与注释
> - CSS 类名、JS 变量名、JS 函数名、数据库表名（及字段相关命名）
>   一律以 lv_ 开头
> - 每个文件头部包含注释块：
>   姓名：【吕淼】 | 学号：【24001010930】 |
>   时间：yyyy-mm-dd | 大模型：{本次使用的大模型名称}
>
> ## 记录文件（一律追加写入，禁止覆盖已有内容）
> - lvmiao_prompt.md（项目根目录）：每次向 AI 发出开发指令后，
>   追加记录：时间 | 提示词全文 | 大模型名称
> - backend/lv_interface.md：每次创建或修改接口后，追加：
>   接口路径 | HTTP 方法 | 请求参数（含示例）|
>   响应格式（含 JSON 示例）| 修改时间
> - backend/lv_database.md：每次建表、改表或插入数据后，
>   按执行顺序追加对应 SQL 语句（含测试数据的 INSERT），
>   要求仅凭此文件即可在新机器上完整重建数据库
> - 统一 JSON 响应格式：{ "code": 0, "msg": "提示信息", "data": {...} }，
>   code=0 表示成功，非 0 表示失败
>
> ## 前端约定
> - 服务器返回的数据和错误信息输出到浏览器控制台（console.log /
>   console.error）；
> - 新建 HTML 页面后，在 frontend/index.html 中追加超链接入口；
>   文件名包含 detail 的页面除外

---

## 2026-11-30（补录）

**大模型：DeepSeek-V4.1-Flash**

**提示词全文：**

> 在当前项目根目录创建 AGENTS.md，写入以下规则。
>
> ## 项目结构与技术栈
> - 前端：frontend/ 目录
>   - 原生 HTML、CSS、JavaScript
>   - 目录结构：frontend/ 下建 css/、js/、fonts/、images/ 子目录；
>     fonts/ 存放 iconfont 图标文件（如果有）
> 后台和数据库使用supabase，cdn下载到本地，每个表里有20条有意义的模拟数据。。
> 所有修改的文件都在frontend目录，使用supabase mcp。
> ## 命名与注释
> - CSS 类名、JS 变量名、JS 函数名、数据库表名（及字段相关命名）
>   一律以 lv_ 开头
> - 每个文件头部包含注释块：
>   姓名：【吕淼】 | 学号：【24001010930】 |
>   时间：yyyy-mm-dd | 大模型：{本次使用的大模型名称}
>
> ## 记录文件（一律追加写入，禁止覆盖已有内容）
> - lvmiao_prompt.md（项目根目录）：每次向 AI 发出开发指令后，
>   追加记录：时间 | 提示词全文 | 大模型名称
> - lv_database.md：每次建表、改表或插入数据后，
>   按执行顺序追加对应 SQL 语句（含测试数据的 INSERT），
>
> ## 前端约定
> - 服务器返回的数据和错误信息输出到浏览器控制台（console.log /
>   console.error）；
> - 新建 HTML 页面后，在 frontend/index.html 中追加超链接入口；
>   文件名包含 detail 的页面除外

---

## 2026-11-30 16:03

**大模型：DeepSeek-V4.1-Flash**

**提示词全文：**

> 请初始化本项目：
> 1、git init +.gitignore （排除 node modules、.env) +首次提交
> 2、按AGENTS.md 规则创建前后端目录骨架、安装依赖、
> 3、创建前端首页index.html，包括姓名（吕淼）、学号（24001010930）、项目名称（传统非遗文化网页）、项目类别（自选），所有完成的html页面的超链接。有canvas背景动画。主体是页面链接导航。页面美观。
> 4、创建readme.md，在根目录下，包括学号、姓名。

**本次处理结果：** 完成 git 初始化与首次提交；创建 `frontend/` 目录骨架（css/js/fonts/images）；
将 supabase-js 下载到 `frontend/js/lv_supabase.min.js` 本地使用；
创建首页 `frontend/index.html`（canvas 墨点背景动画 + 页面导航）；创建 `readme.md`。

---

## 2026-11-30 16:09

**大模型：DeepSeek-V4.1-Flash**

**提示词全文：**

> 创建运行项目的bat文件，在根目录下

**本次处理结果：** 新增 `lv_start.bat`，优先用 Python 静态服务器、其次 Node.js 静态服务器，
在 9930 端口托管 `frontend/` 并自动打开首页。

---

## 2026-11-30 16:20

**大模型：DeepSeek-V4.1-Flash**

**提示词全文：**

> （四）测试数据库链接
> 创建database.html页面，输入用户名，密码，链接数据库，数据库使用mysql，成功和错误都有提示，默认用户名root，密码lvmiao。

**本次处理结果：** 浏览器无法直连 MySQL，因此新增 `backend/`（Express + mysql2，MVC 结构，端口 9930，
托管 frontend 并开放跨域），提供 `POST /api/lv_db_test` 连接测试接口；
新增 `frontend/database.html` + `lv_database.css` + `lv_database.js`（默认账号 root/lvmiao，
成功与失败均有中文提示并输出到控制台）；首页导航追加该页面入口；`lv_start.bat` 改为启动后端服务；
同步更新 `AGENTS.md` 技术栈、`readme.md`、`backend/lv_interface.md`。已实测：正确密码返回 code=0，错误密码返回 code=1。

---

## 2026-11-30 16:30

**大模型：DeepSeek-V4.1-Flash**

**提示词全文：**

> 双击bat文件并没有进入网页

**本次处理结果：** 排查后重写 `lv_start.bat`：去掉嵌套 `start cmd /c` 的不可靠写法，
改为由 `backend/server.js` 在端口监听成功后再自动打开浏览器；bat 增加 Node.js 缺失提示、
依赖缺失自动安装（cnpm → npm）与退出时 `pause`，并将文件统一为 CRLF 无 BOM 编码。已实测 bat 启动后首页返回 200。

---

## 2026-11-30 16:42

**大模型：DeepSeek-V4.1-Flash**

**提示词全文：**

> 网页背景的动态改一下，这个不好看

**本次处理结果：** 重写 `frontend/js/lv_index.js` 的背景动画：由“散点 + 连线”改为宣纸上的墨韵晕染
（墨、青灰、赭石为主，少量朱红，5 团预渲染出血晕缓慢漂移与呼吸缩放）+ 金色浮尘上浮明暗呼吸；
`.lv_bg_canvas` 增加 `mix-blend-mode: multiply` 让墨色渗入纸面。已用浏览器截图核对：呈水墨淡彩、文字清晰、无接缝噪点。

---

## 2026-11-30 16:52

**大模型：DeepSeek-V4.1-Flash**

**提示词全文：**

> 导航栏要顶部的

**本次处理结果：** 新增公用顶部导航样式 `frontend/css/lv_topbar.css`（sticky 宣纸毛玻璃栏 + 朱红胶囊高亮）；
首页与 database.html 均改为顶部导航栏（首页 / 数据库连接测试，含 active 状态），删除首页原位于正文的导航卡片区与 database.html 的返回按钮；
首页底部说明改为 Node.js + Express + MySQL。已用浏览器验证：导航吸顶、跳转正常、无控制台错误，并更新记录文件。

---

## 2026-11-30 17:05

**大模型：DeepSeek-V4.1-Flash**

**提示词全文：**

> 给我一些可做的页面推荐，然后告诉我需要的对应页面图标名称，我去图标库找，推荐的页面可以先加进项目不写具体内容

**本次处理结果：** 新增 `frontend/js/lv_topbar.js`（统一维护 9 个导航项，支持 icon 字段填入 iconfont 类名）；
index.html、database.html 改为使用公用导航；新增 10 个占位页面（categories / list / project_detail / inheritor /
inheritor_detail / map / craft / news / message / about）与占位样式 `css/lv_stub.css`；首页页脚加入数据库连接测试入口。
已用浏览器验证：导航跨页一致、当前页高亮正确、无 404 与控制台错误。

---

## 2026-12-03 09:20

**大模型：DeepSeek-V4.1-Flash**

**提示词全文：**

> 我的项目首页要求完全模仿这个来做（附图：非遗万象首页截图）

**本次处理结果：** 按截图重做首页：深墨底 + 右上「遗」字水印 + 鎏金渐变主标题 + 徽章 / 副标题 / 标语 / 四宫格动效入口；
顶部导航改为深色（品牌 + 7 项居中导航「首页 / 非遗百科 / 项目库 / 传承档案 / 地图探索 / 资讯中心 / 非遗文创」+ 右侧登录注册按钮，
导航项统一在 `js/lv_topbar.js`）；首页移除原 canvas 墨晕动画与 `js/lv_index.js`；互动留言、关于我们、数据库连接测试改放页脚入口。
已用浏览器 1440×900 截图核对：金色标题、水印、导航单行、四个入口按钮单行均正常，无控制台报错。

---

## 2026-12-03 09:30

**大模型：DeepSeek-V4.1-Flash**

**提示词全文：**

> /spec `d:\24001010930-吕淼\项目说明.txt``d:\24001010930-吕淼\其他信息.txt``d:\24001010930-吕淼\高级网页设计I 三级项目实验指导书.docx`，完成项目的规划，项目是pc端，项目名称传统非遗文化网页模仿与制作，管理端首页地址
> 加在我的页面中，

**本次处理结果：**
- 产出规格文档 `.trae/specs/build-feiyi-mysql-site/`（spec.md / tasks.md / checklist.md），并按 13 个任务实施完成。
- 数据库：新建 `lv_feiyi`，含 `lv_category`、`lv_heritage`、`lv_master`、`lv_user`、`lv_collect`、`lv_view_log` 六表及 20/20/20/20/30/40 条种子数据；全部 SQL 记录于 `lv_database.md`，并提供 `backend/scripts/lv_init_db.js` 一键重建。
- 后端：Express 连接池、统一响应 `{code,msg,data}`、token/管理员鉴权、热度算法、AI 解读（硅基流动 deepseek-ai/DeepSeek-V4-Flash），共 24 个业务接口，全部追加至 `backend/lv_interface.md`。
- 前端：本地化 Swiper / ECharts / animate.css；新增本地 SVG 封面与头像；新增列表、搜索、详情、登录、注册、个人中心及 5 个后台页面；首页新增轮播、热门推荐、分类入口、资讯与 canvas 粒子；全部页面页脚提供「管理端」入口，个人中心展示后台首页地址。
- 验证：注册登录、收藏、AI 解读、后台登录、仪表盘图表、三类 CRUD 与分页均通过浏览器实测，控制台无报错；`其他信息.txt` 已加入 `.gitignore`。

---

## 2026-12-07 14:20

**大模型：DeepSeek-V4.1-Flash**

**提示词全文：**

> 有些模块还没填写内容，补充完整，内容要保证真实性，可以去网上找

**本次处理结果：**
- 补齐全部占位模块：传承档案、传承人详情、非遗地图、非遗文创、资讯中心、互动留言、关于我们；旧 `project_detail.html` 改为按 `?id=` 自动跳转新详情页。
- 传承档案接入新增公开接口 `GET /api/lv_master/list` 与 `/api/lv_master/detail`，20 位传承人资料经中国非物质文化遗产网、文旅部、光明网等来源核实并修正（如王锡良、张宇、胡德芳等已故信息；王永训、段树坤、张彦、樊均富、关庆维的荣誉表述）。
- 非遗地图使用本地 ECharts + 本地中国地图 GeoJSON，按省份着色并支持点击筛选项目。
- 资讯中心收录 10 条 2024-12 至 2026-12 的真实非遗资讯，均附权威来源链接；首页资讯快讯同步替换为真实条目。
- 互动留言新增 `lv_message` 表与 `GET /api/lv_message/list`、`POST /api/lv_message/add` 接口，需登录发布，预置 20 条留言。
- 非遗文创整理 8 个真实技艺的文创方向；关于我们补充项目简介、数据来源、技术栈与作者信息。
- 验证：浏览器实测传承档案检索与详情、地图省份筛选、文创 8 卡、资讯 10 条与政策筛选、留言登录发布与分页，控制台均无报错；数据库重建后 7 表行数为 20/20/20/20/30/40/20。

---

## 2026-12-07 15:10

**大模型：DeepSeek-V4.1-Flash**

**提示词全文：**

> 还缺少AI功能

**本次处理结果：**
- 新增独立「AI 非遗助手」页面 `ai.html`：多轮对话、项目下拉聚焦、4 个快捷提问、会话持久化、失败气泡与清空对话。
- 后端新增 `POST /api/lv_ai/chat`：校验消息、注入本站 20 个非遗项目目录与可选项目详情，调用硅基流动 deepseek-ai/DeepSeek-V4-Flash，40 秒超时，失败统一友好提示。
- 顶部导航新增第 8 项「AI 助手」（全站自动生效），首页快捷入口新增 AI 卡与页脚链接，详情页 AI 面板增加跳转入口。
- 浏览器实测：导航高亮、欢迎语、快捷提问、选择景德镇项目后回复制坯/施釉/绘彩/烧成工序、刷新恢复会话、清空对话均正常；控制台无运行时报错。







