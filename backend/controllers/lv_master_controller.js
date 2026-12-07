/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
  文件说明：传承人前台控制器（列表、详情）
*/

const { lv_get_pool } = require("../config/lv_db_config");
const { lv_ok, lv_fail } = require("../utils/lv_response");

const lv_list_select =
  "m.id, m.name, m.avatar, m.intro, m.honor, m.heritage_id, " +
  "h.title AS heritage_title, h.area, h.level";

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
  lv_size = lv_size || 12;
  if (lv_size > 50) {
    lv_size = 50;
  }
  return { page: lv_page, size: lv_size };
}

/* 列表行统一字段 */
function lv_map_list_row(lv_row) {
  return {
    id: lv_row.id,
    name: lv_row.name,
    avatar: lv_row.avatar || "",
    intro: lv_row.intro || "",
    honor: lv_row.honor || "",
    heritage_id: lv_row.heritage_id,
    heritage_title: lv_row.heritage_title || "",
    area: lv_row.area || "",
    level: lv_row.level || ""
  };
}

/**
 * GET /api/lv_master/list?page=1&size=12&kw=
 */
async function lv_master_list(req, res, next) {
  try {
    const lv_query = req.query || {};
    const lv_page_info = lv_parse_page(lv_query);
    const lv_page = lv_page_info.page;
    const lv_size = lv_page_info.size;
    const lv_kw = lv_query.kw === undefined || lv_query.kw === null ? "" : String(lv_query.kw).trim();

    const lv_where = lv_kw ? " WHERE (m.name LIKE ? OR h.title LIKE ?)" : "";
    const lv_where_params = lv_kw ? ["%" + lv_kw + "%", "%" + lv_kw + "%"] : [];

    const [lv_count_rows] = await lv_get_pool().query(
      "SELECT COUNT(*) AS total FROM lv_master m LEFT JOIN lv_heritage h ON h.id = m.heritage_id" + lv_where,
      lv_where_params
    );
    const lv_total = Number(lv_count_rows[0].total) || 0;
    const lv_offset = (lv_page - 1) * lv_size;

    const [lv_rows] = await lv_get_pool().query(
      "SELECT " + lv_list_select +
        " FROM lv_master m LEFT JOIN lv_heritage h ON h.id = m.heritage_id" + lv_where +
        " ORDER BY m.id ASC LIMIT ? OFFSET ?",
      lv_where_params.concat([lv_size, lv_offset])
    );

    return lv_ok(
      res,
      { list: lv_rows.map(lv_map_list_row), total: lv_total, page: lv_page, size: lv_size },
      "获取传承人列表成功"
    );
  } catch (lv_err) {
    next(lv_err);
  }
}

/**
 * GET /api/lv_master/detail?id=1
 */
async function lv_master_detail(req, res, next) {
  try {
    const lv_id = lv_parse_int((req.query || {}).id);
    if (!lv_id) {
      return lv_fail(res, 2, "参数不合法");
    }

    const lv_pool = lv_get_pool();
    const [lv_rows] = await lv_pool.query(
      "SELECT m.id, m.name, m.avatar, m.intro, m.honor, m.create_time, " +
        "h.id AS h_id, h.title AS h_title, h.intro AS h_intro, h.cover_img, h.area, h.level, " +
        "h.view_count, h.cate_id " +
        "FROM lv_master m LEFT JOIN lv_heritage h ON h.id = m.heritage_id WHERE m.id = ? LIMIT 1",
      [lv_id]
    );

    if (!lv_rows.length) {
      return lv_fail(res, 1, "传承人不存在");
    }

    const lv_row = lv_rows[0];
    const lv_cate_id = lv_row.cate_id === null || lv_row.cate_id === undefined ? null : lv_row.cate_id;

    /* 同分类的其他传承人优先，最多 4 条 */
    let lv_other_rows = [];
    if (lv_cate_id !== null) {
      const [lv_same_rows] = await lv_pool.query(
        "SELECT " + lv_list_select +
          " FROM lv_master m LEFT JOIN lv_heritage h ON h.id = m.heritage_id " +
          "WHERE h.cate_id = ? AND m.id <> ? ORDER BY m.id ASC LIMIT 4",
        [lv_cate_id, lv_id]
      );
      lv_other_rows = lv_same_rows;
    }

    /* 不足 4 条时用其他传承人按 id 升序补齐 */
    if (lv_other_rows.length < 4) {
      const lv_exclude_ids = [lv_id].concat(
        lv_other_rows.map(function (lv_item) {
          return lv_item.id;
        })
      );
      const lv_placeholders = lv_exclude_ids.map(function () {
        return "?";
      }).join(", ");
      const [lv_fill_rows] = await lv_pool.query(
        "SELECT " + lv_list_select +
          " FROM lv_master m LEFT JOIN lv_heritage h ON h.id = m.heritage_id " +
          "WHERE m.id NOT IN (" + lv_placeholders + ") ORDER BY m.id ASC LIMIT ?",
        lv_exclude_ids.concat([4 - lv_other_rows.length])
      );
      lv_other_rows = lv_other_rows.concat(lv_fill_rows);
    }

    return lv_ok(
      res,
      {
        master: {
          id: lv_row.id,
          name: lv_row.name,
          avatar: lv_row.avatar || "",
          intro: lv_row.intro || "",
          honor: lv_row.honor || "",
          create_time: lv_row.create_time
        },
        heritage: {
          id: lv_row.h_id,
          title: lv_row.h_title || "",
          intro: lv_row.h_intro || "",
          cover_img: lv_row.cover_img || "",
          area: lv_row.area || "",
          level: lv_row.level || "",
          view_count: Number(lv_row.view_count) || 0,
          cate_id: lv_cate_id
        },
        others: lv_other_rows.map(lv_map_list_row)
      },
      "获取传承人详情成功"
    );
  } catch (lv_err) {
    next(lv_err);
  }
}

module.exports = {
  lv_master_list: lv_master_list,
  lv_master_detail: lv_master_detail
};
