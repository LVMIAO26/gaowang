/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  文件说明：非遗分类控制器（前台分类列表）
*/

const { lv_get_pool } = require("../config/lv_db_config");
const { lv_ok, lv_fail } = require("../utils/lv_response");

/**
 * GET /api/lv_category/list
 * 返回全部分类，并统计每个分类下的非遗项目数
 */
async function lv_category_list(req, res, next) {
  try {
    const [lv_rows] = await lv_get_pool().query(
      "SELECT c.id, c.cate_name, c.cate_desc, COUNT(h.id) AS project_count " +
        "FROM lv_category c LEFT JOIN lv_heritage h ON h.cate_id = c.id " +
        "GROUP BY c.id, c.cate_name, c.cate_desc ORDER BY c.id ASC"
    );

    const lv_list = lv_rows.map(function (lv_row) {
      return {
        id: lv_row.id,
        cate_name: lv_row.cate_name,
        cate_desc: lv_row.cate_desc,
        project_count: Number(lv_row.project_count) || 0
      };
    });

    return lv_ok(res, lv_list, "获取分类列表成功");
  } catch (lv_err) {
    next(lv_err);
  }
}

module.exports = {
  lv_category_list: lv_category_list
};
