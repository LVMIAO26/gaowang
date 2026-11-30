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
