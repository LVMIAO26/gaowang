/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  文件说明：用户控制器（注册、登录、个人信息）
*/

const crypto = require("crypto");
const { lv_get_pool } = require("../config/lv_db_config");
const { lv_ok, lv_fail } = require("../utils/lv_response");

const lv_username_reg = /^[\u4e00-\u9fa5A-Za-z0-9_]{3,20}$/;
const lv_email_reg = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* MD5 32 位小写 */
function lv_md5(lv_text) {
  return crypto.createHash("md5").update(String(lv_text)).digest("hex");
}

/* 密码归一化：已是 32 位十六进制 MD5 则转小写原样使用，否则按明文计算 MD5 */
function lv_normalize_password(lv_pwd) {
  const lv_text = lv_pwd === undefined || lv_pwd === null ? "" : String(lv_pwd);
  if (/^[a-f0-9]{32}$/i.test(lv_text)) {
    return lv_text.toLowerCase();
  }
  return lv_md5(lv_text);
}

/* 判断是否为 32 位十六进制 MD5 */
function lv_is_md5_password(lv_pwd) {
  return /^[a-f0-9]{32}$/i.test(String(lv_pwd === undefined || lv_pwd === null ? "" : lv_pwd));
}

function lv_read_body(req) {
  return req.body || {};
}

/**
 * POST /api/lv_user/register
 */
async function lv_user_register(req, res, next) {
  try {
    const lv_body = lv_read_body(req);
    const lv_username = lv_body.username === undefined || lv_body.username === null ? "" : String(lv_body.username).trim();
    const lv_password = lv_body.password === undefined || lv_body.password === null ? "" : String(lv_body.password);
    const lv_email = lv_body.email === undefined || lv_body.email === null ? "" : String(lv_body.email).trim();

    if (!lv_username_reg.test(lv_username)) {
      return lv_fail(res, 2, "用户名需为 3-20 位中文、字母、数字或下划线");
    }
    if (!lv_password) {
      return lv_fail(res, 2, "密码长度需为 6-20 位");
    }
    if (!lv_is_md5_password(lv_password) && (lv_password.length < 6 || lv_password.length > 20)) {
      return lv_fail(res, 2, "密码长度需为 6-20 位");
    }
    if (lv_email && !lv_email_reg.test(lv_email)) {
      return lv_fail(res, 2, "邮箱格式不正确");
    }

    const lv_pool = lv_get_pool();
    const [lv_exist_rows] = await lv_pool.query("SELECT id FROM lv_user WHERE username = ? LIMIT 1", [lv_username]);
    if (lv_exist_rows.length) {
      return lv_fail(res, 1, "用户名已存在");
    }

    let lv_result = null;
    try {
      const [lv_insert_result] = await lv_pool.query(
        "INSERT INTO lv_user (username, password, email) VALUES (?, ?, ?)",
        [lv_username, lv_normalize_password(lv_password), lv_email]
      );
      lv_result = lv_insert_result;
    } catch (lv_db_err) {
      if (lv_db_err && lv_db_err.code === "ER_DUP_ENTRY") {
        return lv_fail(res, 1, "用户名已存在");
      }
      throw lv_db_err;
    }

    return lv_ok(
      res,
      { id: lv_result.insertId, username: lv_username, email: lv_email },
      "注册成功"
    );
  } catch (lv_err) {
    next(lv_err);
  }
}

/**
 * POST /api/lv_user/login
 */
async function lv_user_login(req, res, next) {
  try {
    const lv_body = lv_read_body(req);
    const lv_username = lv_body.username === undefined || lv_body.username === null ? "" : String(lv_body.username).trim();
    const lv_password = lv_body.password === undefined || lv_body.password === null ? "" : String(lv_body.password);

    if (!lv_username || !lv_password) {
      return lv_fail(res, 2, "请输入用户名和密码");
    }

    const lv_pool = lv_get_pool();
    const [lv_rows] = await lv_pool.query(
      "SELECT id, username, email, is_admin FROM lv_user WHERE username = ? AND password = ? LIMIT 1",
      [lv_username, lv_normalize_password(lv_password)]
    );

    if (!lv_rows.length) {
      return lv_fail(res, 1, "用户名或密码错误");
    }

    const lv_user = lv_rows[0];
    const lv_token = crypto.randomBytes(24).toString("hex");
    await lv_pool.query("UPDATE lv_user SET token = ? WHERE id = ?", [lv_token, lv_user.id]);

    return lv_ok(
      res,
      {
        token: lv_token,
        user: {
          id: lv_user.id,
          username: lv_user.username,
          email: lv_user.email || "",
          is_admin: Number(lv_user.is_admin) || 0
        }
      },
      "登录成功"
    );
  } catch (lv_err) {
    next(lv_err);
  }
}

/**
 * GET /api/lv_user/profile（需登录）
 */
async function lv_user_profile(req, res, next) {
  try {
    const lv_user = req.lv_user;
    const [lv_count_rows] = await lv_get_pool().query(
      "SELECT COUNT(*) AS collect_count FROM lv_collect WHERE user_id = ?",
      [lv_user.id]
    );

    return lv_ok(
      res,
      {
        user: {
          id: lv_user.id,
          username: lv_user.username,
          email: lv_user.email || "",
          is_admin: Number(lv_user.is_admin) || 0,
          create_time: lv_user.create_time
        },
        collect_count: Number(lv_count_rows[0].collect_count) || 0
      },
      "获取个人信息成功"
    );
  } catch (lv_err) {
    next(lv_err);
  }
}

/**
 * PUT /api/lv_user/profile（需登录）
 */
async function lv_user_update_profile(req, res, next) {
  try {
    const lv_body = lv_read_body(req);
    const lv_email = lv_body.email === undefined || lv_body.email === null ? "" : String(lv_body.email).trim();

    if (!lv_email_reg.test(lv_email)) {
      return lv_fail(res, 2, "邮箱格式不正确");
    }

    const lv_pool = lv_get_pool();
    await lv_pool.query("UPDATE lv_user SET email = ? WHERE id = ?", [lv_email, req.lv_user.id]);

    const [lv_rows] = await lv_pool.query(
      "SELECT id, username, email, is_admin, create_time FROM lv_user WHERE id = ? LIMIT 1",
      [req.lv_user.id]
    );
    const lv_user = lv_rows[0] || {};

    return lv_ok(
      res,
      {
        id: lv_user.id,
        username: lv_user.username,
        email: lv_user.email || "",
        is_admin: Number(lv_user.is_admin) || 0,
        create_time: lv_user.create_time
      },
      "修改邮箱成功"
    );
  } catch (lv_err) {
    next(lv_err);
  }
}

module.exports = {
  lv_user_register: lv_user_register,
  lv_user_login: lv_user_login,
  lv_user_profile: lv_user_profile,
  lv_user_update_profile: lv_user_update_profile
};
