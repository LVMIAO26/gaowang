/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  文件说明：收藏控制器（收藏/取消收藏、收藏列表）
*/

const { lv_get_pool } = require("../config/lv_db_config");
const { lv_ok, lv_fail } = require("../utils/lv_response");

/* 解析正整数，非法返回 null */
function lv_parse_int(lv_val) {
  const lv_str = lv_val === undefined || lv_val === null ? "" : String(lv_val).trim();
  if (!/^\d+$/.test(lv_str)) {
    return null;
  }
  const lv_num = Number(lv_str);
  return lv_num > 0 ? lv_num : null;
}

/**
 * POST /api/lv_collect/toggle（需登录）
 */
async function lv_collect_toggle(req, res, next) {
  try {
    const lv_body = req.body || {};
    const lv_heritage_id = lv_parse_int(lv_body.heritage_id);
    if (!lv_heritage_id) {
      return lv_fail(res, 2, "参数不合法");
    }

    const lv_pool = lv_get_pool();
    const [lv_heritage_rows] = await lv_pool.query("SELECT id FROM lv_heritage WHERE id = ? LIMIT 1", [lv_heritage_id]);
    if (!lv_heritage_rows.length) {
      return lv_fail(res, 1, "非遗项目不存在");
    }

    const [lv_exist_rows] = await lv_pool.query(
      "SELECT id FROM lv_collect WHERE user_id = ? AND heritage_id = ? LIMIT 1",
      [req.lv_user.id, lv_heritage_id]
    );

    let lv_collected = false;
    if (lv_exist_rows.length) {
      await lv_pool.query("DELETE FROM lv_collect WHERE id = ?", [lv_exist_rows[0].id]);
      lv_collected = false;
    } else {
      await lv_pool.query("INSERT INTO lv_collect (user_id, heritage_id) VALUES (?, ?)", [
        req.lv_user.id,
        lv_heritage_id
      ]);
      lv_collected = true;
    }

    const [lv_count_rows] = await lv_pool.query(
      "SELECT COUNT(*) AS collect_num FROM lv_collect WHERE heritage_id = ?",
      [lv_heritage_id]
    );

    return lv_ok(
      res,
      { collected: lv_collected, collect_num: Number(lv_count_rows[0].collect_num) || 0 },
      lv_collected ? "收藏成功" : "已取消收藏"
    );
  } catch (lv_err) {
    next(lv_err);
  }
}

/**
 * GET /api/lv_collect/list?page=1&size=8（需登录）
 */
async function lv_collect_list(req, res, next) {
  try {
    const lv_query = req.query || {};
    let lv_page = lv_parse_int(lv_query.page) || 1;
    let lv_size = lv_parse_int(lv_query.size) || 8;
    if (lv_size > 50) {
      lv_size = 50;
    }
    const lv_offset = (lv_page - 1) * lv_size;

    const lv_pool = lv_get_pool();
    const [lv_count_rows] = await lv_pool.query(
      "SELECT COUNT(*) AS total FROM lv_collect WHERE user_id = ?",
      [req.lv_user.id]
    );
    const lv_total = Number(lv_count_rows[0].total) || 0;

    const [lv_rows] = await lv_pool.query(
      "SELECT c.id, c.heritage_id, h.title, h.cover_img, h.area, h.level, h.create_time, c.create_time AS collect_time " +
        "FROM lv_collect c LEFT JOIN lv_heritage h ON h.id = c.heritage_id " +
        "WHERE c.user_id = ? ORDER BY c.create_time DESC, c.id DESC LIMIT ? OFFSET ?",
      [req.lv_user.id, lv_size, lv_offset]
    );

    const lv_list = lv_rows.map(function (lv_row) {
      return {
        id: lv_row.id,
        heritage_id: lv_row.heritage_id,
        title: lv_row.title || "",
        cover_img: lv_row.cover_img || "",
        area: lv_row.area || "",
        level: lv_row.level || "",
        create_time: lv_row.create_time,
        collect_time: lv_row.collect_time
      };
    });

    return lv_ok(
      res,
      { list: lv_list, total: lv_total, page: lv_page, size: lv_size },
      "获取收藏列表成功"
    );
  } catch (lv_err) {
    next(lv_err);
  }
}

module.exports = {
  lv_collect_toggle: lv_collect_toggle,
  lv_collect_list: lv_collect_list
};
