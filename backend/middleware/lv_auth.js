/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  文件说明：登录鉴权中间件（Bearer Token 查询 lv_user）
*/

const { lv_get_pool } = require("../config/lv_db_config");

/* 未登录 / 无权限统一返回 HTTP 401 */
function lv_unauthorized(res, lv_msg) {
  return res.status(401).json({ code: 401, msg: lv_msg || "未登录，请登录", data: null });
}

/* 从 Authorization: Bearer <token> 中取出 token */
function lv_read_token(req) {
  const lv_header = req.headers.authorization || "";
  if (typeof lv_header !== "string") {
    return "";
  }
  const lv_match = lv_header.match(/^Bearer\s+(.+)$/i);
  return lv_match ? lv_match[1].trim() : "";
}

/* 根据 token 查询用户，查不到返回 null */
async function lv_find_user_by_token(lv_token) {
  if (!lv_token) {
    return null;
  }
  const [lv_rows] = await lv_get_pool().query(
    "SELECT id, username, email, is_admin, create_time FROM lv_user WHERE token = ? LIMIT 1",
    [lv_token]
  );
  return lv_rows[0] || null;
}

/* 必须登录 */
async function lv_require_user(req, res, next) {
  try {
    const lv_token = lv_read_token(req);
    if (!lv_token) {
      return lv_unauthorized(res);
    }
    const lv_user = await lv_find_user_by_token(lv_token);
    if (!lv_user) {
      return lv_unauthorized(res);
    }
    req.lv_user = lv_user;
    next();
  } catch (lv_err) {
    next(lv_err);
  }
}

/* 必须是管理员 */
async function lv_require_admin(req, res, next) {
  try {
    const lv_token = lv_read_token(req);
    if (!lv_token) {
      return lv_unauthorized(res);
    }
    const lv_user = await lv_find_user_by_token(lv_token);
    if (!lv_user) {
      return lv_unauthorized(res);
    }
    if (Number(lv_user.is_admin) !== 1) {
      return lv_unauthorized(res, "需要管理员权限");
    }
    req.lv_user = lv_user;
    next();
  } catch (lv_err) {
    next(lv_err);
  }
}

module.exports = {
  lv_read_token: lv_read_token,
  lv_find_user_by_token: lv_find_user_by_token,
  lv_require_user: lv_require_user,
  lv_require_admin: lv_require_admin
};
