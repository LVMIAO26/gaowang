# 接口文档（lv_interface.md）

> 姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
> 规则：每次创建或修改接口后追加记录，禁止覆盖已有内容。
> 统一响应格式：`{ "code": 0, "msg": "提示信息", "data": {...} }`，code=0 成功，非 0 失败。

---

## 接口 1：测试数据库连接

- 接口路径：`/api/lv_db_test`
- HTTP 方法：`POST`
- 修改时间：2026-11-30 16:18

请求参数（JSON Body）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| lv_user | string | 是 | 数据库用户名 |
| lv_password | string | 否 | 数据库密码，不传则使用 .env 中的 DB_PASSWORD |
| lv_host | string | 否 | 数据库主机，不传则使用 .env 中的 DB_HOST |
| lv_port | string/number | 否 | 数据库端口，不传则使用 .env 中的 DB_PORT |
| lv_database | string | 否 | 数据库名，不传则只测试账号连通性 |

请求示例：

```json
{
  "lv_user": "root",
  "lv_password": "******",
  "lv_host": "127.0.0.1",
  "lv_port": "3306",
  "lv_database": ""
}
```

成功响应示例：

```json
{
  "code": 0,
  "msg": "数据库连接成功",
  "data": {
    "lv_host": "127.0.0.1",
    "lv_port": 3306,
    "lv_user": "root",
    "lv_database": "(未指定数据库)",
    "lv_version": "8.0.30",
    "lv_server_time": "2026-11-30T08:18:06.000Z",
    "lv_cost_ms": 13
  }
}
```

失败响应示例：

```json
{
  "code": 1,
  "msg": "用户名或密码错误，数据库拒绝访问",
  "data": {
    "lv_error_code": "ER_ACCESS_DENIED_ERROR",
    "lv_error_message": "Access denied for user 'root'@'localhost' (using password: YES)",
    "lv_cost_ms": 51
  }
}
```

其他返回码：

- `code=2`：用户名为空，`msg="用户名不能为空"`
- `code=404`：接口路径不存在
- `code=500`：服务器内部错误

调用方：`frontend/database.html`（页面脚本 `frontend/js/lv_database.js`）。

---

## 接口 2：分类列表

- 接口路径：`/api/lv_category/list`
- HTTP 方法：`GET`
- 修改时间：2026-12-03

请求参数：无

成功响应示例：

```json
{
  "code": 0,
  "msg": "获取分类列表成功",
  "data": [
    {
      "id": 1,
      "cate_name": "剪纸",
      "cate_desc": "以纸为材、以剪刻成画的民间装饰艺术。",
      "project_count": 1
    }
  ]
}
```

失败码：

- `code=500`：服务器内部错误

---

## 接口 3：非遗项目列表

- 接口路径：`/api/lv_heritage/list`
- HTTP 方法：`GET`
- 修改时间：2026-12-03

请求参数（Query）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| page | number | 否 | 页码，默认 1 |
| size | number | 否 | 每页条数，默认 12，最大 50 |
| cate_id | number | 否 | 分类 id 筛选 |
| sort | string | 否 | `new`（默认，按创建时间倒序）或 `hot`（按热度得分倒序） |

成功响应示例：

```json
{
  "code": 0,
  "msg": "获取项目列表成功",
  "data": {
    "list": [
      {
        "id": 1,
        "cate_id": 1,
        "cate_name": "剪纸",
        "title": "蔚县剪纸",
        "intro": "河北蔚县剪纸以阴刻为主、阳刻为辅……",
        "cover_img": "./images/lv_cover_01.svg",
        "area": "河北蔚县",
        "level": "国家级",
        "view_count": 620,
        "collect_num": 2,
        "create_time": "2026-11-30 17:11:25",
        "score": 349.2
      }
    ],
    "total": 20,
    "page": 1,
    "size": 12
  }
}
```

失败码：

- `code=2`：`cate_id` 不是合法正整数
- `code=500`：服务器内部错误

说明：`score = view_count*0.4 + collect_num*0.6 + 级别权重`（国家级 100 / 省级 60 / 市级 20）。

---

## 接口 4：非遗项目详情

- 接口路径：`/api/lv_heritage/detail`
- HTTP 方法：`GET`
- 修改时间：2026-12-03

请求参数（Query）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | number | 是 | 项目 id |

请求头（可选）：`Authorization: Bearer <token>`，用于返回当前用户是否已收藏。

成功响应示例：

```json
{
  "code": 0,
  "msg": "获取项目详情成功",
  "data": {
    "detail": {
      "id": 1,
      "cate_id": 1,
      "cate_name": "剪纸",
      "title": "蔚县剪纸",
      "intro": "河北蔚县剪纸以阴刻为主、阳刻为辅……",
      "content": "蔚县剪纸又称“窗花”，起源于明代……",
      "craft_step": [
        { "step": 1, "title": "选纸", "desc": "选用薄而柔韧的宣纸……" }
      ],
      "cover_img": "./images/lv_cover_01.svg",
      "area": "河北蔚县",
      "level": "国家级",
      "view_count": 621,
      "collect_num": 2,
      "collected": false,
      "create_time": "2026-11-30 17:11:25"
    },
    "masters": [
      {
        "id": 1,
        "name": "周淑英",
        "avatar": "./images/lv_avatar_01.svg",
        "intro": "河北蔚县人，蔚县剪纸国家级代表性传承人……",
        "honor": "中国民间文艺山花奖得主"
      }
    ],
    "related": []
  }
}
```

失败码：

- `code=2`：`id` 非法，`msg="参数不合法"`
- `code=1`：项目不存在，`msg="非遗项目不存在"`
- `code=500`：服务器内部错误

说明：成功后浏览量自动 +1，并写入 `lv_view_log`；无 token 时 `collected=false`；`related` 优先取同分类项目，不足 4 条时用其他分类按浏览量补齐，最终最多 4 条。

---

## 接口 5：非遗项目搜索

- 接口路径：`/api/lv_heritage/search`
- HTTP 方法：`GET`
- 修改时间：2026-12-03

请求参数（Query）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| kw | string | 是 | 搜索关键词，匹配 title/intro/area |
| page | number | 否 | 页码，默认 1 |
| size | number | 否 | 每页条数，默认 12，最大 50 |

成功响应示例：

```json
{
  "code": 0,
  "msg": "搜索成功",
  "data": {
    "list": [
      {
        "id": 2,
        "cate_id": 2,
        "cate_name": "刺绣",
        "title": "苏绣",
        "intro": "苏绣发源于苏州一带……",
        "cover_img": "./images/lv_cover_02.svg",
        "area": "江苏苏州",
        "level": "国家级",
        "view_count": 940,
        "collect_num": 3,
        "create_time": "2026-11-26 17:11:25",
        "score": 477.8
      }
    ],
    "total": 1,
    "page": 1,
    "size": 12
  }
}
```

失败码：

- `code=2`：关键词为空，`msg="请输入搜索关键词"`
- `code=500`：服务器内部错误

---

## 接口 6：用户注册

- 接口路径：`/api/lv_user/register`
- HTTP 方法：`POST`
- 修改时间：2026-12-03

请求参数（JSON Body）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| username | string | 是 | 3-20 位中文、字母、数字或下划线 |
| password | string | 是 | 6-20 位 |
| email | string | 否 | 非空时须为合法邮箱 |

成功响应示例：

```json
{
  "code": 0,
  "msg": "注册成功",
  "data": { "id": 21, "username": "test_user", "email": "test@lv.com" }
}
```

失败码：

- `code=2`：用户名/密码/邮箱格式不合法
- `code=1`：`msg="用户名已存在"`
- `code=500`：服务器内部错误

说明：密码使用 MD5 存储为 32 位小写。密码支持明文或 MD5 入参：32 位十六进制按 MD5 原值使用，否则按明文计算 MD5。

---

## 接口 7：用户登录

- 接口路径：`/api/lv_user/login`
- HTTP 方法：`POST`
- 修改时间：2026-12-03

请求参数（JSON Body）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| username | string | 是 | 用户名 |
| password | string | 是 | 密码 |

成功响应示例：

```json
{
  "code": 0,
  "msg": "登录成功",
  "data": {
    "token": "48 位十六进制字符串",
    "user": { "id": 1, "username": "admin", "email": "admin@lv.com", "is_admin": 1 }
  }
}
```

失败码：

- `code=2`：用户名或密码未填写
- `code=1`：`msg="用户名或密码错误"`
- `code=500`：服务器内部错误

说明：登录成功后 token 写入 `lv_user.token`，后续通过 `Authorization: Bearer <token>` 访问。密码支持明文或 MD5 入参。

---

## 接口 8：获取个人信息

- 接口路径：`/api/lv_user/profile`
- HTTP 方法：`GET`
- 修改时间：2026-12-03

请求头：`Authorization: Bearer <token>`

成功响应示例：

```json
{
  "code": 0,
  "msg": "获取个人信息成功",
  "data": {
    "user": {
      "id": 2,
      "username": "user01",
      "email": "user01@lv.com",
      "is_admin": 0,
      "create_time": "2026-12-03 17:11:25"
    },
    "collect_count": 3
  }
}
```

失败码：

- `HTTP 401` / `code=401`：未登录或 token 无效，`msg="未登录，请登录"`
- `code=500`：服务器内部错误

---

## 接口 9：修改个人信息（邮箱）

- 接口路径：`/api/lv_user/profile`
- HTTP 方法：`PUT`
- 修改时间：2026-12-03

请求头：`Authorization: Bearer <token>`

请求参数（JSON Body）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| email | string | 是 | 合法邮箱地址 |

成功响应示例：

```json
{
  "code": 0,
  "msg": "修改邮箱成功",
  "data": {
    "id": 2,
    "username": "user01",
    "email": "new@lv.com",
    "is_admin": 0,
    "create_time": "2026-12-03 17:11:25"
  }
}
```

失败码：

- `HTTP 401` / `code=401`：未登录或 token 无效
- `code=2`：`msg="邮箱格式不正确"`
- `code=500`：服务器内部错误

---

## 接口 10：收藏 / 取消收藏

- 接口路径：`/api/lv_collect/toggle`
- HTTP 方法：`POST`
- 修改时间：2026-12-03

请求头：`Authorization: Bearer <token>`

请求参数（JSON Body）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| heritage_id | number | 是 | 非遗项目 id |

成功响应示例：

```json
{
  "code": 0,
  "msg": "收藏成功",
  "data": { "collected": true, "collect_num": 3 }
}
```

失败码：

- `HTTP 401` / `code=401`：未登录或 token 无效
- `code=2`：`msg="参数不合法"`
- `code=1`：`msg="非遗项目不存在"`
- `code=500`：服务器内部错误

说明：已收藏则删除记录并返回 `collected=false`，未收藏则新增并返回 `collected=true`。

---

## 接口 11：收藏列表

- 接口路径：`/api/lv_collect/list`
- HTTP 方法：`GET`
- 修改时间：2026-12-03

请求头：`Authorization: Bearer <token>`

请求参数（Query）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| page | number | 否 | 页码，默认 1 |
| size | number | 否 | 每页条数，默认 8，最大 50 |

成功响应示例：

```json
{
  "code": 0,
  "msg": "获取收藏列表成功",
  "data": {
    "list": [
      {
        "id": 1,
        "heritage_id": 1,
        "title": "蔚县剪纸",
        "cover_img": "./images/lv_cover_01.svg",
        "area": "河北蔚县",
        "level": "国家级",
        "create_time": "2026-11-30 17:11:25",
        "collect_time": "2026-11-30 17:11:25"
      }
    ],
    "total": 1,
    "page": 1,
    "size": 8
  }
}
```

失败码：

- `HTTP 401` / `code=401`：未登录或 token 无效
- `code=500`：服务器内部错误

---

## 接口 12：AI 非遗解读

- 接口路径：`/api/lv_ai/explain`
- HTTP 方法：`POST`
- 修改时间：2026-12-03

请求参数（JSON Body）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| heritage_id | number | 是 | 非遗项目 id |
| type | string | 否 | `history`（默认）/ `craft` / `value` |

成功响应示例：

```json
{
  "code": 0,
  "msg": "AI 解读成功",
  "data": {
    "type": "history",
    "title": "蔚县剪纸",
    "content": "蔚县剪纸的历史，可追溯至明代……"
  }
}
```

失败码：

- `code=2`：`heritage_id` 非法或 `type` 不在允许范围，`msg="参数不合法"`
- `code=1`：项目不存在，`msg="非遗项目不存在"`
- `code=1`：缺密钥、网络失败、额度不足或超时，`msg="AI 服务暂时不可用，请稍后尝试"`
- `code=500`：服务器内部错误

说明：调用硅基流动 `https://api.siliconflow.cn/v1/chat/completions`，超时 30 秒，`max_tokens=800`；密钥仅存放于 `backend/.env`。

---

## 接口 13：后台分类列表

- 接口路径：`/api/lv_admin/category`
- HTTP 方法：`GET`
- 修改时间：2026-12-03

请求头：`Authorization: Bearer <管理员 token>`

请求参数（Query）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| page | number | 否 | 页码，默认 1 |
| size | number | 否 | 每页条数，默认 10，最大 50 |
| kw | string | 否 | 按分类名称模糊搜索 |

成功响应示例：

```json
{
  "code": 0,
  "msg": "获取分类列表成功",
  "data": {
    "list": [
      {
        "id": 1,
        "cate_name": "剪纸",
        "cate_desc": "以纸为材、以剪刻成画的民间装饰艺术。",
        "project_count": 1,
        "create_time": "2026-12-03 17:11:25"
      }
    ],
    "total": 20,
    "page": 1,
    "size": 10
  }
}
```

失败码：

- `HTTP 401` / `code=401`：未登录、token 无效或非管理员
- `code=500`：服务器内部错误

---

## 接口 14：后台新增分类

- 接口路径：`/api/lv_admin/category`
- HTTP 方法：`POST`
- 修改时间：2026-12-03

请求头：`Authorization: Bearer <管理员 token>`

请求参数（JSON Body）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| cate_name | string | 是 | 分类名称，唯一 |
| cate_desc | string | 否 | 分类描述 |

成功响应示例：

```json
{
  "code": 0,
  "msg": "新增分类成功",
  "data": { "id": 21, "cate_name": "临时分类", "cate_desc": "描述" }
}
```

失败码：

- `HTTP 401` / `code=401`：未登录、token 无效或非管理员
- `code=2`：`msg="分类名称不能为空"`
- `code=1`：`msg="分类名称已存在"`
- `code=500`：服务器内部错误

---

## 接口 15：后台修改分类

- 接口路径：`/api/lv_admin/category/:id`
- HTTP 方法：`PUT`
- 修改时间：2026-12-03

请求头：`Authorization: Bearer <管理员 token>`

请求参数（路径/JSON Body）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | number | 是 | 路径参数，分类 id |
| cate_name | string | 是 | 分类名称 |
| cate_desc | string | 否 | 分类描述 |

成功响应示例：

```json
{
  "code": 0,
  "msg": "修改分类成功",
  "data": { "id": 21, "cate_name": "临时分类改", "cate_desc": "已修改" }
}
```

失败码：

- `HTTP 401` / `code=401`：未登录、token 无效或非管理员
- `code=2`：id 非法或分类名称为空
- `code=1`：分类不存在 / 分类名称已存在
- `code=500`：服务器内部错误

---

## 接口 16：后台删除分类

- 接口路径：`/api/lv_admin/category/:id`
- HTTP 方法：`DELETE`
- 修改时间：2026-12-03

请求头：`Authorization: Bearer <管理员 token>`

请求参数（路径）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | number | 是 | 分类 id |

成功响应示例：

```json
{ "code": 0, "msg": "删除分类成功", "data": { "id": 21 } }
```

失败码：

- `HTTP 401` / `code=401`：未登录、token 无效或非管理员
- `code=2`：id 非法
- `code=1`：分类不存在，或 `msg="该分类下还有非遗项目，无法删除"`
- `code=500`：服务器内部错误

---

## 接口 17：后台项目列表

- 接口路径：`/api/lv_admin/heritage`
- HTTP 方法：`GET`
- 修改时间：2026-12-03

请求头：`Authorization: Bearer <管理员 token>`

请求参数（Query）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| page | number | 否 | 页码，默认 1 |
| size | number | 否 | 每页条数，默认 10，最大 50 |
| kw | string | 否 | 按 title/intro/area 模糊搜索 |
| cate_id | number | 否 | 按分类筛选 |

成功响应示例：

```json
{
  "code": 0,
  "msg": "获取项目列表成功",
  "data": {
    "list": [
      {
        "id": 1,
        "cate_id": 1,
        "cate_name": "剪纸",
        "title": "蔚县剪纸",
        "intro": "河北蔚县剪纸以阴刻为主、阳刻为辅……",
        "content": "蔚县剪纸又称“窗花”……",
        "craft_step": [{ "step": 1, "title": "选纸", "desc": "选用薄而柔韧的宣纸……" }],
        "cover_img": "./images/lv_cover_01.svg",
        "area": "河北蔚县",
        "level": "国家级",
        "view_count": 620,
        "create_time": "2026-11-30 17:11:25"
      }
    ],
    "total": 20,
    "page": 1,
    "size": 10
  }
}
```

失败码：

- `HTTP 401` / `code=401`：未登录、token 无效或非管理员
- `code=2`：`cate_id` 非法
- `code=500`：服务器内部错误

---

## 接口 18：后台新增项目

- 接口路径：`/api/lv_admin/heritage`
- HTTP 方法：`POST`
- 修改时间：2026-12-03

请求头：`Authorization: Bearer <管理员 token>`

请求参数（JSON Body）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| cate_id | number | 是 | 所属分类 id，须存在 |
| title | string | 是 | 项目名称 |
| intro | string | 否 | 简介 |
| content | string | 否 | 详细介绍 |
| craft_step | array | 否 | 工艺步骤数组，入库转 JSON 字符串 |
| cover_img | string | 否 | 封面图路径 |
| area | string | 否 | 流传地区 |
| level | string | 否 | 级别，缺省市级以上（默认国家级） |
| view_count | number | 否 | 浏览量，默认 0 |

成功响应示例：

```json
{
  "code": 0,
  "msg": "新增项目成功",
  "data": {
    "id": 21,
    "cate_id": 1,
    "cate_name": "剪纸",
    "title": "临时项目",
    "intro": "临时简介",
    "content": "临时内容",
    "craft_step": [{ "step": 1, "title": "选材", "desc": "说明" }],
    "cover_img": "./images/lv_cover_01.svg",
    "area": "测试地区",
    "level": "市级",
    "view_count": 0,
    "create_time": "2026-12-03 17:30:00"
  }
}
```

失败码：

- `HTTP 401` / `code=401`：未登录、token 无效或非管理员
- `code=2`：分类或名称为空、浏览量非法
- `code=1`：`msg="所属分类不存在"`
- `code=500`：服务器内部错误

---

## 接口 19：后台修改项目

- 接口路径：`/api/lv_admin/heritage/:id`
- HTTP 方法：`PUT`
- 修改时间：2026-12-03

请求头：`Authorization: Bearer <管理员 token>`

请求参数：路径参数 `id`（必填）；Body 支持部分字段更新：`cate_id`、`title`、`intro`、`content`、`craft_step`、`cover_img`、`area`、`level`、`view_count`。

成功响应示例：

```json
{
  "code": 0,
  "msg": "修改项目成功",
  "data": { "id": 21, "title": "临时项目改", "view_count": 5 }
}
```

失败码：

- `HTTP 401` / `code=401`：未登录、token 无效或非管理员
- `code=2`：id 非法、字段为空或没有可更新字段
- `code=1`：项目不存在 / 分类不存在
- `code=500`：服务器内部错误

---

## 接口 20：后台删除项目

- 接口路径：`/api/lv_admin/heritage/:id`
- HTTP 方法：`DELETE`
- 修改时间：2026-12-03

请求头：`Authorization: Bearer <管理员 token>`

请求参数（路径）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | number | 是 | 项目 id |

成功响应示例：

```json
{ "code": 0, "msg": "删除项目成功", "data": { "id": 21 } }
```

失败码：

- `HTTP 401` / `code=401`：未登录、token 无效或非管理员
- `code=2`：id 非法
- `code=1`：`msg="非遗项目不存在"`
- `code=500`：服务器内部错误

说明：事务内同时删除该项目的收藏、传承人、浏览日志，避免脏数据。

---

## 接口 21：后台传承人列表

- 接口路径：`/api/lv_admin/master`
- HTTP 方法：`GET`
- 修改时间：2026-12-03

请求头：`Authorization: Bearer <管理员 token>`

请求参数（Query）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| page | number | 否 | 页码，默认 1 |
| size | number | 否 | 每页条数，默认 10，最大 50 |
| kw | string | 否 | 按 name/honor 模糊搜索 |

成功响应示例：

```json
{
  "code": 0,
  "msg": "获取传承人列表成功",
  "data": {
    "list": [
      {
        "id": 1,
        "heritage_id": 1,
        "heritage_title": "蔚县剪纸",
        "name": "周淑英",
        "avatar": "./images/lv_avatar_01.svg",
        "intro": "河北蔚县人，蔚县剪纸国家级代表性传承人……",
        "honor": "中国民间文艺山花奖得主",
        "create_time": "2026-12-03 17:11:25"
      }
    ],
    "total": 20,
    "page": 1,
    "size": 10
  }
}
```

失败码：

- `HTTP 401` / `code=401`：未登录、token 无效或非管理员
- `code=500`：服务器内部错误

---

## 接口 22：后台新增传承人

- 接口路径：`/api/lv_admin/master`
- HTTP 方法：`POST`
- 修改时间：2026-12-03

请求头：`Authorization: Bearer <管理员 token>`

请求参数（JSON Body）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| heritage_id | number | 是 | 所属项目 id，须存在 |
| name | string | 是 | 传承人姓名 |
| avatar | string | 否 | 头像路径 |
| intro | string | 否 | 简介 |
| honor | string | 否 | 荣誉 |

成功响应示例：

```json
{
  "code": 0,
  "msg": "新增传承人成功",
  "data": {
    "id": 21,
    "heritage_id": 1,
    "heritage_title": "蔚县剪纸",
    "name": "测试传承人",
    "avatar": "",
    "intro": "临时",
    "honor": "无",
    "create_time": "2026-12-03 17:30:00"
  }
}
```

失败码：

- `HTTP 401` / `code=401`：未登录、token 无效或非管理员
- `code=2`：所属项目或姓名为空
- `code=1`：`msg="所属项目不存在"`
- `code=500`：服务器内部错误

---

## 接口 23：后台修改传承人

- 接口路径：`/api/lv_admin/master/:id`
- HTTP 方法：`PUT`
- 修改时间：2026-12-03

请求头：`Authorization: Bearer <管理员 token>`

请求参数：路径参数 `id`（必填）；Body 支持部分字段更新：`heritage_id`、`name`、`avatar`、`intro`、`honor`。

成功响应示例：

```json
{
  "code": 0,
  "msg": "修改传承人成功",
  "data": { "id": 21, "heritage_id": 1, "name": "测试传承人改" }
}
```

失败码：

- `HTTP 401` / `code=401`：未登录、token 无效或非管理员
- `code=2`：id 非法、字段为空或没有可更新字段
- `code=1`：传承人不存在 / 所属项目不存在
- `code=500`：服务器内部错误

---

## 接口 24：后台删除传承人

- 接口路径：`/api/lv_admin/master/:id`
- HTTP 方法：`DELETE`
- 修改时间：2026-12-03

请求头：`Authorization: Bearer <管理员 token>`

请求参数（路径）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | number | 是 | 传承人 id |

成功响应示例：

```json
{ "code": 0, "msg": "删除传承人成功", "data": { "id": 21 } }
```

失败码：

- `HTTP 401` / `code=401`：未登录、token 无效或非管理员
- `code=2`：id 非法
- `code=1`：`msg="传承人不存在"`
- `code=500`：服务器内部错误

---

## 接口 25：后台数据统计

- 接口路径：`/api/lv_admin/stat`
- HTTP 方法：`GET`
- 修改时间：2026-12-03

请求头：`Authorization: Bearer <管理员 token>`

请求参数：无

成功响应示例：

```json
{
  "code": 0,
  "msg": "获取统计数据成功",
  "data": {
    "category_stat": [
      { "name": "剪纸", "value": 1 },
      { "name": "刺绣", "value": 1 }
    ],
    "view_stat": [
      { "date": "2026-11-27", "count": 2 },
      { "date": "2026-11-28", "count": 0 },
      { "date": "2026-11-29", "count": 3 },
      { "date": "2026-11-30", "count": 0 },
      { "date": "2026-12-01", "count": 1 },
      { "date": "2026-12-02", "count": 0 },
      { "date": "2026-12-03", "count": 2 }
    ],
    "total": { "heritage": 20, "master": 20, "user": 20, "collect": 30 }
  }
}
```

失败码：

- `HTTP 401` / `code=401`：未登录、token 无效或非管理员
- `code=500`：服务器内部错误

说明：`view_stat` 固定返回最近 7 天（含今天，日期升序，缺失日期补 0），来源 `lv_view_log` 按 `DATE(view_time)` 分组。

---

## 接口 26：传承人列表

- 接口路径：`/api/lv_master/list`
- HTTP 方法：`GET`
- 修改时间：2026-12-07

请求参数（Query）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| page | number | 否 | 页码，默认 1 |
| size | number | 否 | 每页条数，默认 12，最大 50 |
| kw | string | 否 | 关键词，模糊匹配传承人姓名 `lv_master.name` 或所属项目 `lv_heritage.title` |

成功响应示例：

```json
{
  "code": 0,
  "msg": "获取传承人列表成功",
  "data": {
    "list": [
      {
        "id": 10,
        "name": "段树坤",
        "avatar": "./images/lv_avatar_10.svg",
        "intro": "云南大理周城人，白族扎染技艺省级代表性传承人……",
        "honor": "白族扎染技艺省级代表性传承人，创办璞真白族扎染博物馆",
        "heritage_id": 10,
        "heritage_title": "大理白族扎染技艺",
        "area": "云南大理",
        "level": "国家级"
      }
    ],
    "total": 20,
    "page": 1,
    "size": 12
  }
}
```

失败码：

- `code=500`：服务器内部错误

---

## 接口 27：传承人详情

- 接口路径：`/api/lv_master/detail`
- HTTP 方法：`GET`
- 修改时间：2026-12-07

请求参数（Query）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | number | 是 | 传承人 id |

成功响应示例：

```json
{
  "code": 0,
  "msg": "获取传承人详情成功",
  "data": {
    "master": {
      "id": 10,
      "name": "段树坤",
      "avatar": "./images/lv_avatar_10.svg",
      "intro": "云南大理周城人，白族扎染技艺省级代表性传承人……",
      "honor": "白族扎染技艺省级代表性传承人，创办璞真白族扎染博物馆",
      "create_time": "2026-12-07 17:11:25"
    },
    "heritage": {
      "id": 10,
      "title": "大理白族扎染技艺",
      "intro": "白族扎染古称绞缬……",
      "cover_img": "./images/lv_cover_10.svg",
      "area": "云南大理",
      "level": "国家级",
      "view_count": 400,
      "cate_id": 10
    },
    "others": []
  }
}
```

失败码：

- `code=2`：`id` 非法，`msg="参数不合法"`
- `code=1`：传承人不存在，`msg="传承人不存在"`
- `code=500`：服务器内部错误

说明：`others` 为同分类（通过所属项目的 `cate_id` 判断）的其他传承人，最多 4 条，字段与列表项一致；若无同分类其他传承人或所属项目缺失则为空数组。

---

## 接口 28：互动留言列表

- 接口路径：`/api/lv_message/list`
- HTTP 方法：`GET`
- 修改时间：2026-12-07

请求参数（Query）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| page | number | 否 | 页码，默认 1 |
| size | number | 否 | 每页条数，默认 10，最大 50 |

成功响应示例：

```json
{
  "code": 0,
  "msg": "获取留言列表成功",
  "data": {
    "list": [
      {
        "id": 20,
        "nickname": "user19",
        "content": "昆曲水磨腔一个字要转好几个弯，现场听比录音更绵密，气口几乎听不见。",
        "create_time": "2026-12-06 17:11:25"
      }
    ],
    "total": 20,
    "page": 1,
    "size": 10
  }
}
```

失败码：

- `code=500`：服务器内部错误

说明：按 `create_time DESC, id DESC` 排序。

---

## 接口 29：发布留言

- 接口路径：`/api/lv_message/add`
- HTTP 方法：`POST`
- 修改时间：2026-12-07

请求头：`Authorization: Bearer <token>`（必须登录）

请求参数（JSON Body）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| content | string | 是 | 留言内容，去掉首尾空格后 5-200 字 |

请求示例：

```json
{ "content": "在周城亲手扎了一块板蓝根染布，拆线时花纹比想象中自然。" }
```

成功响应示例：

```json
{
  "code": 0,
  "msg": "留言成功",
  "data": {
    "id": 21,
    "nickname": "user01",
    "content": "在周城亲手扎了一块板蓝根染布，拆线时花纹比想象中自然。",
    "create_time": "2026-12-07 18:20:00"
  }
}
```

失败码：

- `HTTP 401` / `code=401`：未登录或 token 无效，`msg="未登录，请登录"`
- `code=2`：内容长度不为 5-200 字，`msg="留言内容需为 5-200 字"`
- `code=500`：服务器内部错误

说明：`nickname` 取当前登录用户名，`user_id` 取当前登录用户 id；返回值为新插入的留言对象。

---

## 接口 30：AI 非遗助手对话

- 接口路径：`/api/lv_ai/chat`
- HTTP 方法：`POST`
- 修改时间：2026-12-07

请求参数（JSON Body）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| heritage_id | number | 否 | 当前浏览的非遗项目 id，传后会在系统提示中附上该项目完整资料 |
| messages | array | 是 | 对话数组，元素为 `{ role, content }`；`role` 仅接受 `user` / `assistant`，服务端最多保留最后 8 条，且最后一条必须为 `user` |
| messages[].content | string | 是 | 去首尾空格后 1-1000 字 |

请求示例：

```json
{
  "heritage_id": 4,
  "messages": [
    { "role": "user", "content": "蔚县剪纸有什么特点？" },
    { "role": "assistant", "content": "……" },
    { "role": "user", "content": "它常用的颜色有哪些？" }
  ]
}
```

成功响应示例：

```json
{
  "code": 0,
  "msg": "AI 回复成功",
  "data": {
    "reply": "蔚县剪纸以阴刻为主、阳刻为辅，刻后点染，色彩浓艳；常用品色点染，红、黄、绿等对比鲜明。"
  }
}
```

失败响应示例：

```json
{
  "code": 1,
  "msg": "AI 服务暂时不可用，请稍后尝试",
  "data": null
}
```

失败码：

- `code=2`：`messages` 缺失/为空、角色或内容长度不合法、最后一条不是 `user`、`heritage_id` 非法，`msg="参数不合法"`
- `code=1`：`heritage_id` 对应项目不存在，`msg="非遗项目不存在"`
- `code=1`：缺密钥、网络失败、额度不足或超时，`msg="AI 服务暂时不可用，请稍后尝试"`
- `code=500`：服务器内部错误

说明：无需登录。服务端会把本站 20 个非遗项目的目录（标题｜地区｜等级｜简介）作为 grounding 拼入 system prompt；传入 `heritage_id` 时再附加该项目详细介绍与制作步骤。调用硅基流动 `https://api.siliconflow.cn/v1/chat/completions`，超时 40 秒，`max_tokens=900`，密钥仅存放于 `backend/.env`。
