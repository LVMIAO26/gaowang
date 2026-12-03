/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  文件说明：后台管理控制器（分类、项目、传承人、统计）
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

/* 解析非负整数，非法返回 null */
function lv_parse_non_negative_int(lv_val) {
  const lv_str = lv_val === undefined || lv_val === null ? "" : String(lv_val).trim();
  if (!/^\d+$/.test(lv_str)) {
    return null;
  }
  return Number(lv_str);
}

/* 解析分页参数 */
function lv_parse_page(lv_query, lv_default_size) {
  const lv_page = lv_parse_int(lv_query.page) || 1;
  let lv_size = lv_parse_int(lv_query.size) || lv_default_size || 10;
  if (lv_size > 50) {
    lv_size = 50;
  }
  return { page: lv_page, size: lv_size };
}

/* 读取并去空格 */
function lv_read_str(lv_val) {
  return lv_val === undefined || lv_val === null ? "" : String(lv_val).trim();
}

/* craft_step 统一转 JSON 字符串（前端传数组） */
function lv_normalize_craft_step(lv_val) {
  if (Array.isArray(lv_val)) {
    return JSON.stringify(lv_val);
  }
  if (typeof lv_val === "string") {
    const lv_text = lv_val.trim();
    if (!lv_text) {
      return JSON.stringify([]);
    }
    try {
      const lv_parsed = JSON.parse(lv_text);
      return JSON.stringify(Array.isArray(lv_parsed) ? lv_parsed : []);
    } catch (lv_err) {
      return JSON.stringify([]);
    }
  }
  return JSON.stringify([]);
}

/* 兼容解析 craft_step 为数组 */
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

/* 判断分类是否存在 */
async function lv_category_exists(lv_id) {
  const [lv_rows] = await lv_get_pool().query("SELECT id FROM lv_category WHERE id = ? LIMIT 1", [lv_id]);
  return lv_rows.length > 0;
}

/* 查询单条项目（后台返回结构） */
async function lv_find_heritage(lv_id) {
  const [lv_rows] = await lv_get_pool().query(
    "SELECT h.id, h.cate_id, c.cate_name, h.title, h.intro, h.content, h.craft_step, " +
      "h.cover_img, h.area, h.level, h.view_count, h.create_time " +
      "FROM lv_heritage h LEFT JOIN lv_category c ON c.id = h.cate_id WHERE h.id = ? LIMIT 1",
    [lv_id]
  );
  return lv_rows[0] || null;
}

/* ==================== 分类管理 ==================== */

async function lv_admin_category_list(req, res, next) {
  try {
    const lv_query = req.query || {};
    const lv_page_info = lv_parse_page(lv_query, 10);
    const lv_kw = lv_read_str(lv_query.kw);

    const lv_where = lv_kw ? " WHERE c.cate_name LIKE ?" : "";
    const lv_where_params = lv_kw ? ["%" + lv_kw + "%"] : [];

    const [lv_count_rows] = await lv_get_pool().query(
      "SELECT COUNT(*) AS total FROM lv_category c" + lv_where,
      lv_where_params
    );
    const lv_total = Number(lv_count_rows[0].total) || 0;

    const [lv_rows] = await lv_get_pool().query(
      "SELECT c.id, c.cate_name, c.cate_desc, c.create_time, " +
        "(SELECT COUNT(*) FROM lv_heritage h WHERE h.cate_id = c.id) AS project_count " +
        "FROM lv_category c" + lv_where + " ORDER BY c.id DESC LIMIT ? OFFSET ?",
      lv_where_params.concat([lv_page_info.size, (lv_page_info.page - 1) * lv_page_info.size])
    );

    const lv_list = lv_rows.map(function (lv_row) {
      return {
        id: lv_row.id,
        cate_name: lv_row.cate_name,
        cate_desc: lv_row.cate_desc,
        project_count: Number(lv_row.project_count) || 0,
        create_time: lv_row.create_time
      };
    });

    return lv_ok(res, { list: lv_list, total: lv_total, page: lv_page_info.page, size: lv_page_info.size }, "获取分类列表成功");
  } catch (lv_err) {
    next(lv_err);
  }
}

async function lv_admin_category_create(req, res, next) {
  try {
    const lv_body = req.body || {};
    const lv_cate_name = lv_read_str(lv_body.cate_name);
    const lv_cate_desc = lv_read_str(lv_body.cate_desc);

    if (!lv_cate_name) {
      return lv_fail(res, 2, "分类名称不能为空");
    }

    const lv_pool = lv_get_pool();
    const [lv_exist_rows] = await lv_pool.query("SELECT id FROM lv_category WHERE cate_name = ? LIMIT 1", [lv_cate_name]);
    if (lv_exist_rows.length) {
      return lv_fail(res, 1, "分类名称已存在");
    }

    let lv_result = null;
    try {
      const [lv_insert_result] = await lv_pool.query(
        "INSERT INTO lv_category (cate_name, cate_desc) VALUES (?, ?)",
        [lv_cate_name, lv_cate_desc]
      );
      lv_result = lv_insert_result;
    } catch (lv_db_err) {
      if (lv_db_err && lv_db_err.code === "ER_DUP_ENTRY") {
        return lv_fail(res, 1, "分类名称已存在");
      }
      throw lv_db_err;
    }

    return lv_ok(res, { id: lv_result.insertId, cate_name: lv_cate_name, cate_desc: lv_cate_desc }, "新增分类成功");
  } catch (lv_err) {
    next(lv_err);
  }
}

async function lv_admin_category_update(req, res, next) {
  try {
    const lv_id = lv_parse_int(req.params.id);
    if (!lv_id) {
      return lv_fail(res, 2, "参数不合法");
    }

    const lv_body = req.body || {};
    const lv_cate_name = lv_read_str(lv_body.cate_name);
    const lv_cate_desc = lv_read_str(lv_body.cate_desc);

    if (!lv_cate_name) {
      return lv_fail(res, 2, "分类名称不能为空");
    }

    const lv_pool = lv_get_pool();
    const [lv_exist_rows] = await lv_pool.query("SELECT id FROM lv_category WHERE id = ? LIMIT 1", [lv_id]);
    if (!lv_exist_rows.length) {
      return lv_fail(res, 1, "分类不存在");
    }

    const [lv_dup_rows] = await lv_pool.query(
      "SELECT id FROM lv_category WHERE cate_name = ? AND id <> ? LIMIT 1",
      [lv_cate_name, lv_id]
    );
    if (lv_dup_rows.length) {
      return lv_fail(res, 1, "分类名称已存在");
    }

    await lv_pool.query("UPDATE lv_category SET cate_name = ?, cate_desc = ? WHERE id = ?", [
      lv_cate_name,
      lv_cate_desc,
      lv_id
    ]);

    return lv_ok(res, { id: lv_id, cate_name: lv_cate_name, cate_desc: lv_cate_desc }, "修改分类成功");
  } catch (lv_err) {
    next(lv_err);
  }
}

async function lv_admin_category_delete(req, res, next) {
  try {
    const lv_id = lv_parse_int(req.params.id);
    if (!lv_id) {
      return lv_fail(res, 2, "参数不合法");
    }

    const lv_pool = lv_get_pool();
    const [lv_exist_rows] = await lv_pool.query("SELECT id FROM lv_category WHERE id = ? LIMIT 1", [lv_id]);
    if (!lv_exist_rows.length) {
      return lv_fail(res, 1, "分类不存在");
    }

    const [lv_count_rows] = await lv_pool.query("SELECT COUNT(*) AS total FROM lv_heritage WHERE cate_id = ?", [lv_id]);
    if (Number(lv_count_rows[0].total) > 0) {
      return lv_fail(res, 1, "该分类下还有非遗项目，无法删除");
    }

    await lv_pool.query("DELETE FROM lv_category WHERE id = ?", [lv_id]);

    return lv_ok(res, { id: lv_id }, "删除分类成功");
  } catch (lv_err) {
    next(lv_err);
  }
}

/* ==================== 项目管理 ==================== */

async function lv_admin_heritage_list(req, res, next) {
  try {
    const lv_query = req.query || {};
    const lv_page_info = lv_parse_page(lv_query, 10);
    const lv_kw = lv_read_str(lv_query.kw);
    const lv_cate_id = lv_query.cate_id === undefined || lv_query.cate_id === "" ? null : lv_parse_int(lv_query.cate_id);

    if (lv_query.cate_id !== undefined && lv_query.cate_id !== "" && lv_cate_id === null) {
      return lv_fail(res, 2, "参数不合法");
    }

    const lv_where = [];
    const lv_where_params = [];
    if (lv_kw) {
      lv_where.push("(h.title LIKE ? OR h.intro LIKE ? OR h.area LIKE ?)");
      lv_where_params.push("%" + lv_kw + "%", "%" + lv_kw + "%", "%" + lv_kw + "%");
    }
    if (lv_cate_id) {
      lv_where.push("h.cate_id = ?");
      lv_where_params.push(lv_cate_id);
    }
    const lv_where_sql = lv_where.length ? " WHERE " + lv_where.join(" AND ") : "";

    const [lv_count_rows] = await lv_get_pool().query(
      "SELECT COUNT(*) AS total FROM lv_heritage h" + lv_where_sql,
      lv_where_params
    );
    const lv_total = Number(lv_count_rows[0].total) || 0;

    const [lv_rows] = await lv_get_pool().query(
      "SELECT h.id, h.cate_id, c.cate_name, h.title, h.intro, h.content, h.craft_step, " +
        "h.cover_img, h.area, h.level, h.view_count, h.create_time " +
        "FROM lv_heritage h LEFT JOIN lv_category c ON c.id = h.cate_id" + lv_where_sql +
        " ORDER BY h.id DESC LIMIT ? OFFSET ?",
      lv_where_params.concat([lv_page_info.size, (lv_page_info.page - 1) * lv_page_info.size])
    );

    const lv_list = lv_rows.map(function (lv_row) {
      return {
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
        view_count: Number(lv_row.view_count) || 0,
        create_time: lv_row.create_time
      };
    });

    return lv_ok(res, { list: lv_list, total: lv_total, page: lv_page_info.page, size: lv_page_info.size }, "获取项目列表成功");
  } catch (lv_err) {
    next(lv_err);
  }
}

async function lv_admin_heritage_create(req, res, next) {
  try {
    const lv_body = req.body || {};
    const lv_cate_id = lv_parse_int(lv_body.cate_id);
    const lv_title = lv_read_str(lv_body.title);

    if (!lv_cate_id) {
      return lv_fail(res, 2, "所属分类不能为空");
    }
    if (!lv_title) {
      return lv_fail(res, 2, "项目名称不能为空");
    }
    if (!(await lv_category_exists(lv_cate_id))) {
      return lv_fail(res, 1, "所属分类不存在");
    }

    const lv_view_count = lv_body.view_count === undefined || lv_body.view_count === "" ? 0 : lv_parse_non_negative_int(lv_body.view_count);
    if (lv_view_count === null) {
      return lv_fail(res, 2, "浏览量必须为非负整数");
    }

    const [lv_result] = await lv_get_pool().query(
      "INSERT INTO lv_heritage (cate_id, title, intro, content, craft_step, cover_img, area, level, view_count) " +
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [
        lv_cate_id,
        lv_title,
        lv_read_str(lv_body.intro),
        lv_body.content === undefined || lv_body.content === null ? "" : String(lv_body.content),
        lv_normalize_craft_step(lv_body.craft_step),
        lv_read_str(lv_body.cover_img),
        lv_read_str(lv_body.area),
        lv_read_str(lv_body.level) || "国家级",
        lv_view_count
      ]
    );

    const lv_row = await lv_find_heritage(lv_result.insertId);
    if (lv_row) {
      lv_row.craft_step = lv_parse_craft_step(lv_row.craft_step);
    }

    return lv_ok(res, lv_row, "新增项目成功");
  } catch (lv_err) {
    next(lv_err);
  }
}

async function lv_admin_heritage_update(req, res, next) {
  try {
    const lv_id = lv_parse_int(req.params.id);
    if (!lv_id) {
      return lv_fail(res, 2, "参数不合法");
    }

    const lv_pool = lv_get_pool();
    const [lv_exist_rows] = await lv_pool.query("SELECT id FROM lv_heritage WHERE id = ? LIMIT 1", [lv_id]);
    if (!lv_exist_rows.length) {
      return lv_fail(res, 1, "非遗项目不存在");
    }

    const lv_body = req.body || {};
    const lv_updates = [];
    const lv_params = [];

    if (lv_body.cate_id !== undefined) {
      const lv_cate_id = lv_parse_int(lv_body.cate_id);
      if (!lv_cate_id) {
        return lv_fail(res, 2, "所属分类不能为空");
      }
      if (!(await lv_category_exists(lv_cate_id))) {
        return lv_fail(res, 1, "所属分类不存在");
      }
      lv_updates.push("cate_id = ?");
      lv_params.push(lv_cate_id);
    }
    if (lv_body.title !== undefined) {
      const lv_title = lv_read_str(lv_body.title);
      if (!lv_title) {
        return lv_fail(res, 2, "项目名称不能为空");
      }
      lv_updates.push("title = ?");
      lv_params.push(lv_title);
    }
    if (lv_body.intro !== undefined) {
      lv_updates.push("intro = ?");
      lv_params.push(lv_read_str(lv_body.intro));
    }
    if (lv_body.content !== undefined) {
      lv_updates.push("content = ?");
      lv_params.push(lv_body.content === null ? "" : String(lv_body.content));
    }
    if (lv_body.craft_step !== undefined) {
      lv_updates.push("craft_step = ?");
      lv_params.push(lv_normalize_craft_step(lv_body.craft_step));
    }
    if (lv_body.cover_img !== undefined) {
      lv_updates.push("cover_img = ?");
      lv_params.push(lv_read_str(lv_body.cover_img));
    }
    if (lv_body.area !== undefined) {
      lv_updates.push("area = ?");
      lv_params.push(lv_read_str(lv_body.area));
    }
    if (lv_body.level !== undefined) {
      lv_updates.push("level = ?");
      lv_params.push(lv_read_str(lv_body.level));
    }
    if (lv_body.view_count !== undefined) {
      const lv_view_count = lv_parse_non_negative_int(lv_body.view_count);
      if (lv_view_count === null) {
        return lv_fail(res, 2, "浏览量必须为非负整数");
      }
      lv_updates.push("view_count = ?");
      lv_params.push(lv_view_count);
    }

    if (!lv_updates.length) {
      return lv_fail(res, 2, "没有需要更新的内容");
    }

    lv_params.push(lv_id);
    await lv_pool.query("UPDATE lv_heritage SET " + lv_updates.join(", ") + " WHERE id = ?", lv_params);

    const lv_row = await lv_find_heritage(lv_id);
    if (lv_row) {
      lv_row.craft_step = lv_parse_craft_step(lv_row.craft_step);
    }

    return lv_ok(res, lv_row, "修改项目成功");
  } catch (lv_err) {
    next(lv_err);
  }
}

async function lv_admin_heritage_delete(req, res, next) {
  try {
    const lv_id = lv_parse_int(req.params.id);
    if (!lv_id) {
      return lv_fail(res, 2, "参数不合法");
    }

    const lv_pool = lv_get_pool();
    const [lv_exist_rows] = await lv_pool.query("SELECT id FROM lv_heritage WHERE id = ? LIMIT 1", [lv_id]);
    if (!lv_exist_rows.length) {
      return lv_fail(res, 1, "非遗项目不存在");
    }

    const lv_conn = await lv_pool.getConnection();
    try {
      await lv_conn.beginTransaction();
      await lv_conn.query("DELETE FROM lv_collect WHERE heritage_id = ?", [lv_id]);
      await lv_conn.query("DELETE FROM lv_master WHERE heritage_id = ?", [lv_id]);
      await lv_conn.query("DELETE FROM lv_view_log WHERE heritage_id = ?", [lv_id]);
      await lv_conn.query("DELETE FROM lv_heritage WHERE id = ?", [lv_id]);
      await lv_conn.commit();
    } catch (lv_tx_err) {
      await lv_conn.rollback();
      throw lv_tx_err;
    } finally {
      lv_conn.release();
    }

    return lv_ok(res, { id: lv_id }, "删除项目成功");
  } catch (lv_err) {
    next(lv_err);
  }
}

/* ==================== 传承人管理 ==================== */

async function lv_admin_master_list(req, res, next) {
  try {
    const lv_query = req.query || {};
    const lv_page_info = lv_parse_page(lv_query, 10);
    const lv_kw = lv_read_str(lv_query.kw);

    const lv_where = lv_kw ? " WHERE (m.name LIKE ? OR m.honor LIKE ?)" : "";
    const lv_where_params = lv_kw ? ["%" + lv_kw + "%", "%" + lv_kw + "%"] : [];

    const [lv_count_rows] = await lv_get_pool().query(
      "SELECT COUNT(*) AS total FROM lv_master m" + lv_where,
      lv_where_params
    );
    const lv_total = Number(lv_count_rows[0].total) || 0;

    const [lv_rows] = await lv_get_pool().query(
      "SELECT m.id, m.heritage_id, h.title AS heritage_title, m.name, m.avatar, m.intro, m.honor, m.create_time " +
        "FROM lv_master m LEFT JOIN lv_heritage h ON h.id = m.heritage_id" + lv_where +
        " ORDER BY m.id DESC LIMIT ? OFFSET ?",
      lv_where_params.concat([lv_page_info.size, (lv_page_info.page - 1) * lv_page_info.size])
    );

    const lv_list = lv_rows.map(function (lv_row) {
      return {
        id: lv_row.id,
        heritage_id: lv_row.heritage_id,
        heritage_title: lv_row.heritage_title || "",
        name: lv_row.name,
        avatar: lv_row.avatar || "",
        intro: lv_row.intro || "",
        honor: lv_row.honor || "",
        create_time: lv_row.create_time
      };
    });

    return lv_ok(res, { list: lv_list, total: lv_total, page: lv_page_info.page, size: lv_page_info.size }, "获取传承人列表成功");
  } catch (lv_err) {
    next(lv_err);
  }
}

/* 判断项目是否存在 */
async function lv_heritage_exists(lv_id) {
  const [lv_rows] = await lv_get_pool().query("SELECT id FROM lv_heritage WHERE id = ? LIMIT 1", [lv_id]);
  return lv_rows.length > 0;
}

/* 查询单条传承人（后台返回结构） */
async function lv_find_master(lv_id) {
  const [lv_rows] = await lv_get_pool().query(
    "SELECT m.id, m.heritage_id, h.title AS heritage_title, m.name, m.avatar, m.intro, m.honor, m.create_time " +
      "FROM lv_master m LEFT JOIN lv_heritage h ON h.id = m.heritage_id WHERE m.id = ? LIMIT 1",
    [lv_id]
  );
  return lv_rows[0] || null;
}

async function lv_admin_master_create(req, res, next) {
  try {
    const lv_body = req.body || {};
    const lv_heritage_id = lv_parse_int(lv_body.heritage_id);
    const lv_name = lv_read_str(lv_body.name);

    if (!lv_heritage_id) {
      return lv_fail(res, 2, "所属项目不能为空");
    }
    if (!lv_name) {
      return lv_fail(res, 2, "传承人姓名不能为空");
    }
    if (!(await lv_heritage_exists(lv_heritage_id))) {
      return lv_fail(res, 1, "所属项目不存在");
    }

    const [lv_result] = await lv_get_pool().query(
      "INSERT INTO lv_master (heritage_id, name, avatar, intro, honor) VALUES (?, ?, ?, ?, ?)",
      [
        lv_heritage_id,
        lv_name,
        lv_read_str(lv_body.avatar),
        lv_read_str(lv_body.intro),
        lv_read_str(lv_body.honor)
      ]
    );

    return lv_ok(res, await lv_find_master(lv_result.insertId), "新增传承人成功");
  } catch (lv_err) {
    next(lv_err);
  }
}

async function lv_admin_master_update(req, res, next) {
  try {
    const lv_id = lv_parse_int(req.params.id);
    if (!lv_id) {
      return lv_fail(res, 2, "参数不合法");
    }

    const lv_pool = lv_get_pool();
    const [lv_exist_rows] = await lv_pool.query("SELECT id FROM lv_master WHERE id = ? LIMIT 1", [lv_id]);
    if (!lv_exist_rows.length) {
      return lv_fail(res, 1, "传承人不存在");
    }

    const lv_body = req.body || {};
    const lv_updates = [];
    const lv_params = [];

    if (lv_body.heritage_id !== undefined) {
      const lv_heritage_id = lv_parse_int(lv_body.heritage_id);
      if (!lv_heritage_id) {
        return lv_fail(res, 2, "所属项目不能为空");
      }
      if (!(await lv_heritage_exists(lv_heritage_id))) {
        return lv_fail(res, 1, "所属项目不存在");
      }
      lv_updates.push("heritage_id = ?");
      lv_params.push(lv_heritage_id);
    }
    if (lv_body.name !== undefined) {
      const lv_name = lv_read_str(lv_body.name);
      if (!lv_name) {
        return lv_fail(res, 2, "传承人姓名不能为空");
      }
      lv_updates.push("name = ?");
      lv_params.push(lv_name);
    }
    if (lv_body.avatar !== undefined) {
      lv_updates.push("avatar = ?");
      lv_params.push(lv_read_str(lv_body.avatar));
    }
    if (lv_body.intro !== undefined) {
      lv_updates.push("intro = ?");
      lv_params.push(lv_read_str(lv_body.intro));
    }
    if (lv_body.honor !== undefined) {
      lv_updates.push("honor = ?");
      lv_params.push(lv_read_str(lv_body.honor));
    }

    if (!lv_updates.length) {
      return lv_fail(res, 2, "没有需要更新的内容");
    }

    lv_params.push(lv_id);
    await lv_pool.query("UPDATE lv_master SET " + lv_updates.join(", ") + " WHERE id = ?", lv_params);

    return lv_ok(res, await lv_find_master(lv_id), "修改传承人成功");
  } catch (lv_err) {
    next(lv_err);
  }
}

async function lv_admin_master_delete(req, res, next) {
  try {
    const lv_id = lv_parse_int(req.params.id);
    if (!lv_id) {
      return lv_fail(res, 2, "参数不合法");
    }

    const lv_pool = lv_get_pool();
    const [lv_exist_rows] = await lv_pool.query("SELECT id FROM lv_master WHERE id = ? LIMIT 1", [lv_id]);
    if (!lv_exist_rows.length) {
      return lv_fail(res, 1, "传承人不存在");
    }

    await lv_pool.query("DELETE FROM lv_master WHERE id = ?", [lv_id]);

    return lv_ok(res, { id: lv_id }, "删除传承人成功");
  } catch (lv_err) {
    next(lv_err);
  }
}

/* ==================== 数据统计 ==================== */

async function lv_admin_stat(req, res, next) {
  try {
    const lv_pool = lv_get_pool();

    const [lv_category_rows] = await lv_pool.query(
      "SELECT c.cate_name AS name, COUNT(h.id) AS value " +
        "FROM lv_category c LEFT JOIN lv_heritage h ON h.cate_id = c.id " +
        "GROUP BY c.id, c.cate_name ORDER BY c.id ASC"
    );
    const lv_category_stat = lv_category_rows.map(function (lv_row) {
      return { name: lv_row.name, value: Number(lv_row.value) || 0 };
    });

    const [lv_view_rows] = await lv_pool.query(
      "WITH RECURSIVE lv_days AS (" +
        "SELECT DATE_SUB(CURDATE(), INTERVAL 6 DAY) AS lv_dt " +
        "UNION ALL SELECT DATE_ADD(lv_dt, INTERVAL 1 DAY) FROM lv_days WHERE lv_dt < CURDATE()" +
        ") SELECT DATE_FORMAT(lv_dt, '%Y-%m-%d') AS lv_date, " +
        "(SELECT COUNT(*) FROM lv_view_log v WHERE DATE(v.view_time) = lv_dt) AS lv_count " +
        "FROM lv_days ORDER BY lv_dt ASC"
    );
    const lv_view_stat = lv_view_rows.map(function (lv_row) {
      return { date: lv_row.lv_date, count: Number(lv_row.lv_count) || 0 };
    });

    const [lv_total_rows] = await lv_pool.query(
      "SELECT (SELECT COUNT(*) FROM lv_heritage) AS heritage, " +
        "(SELECT COUNT(*) FROM lv_master) AS master, " +
        "(SELECT COUNT(*) FROM lv_user) AS `user`, " +
        "(SELECT COUNT(*) FROM lv_collect) AS collect"
    );
    const lv_total_row = lv_total_rows[0] || {};

    return lv_ok(
      res,
      {
        category_stat: lv_category_stat,
        view_stat: lv_view_stat,
        total: {
          heritage: Number(lv_total_row.heritage) || 0,
          master: Number(lv_total_row.master) || 0,
          user: Number(lv_total_row.user) || 0,
          collect: Number(lv_total_row.collect) || 0
        }
      },
      "获取统计数据成功"
    );
  } catch (lv_err) {
    next(lv_err);
  }
}

module.exports = {
  lv_admin_category_list: lv_admin_category_list,
  lv_admin_category_create: lv_admin_category_create,
  lv_admin_category_update: lv_admin_category_update,
  lv_admin_category_delete: lv_admin_category_delete,
  lv_admin_heritage_list: lv_admin_heritage_list,
  lv_admin_heritage_create: lv_admin_heritage_create,
  lv_admin_heritage_update: lv_admin_heritage_update,
  lv_admin_heritage_delete: lv_admin_heritage_delete,
  lv_admin_master_list: lv_admin_master_list,
  lv_admin_master_create: lv_admin_master_create,
  lv_admin_master_update: lv_admin_master_update,
  lv_admin_master_delete: lv_admin_master_delete,
  lv_admin_stat: lv_admin_stat
};
