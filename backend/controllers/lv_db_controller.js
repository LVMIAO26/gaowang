/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
  文件说明：数据库相关控制器（连接测试）
*/

const { lv_create_connection } = require("../config/lv_db_config");

/* 把 MySQL 常见错误码翻译成中文提示 */
function lv_translate_error(lv_err) {
  const lv_code = lv_err && lv_err.code ? lv_err.code : "";
  const lv_map = {
    ER_ACCESS_DENIED_ERROR: "用户名或密码错误，数据库拒绝访问",
    ECONNREFUSED: "无法连接数据库服务，请确认 MySQL 已启动且端口正确",
    ETIMEDOUT: "连接数据库超时，请检查主机地址与网络",
    ENOTFOUND: "数据库主机地址无法解析，请检查主机名",
    ER_BAD_DB_ERROR: "指定的数据库不存在",
    EHOSTUNREACH: "数据库主机不可达"
  };
  if (lv_map[lv_code]) {
    return lv_map[lv_code];
  }
  return "连接失败：" + (lv_err && lv_err.message ? lv_err.message : "未知错误");
}

/**
 * POST /api/lv_db_test
 * 请求体：{ lv_user, lv_password, lv_host, lv_port, lv_database }
 */
async function lv_test_connection(req, res) {
  const lv_body = req.body || {};
  const lv_user = lv_body.lv_user === undefined ? "" : String(lv_body.lv_user).trim();

  if (!lv_user) {
    return res.json({ code: 2, msg: "用户名不能为空", data: null });
  }

  const lv_start = Date.now();
  let lv_connection = null;

  try {
    lv_connection = await lv_create_connection({
      lv_user: lv_user,
      lv_password: lv_body.lv_password === undefined ? "" : String(lv_body.lv_password),
      lv_host: lv_body.lv_host ? String(lv_body.lv_host).trim() : "",
      lv_port: lv_body.lv_port ? String(lv_body.lv_port).trim() : "",
      lv_database: lv_body.lv_database ? String(lv_body.lv_database).trim() : ""
    });

    const [lv_rows] = await lv_connection.query(
      "SELECT VERSION() AS lv_version, DATABASE() AS lv_database, NOW() AS lv_server_time"
    );
    const lv_row = (lv_rows && lv_rows[0]) || {};

    const lv_data = {
      lv_host: lv_body.lv_host || process.env.DB_HOST || "127.0.0.1",
      lv_port: Number(lv_body.lv_port) || Number(process.env.DB_PORT) || 3306,
      lv_user: lv_user,
      lv_database: lv_row.lv_database || "(未指定数据库)",
      lv_version: lv_row.lv_version,
      lv_server_time: lv_row.lv_server_time,
      lv_cost_ms: Date.now() - lv_start
    };

    console.log("[lv_db] 连接成功：", lv_data);

    return res.json({ code: 0, msg: "数据库连接成功", data: lv_data });
  } catch (lv_err) {
    const lv_msg = lv_translate_error(lv_err);
    console.error("[lv_db] 连接失败：", lv_err && lv_err.code, lv_err && lv_err.message);

    return res.json({
      code: 1,
      msg: lv_msg,
      data: {
        lv_error_code: (lv_err && lv_err.code) || "",
        lv_error_message: (lv_err && lv_err.message) || "",
        lv_cost_ms: Date.now() - lv_start
      }
    });
  } finally {
    if (lv_connection) {
      try {
        await lv_connection.end();
      } catch (lv_close_err) {
        console.error("[lv_db] 关闭连接出错：", lv_close_err.message);
      }
    }
  }
}

module.exports = {
  lv_test_connection: lv_test_connection
};
