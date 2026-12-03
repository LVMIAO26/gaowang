/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  文件说明：非遗项目控制器（列表、详情、搜索）
*/

const { lv_get_pool } = require("../config/lv_db_config");
const { lv_ok, lv_fail } = require("../utils/lv_response");
const { lv_calc_score, lv_sort_hot } = require("../services/lv_hot_rank");
const { lv_read_token, lv_find_user_by_token } = require("../middleware/lv_auth");

const lv_list_select =
  "h.id, h.cate_id, c.cate_name, h.title, h.intro, h.cover_img, h.area, h.level, h.view_count, " +
  "(SELECT COUNT(*) FROM lv_collect lc WHERE lc.heritage_id = h.id) AS collect_num, h.create_time";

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
  const lv_item = {
    id: lv_row.id,
    cate_id: lv_row.cate_id,
    cate_name: lv_row.cate_name || "",
    title: lv_row.title,
    intro: lv_row.intro || "",
    cover_img: lv_row.cover_img || "",
    area: lv_row.area || "",
    level: lv_row.level || "",
    view_count: Number(lv_row.view_count) || 0,
    collect_num: Number(lv_row.collect_num) || 0,
    create_time: lv_row.create_time,
    score: 0
  };
  lv_item.score = lv_calc_score(lv_item.view_count, lv_item.collect_num, lv_item.level);
  return lv_item;
}

/* craft_step 兼容字符串/数组，统一返回数组 */
function lv_parse_craft_step(lv_val) {
  if (Array.isArray(lv_val)) {
    return lv_val;
  }
  if (typeof lv_val === "string" && lv_val.trim()) {
    try {
      const lv_parsed = JSON.parse(lv_val);
      return Array.isArray(lv_parsed) ? lv_parsed : [];
    } catch (lv_err) {
      return [];
    }
  }
  return [];
}

/**
 * GET /api/lv_heritage/list?page=1&size=12&cate_id=&sort=hot|new
 */
async function lv_heritage_list(req, res, next) {
  try {
    const lv_query = req.query || {};
    const lv_page_info = lv_parse_page(lv_query);
    const lv_page = lv_page_info.page;
    const lv_size = lv_page_info.size;
    const lv_sort = String(lv_query.sort || "new").trim() === "hot" ? "hot" : "new";
    const lv_cate_id = lv_query.cate_id === undefined || lv_query.cate_id === "" ? null : lv_parse_int(lv_query.cate_id);

    if (lv_query.cate_id !== undefined && lv_query.cate_id !== "" && lv_cate_id === null) {
      return lv_fail(res, 2, "参数不合法");
    }

    const lv_where = [];
    const lv_params = [];
    if (lv_cate_id) {
      lv_where.push("h.cate_id = ?");
      lv_params.push(lv_cate_id);
    }
    const lv_where_sql = lv_where.length ? " WHERE " + lv_where.join(" AND ") : "";

    if (lv_sort === "new") {
      const [lv_count_rows] = await lv_get_pool().query(
        "SELECT COUNT(*) AS total FROM lv_heritage h" + lv_where_sql,
        lv_params
      );
      const lv_total = Number(lv_count_rows[0].total) || 0;
      const lv_offset = (lv_page - 1) * lv_size;

      const [lv_rows] = await lv_get_pool().query(
        "SELECT " + lv_list_select +
          " FROM lv_heritage h LEFT JOIN lv_category c ON c.id = h.cate_id" +
          lv_where_sql +
          " ORDER BY h.create_time DESC, h.id DESC LIMIT ? OFFSET ?",
        lv_params.concat([lv_size, lv_offset])
      );

      return lv_ok(
        res,
        { list: lv_rows.map(lv_map_list_row), total: lv_total, page: lv_page, size: lv_size },
        "获取项目列表成功"
      );
    }

    /* 热度排序：先取全部符合条件的数据，计算得分后在内存分页 */
    const [lv_all_rows] = await lv_get_pool().query(
      "SELECT " + lv_list_select +
        " FROM lv_heritage h LEFT JOIN lv_category c ON c.id = h.cate_id" +
        lv_where_sql,
      lv_params
    );
    const lv_sorted = lv_sort_hot(lv_all_rows.map(lv_map_list_row));
    const lv_total = lv_sorted.length;
    const lv_offset = (lv_page - 1) * lv_size;

    return lv_ok(
      res,
      {
        list: lv_sorted.slice(lv_offset, lv_offset + lv_size),
        total: lv_total,
        page: lv_page,
        size: lv_size
      },
      "获取项目列表成功"
    );
  } catch (lv_err) {
    next(lv_err);
  }
}

/**
 * GET /api/lv_heritage/detail?id=1
 */
async function lv_heritage_detail(req, res, next) {
  try {
    const lv_id = lv_parse_int((req.query || {}).id);
    if (!lv_id) {
      return lv_fail(res, 2, "参数不合法");
    }

    const lv_pool = lv_get_pool();
    const [lv_rows] = await lv_pool.query(
      "SELECT h.id, h.cate_id, c.cate_name, h.title, h.intro, h.content, h.craft_step, " +
        "h.cover_img, h.area, h.level, h.view_count, " +
        "(SELECT COUNT(*) FROM lv_collect lc WHERE lc.heritage_id = h.id) AS collect_num, h.create_time " +
        "FROM lv_heritage h LEFT JOIN lv_category c ON c.id = h.cate_id WHERE h.id = ? LIMIT 1",
      [lv_id]
    );

    if (!lv_rows.length) {
      return lv_fail(res, 1, "非遗项目不存在");
    }

    const lv_row = lv_rows[0];

    /* 浏览量 +1，并写入浏览日志 */
    await lv_pool.query("UPDATE lv_heritage SET view_count = view_count + 1 WHERE id = ?", [lv_id]);
    await lv_pool.query("INSERT INTO lv_view_log (heritage_id, view_time) VALUES (?, NOW())", [lv_id]);

    /* 可选 token，判断当前用户是否已收藏 */
    let lv_collected = false;
    try {
      const lv_token = lv_read_token(req);
      const lv_user = await lv_find_user_by_token(lv_token);
      if (lv_user) {
        const [lv_collect_rows] = await lv_pool.query(
          "SELECT id FROM lv_collect WHERE user_id = ? AND heritage_id = ? LIMIT 1",
          [lv_user.id, lv_id]
        );
        lv_collected = lv_collect_rows.length > 0;
      }
    } catch (lv_token_err) {
      console.error("[lv_heritage] 校验收藏状态失败：", lv_token_err.message);
    }

    const [lv_master_rows] = await lv_pool.query(
      "SELECT id, name, avatar, intro, honor FROM lv_master WHERE heritage_id = ? ORDER BY id ASC",
      [lv_id]
    );

    /* 相关推荐：同分类优先，不足 4 条时用其他分类按浏览量补齐 */
    const [lv_same_rows] = await lv_pool.query(
      "SELECT " + lv_list_select +
        " FROM lv_heritage h LEFT JOIN lv_category c ON c.id = h.cate_id " +
        "WHERE h.cate_id = ? AND h.id <> ? ORDER BY h.view_count DESC, h.id DESC LIMIT 4",
      [lv_row.cate_id, lv_id]
    );

    let lv_related_rows = lv_same_rows;
    if (lv_related_rows.length < 4) {
      const lv_exclude_ids = [lv_id].concat(
        lv_related_rows.map(function (lv_item) {
          return lv_item.id;
        })
      );
      const lv_placeholders = lv_exclude_ids.map(function () {
        return "?";
      }).join(", ");
      const [lv_more_rows] = await lv_pool.query(
        "SELECT " + lv_list_select +
          " FROM lv_heritage h LEFT JOIN lv_category c ON c.id = h.cate_id " +
          "WHERE h.id NOT IN (" + lv_placeholders + ") ORDER BY h.view_count DESC, h.id DESC LIMIT ?",
        lv_exclude_ids.concat([4 - lv_related_rows.length])
      );
      lv_related_rows = lv_related_rows.concat(lv_more_rows);
    }

    const lv_detail = {
      id: lv_row.id,
      cate_id: lv_row.cate_id,
      cate_name: lv_row.cate_name || "",
      title: lv_row.title,
      intro: lv_row.intro || "",
      content: lv_row.content || "",
      craft_step: lv_parse_craft_step(lv_row.craft_step),
      cover_img: lv_row.cover_img || "",
      area: lv_row.area || "",
      level: lv_row.level || "",
      view_count: (Number(lv_row.view_count) || 0) + 1,
      collect_num: Number(lv_row.collect_num) || 0,
      collected: lv_collected,
      create_time: lv_row.create_time
    };

    return lv_ok(
      res,
      {
        detail: lv_detail,
        masters: lv_master_rows,
        related: lv_related_rows.map(lv_map_list_row)
      },
      "获取项目详情成功"
    );
  } catch (lv_err) {
    next(lv_err);
  }
}

/**
 * GET /api/lv_heritage/search?kw=绣&page=1&size=8
 */
async function lv_heritage_search(req, res, next) {
  try {
    const lv_query = req.query || {};
    const lv_kw = lv_query.kw === undefined || lv_query.kw === null ? "" : String(lv_query.kw).trim();
    if (!lv_kw) {
      return lv_fail(res, 2, "请输入搜索关键词");
    }

    const lv_page_info = lv_parse_page(lv_query);
    const lv_page = lv_page_info.page;
    const lv_size = lv_page_info.size;
    const lv_like = "%" + lv_kw + "%";
    const lv_params = [lv_like, lv_like, lv_like];

    const [lv_count_rows] = await lv_get_pool().query(
      "SELECT COUNT(*) AS total FROM lv_heritage h WHERE h.title LIKE ? OR h.intro LIKE ? OR h.area LIKE ?",
      lv_params
    );
    const lv_total = Number(lv_count_rows[0].total) || 0;
    const lv_offset = (lv_page - 1) * lv_size;

    const [lv_rows] = await lv_get_pool().query(
      "SELECT " + lv_list_select +
        " FROM lv_heritage h LEFT JOIN lv_category c ON c.id = h.cate_id " +
        "WHERE h.title LIKE ? OR h.intro LIKE ? OR h.area LIKE ? " +
        "ORDER BY h.view_count DESC, h.id DESC LIMIT ? OFFSET ?",
      lv_params.concat([lv_size, lv_offset])
    );

    return lv_ok(
      res,
      { list: lv_rows.map(lv_map_list_row), total: lv_total, page: lv_page, size: lv_size },
      "搜索成功"
    );
  } catch (lv_err) {
    next(lv_err);
  }
}

module.exports = {
  lv_heritage_list: lv_heritage_list,
  lv_heritage_detail: lv_heritage_detail,
  lv_heritage_search: lv_heritage_search
};
