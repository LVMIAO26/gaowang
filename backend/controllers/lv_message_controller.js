/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
  文件说明：互动留言控制器（公开列表、登录后发布）
*/

const { lv_get_pool } = require("../config/lv_db_config");
const { lv_ok, lv_fail } = require("../utils/lv_response");

const lv_content_min = 5;
const lv_content_max = 200;

/* 解析正整数，非法返回 null */
function lv_parse_int(lv_val) {
  const lv_str = lv_val === undefined || lv_val === null ? "" : String(lv_val).trim();
  if (!/^\d+$/.test(lv_str)) {
    return null;
  }
  const lv_num = Number(lv_str);
  return lv_num > 0 ? lv_num : null;
}

/* 解析分页参数 */
function lv_parse_page(lv_query) {
  let lv_page = lv_parse_int(lv_query.page);
  let lv_size = lv_parse_int(lv_query.size);
  lv_page = lv_page || 1;
  lv_size = lv_size || 10;
  if (lv_size > 50) {
    lv_size = 50;
  }
  return { page: lv_page, size: lv_size };
}

/* 留言行统一字段 */
function lv_map_message_row(lv_row) {
  return {
    id: lv_row.id,
    nickname: lv_row.nickname,
    content: lv_row.content,
    create_time: lv_row.create_time
  };
}

/**
 * GET /api/lv_message/list?page=1&size=10
 */
async function lv_message_list(req, res, next) {
  try {
    const lv_query = req.query || {};
    const lv_page_info = lv_parse_page(lv_query);
    const lv_page = lv_page_info.page;
    const lv_size = lv_page_info.size;

    const [lv_count_rows] = await lv_get_pool().query("SELECT COUNT(*) AS total FROM lv_message");
    const lv_total = Number(lv_count_rows[0].total) || 0;
    const lv_offset = (lv_page - 1) * lv_size;

    const [lv_rows] = await lv_get_pool().query(
      "SELECT id, nickname, content, create_time FROM lv_message " +
        "ORDER BY create_time DESC, id DESC LIMIT ? OFFSET ?",
      [lv_size, lv_offset]
    );

    return lv_ok(
      res,
      { list: lv_rows.map(lv_map_message_row), total: lv_total, page: lv_page, size: lv_size },
      "获取留言列表成功"
    );
  } catch (lv_err) {
    next(lv_err);
  }
}

/**
 * POST /api/lv_message/add（需登录）
 * Body: { content }
 */
async function lv_message_add(req, res, next) {
  try {
    const lv_body = req.body || {};
    const lv_content = lv_body.content === undefined || lv_body.content === null ? "" : String(lv_body.content).trim();
    const lv_content_len = Array.from(lv_content).length;

    if (lv_content_len < lv_content_min || lv_content_len > lv_content_max) {
      return lv_fail(res, 2, "留言内容需为 5-200 字");
    }

    const lv_pool = lv_get_pool();
    const [lv_insert_result] = await lv_pool.query(
      "INSERT INTO lv_message (user_id, nickname, content) VALUES (?, ?, ?)",
      [req.lv_user.id, req.lv_user.username, lv_content]
    );

    const [lv_rows] = await lv_pool.query(
      "SELECT id, nickname, content, create_time FROM lv_message WHERE id = ? LIMIT 1",
      [lv_insert_result.insertId]
    );

    return lv_ok(res, lv_rows[0] ? lv_map_message_row(lv_rows[0]) : null, "留言成功");
  } catch (lv_err) {
    next(lv_err);
  }
}

module.exports = {
  lv_message_list: lv_message_list,
  lv_message_add: lv_message_add
};
