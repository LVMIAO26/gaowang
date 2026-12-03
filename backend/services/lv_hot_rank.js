/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  文件说明：非遗项目热度计算服务
*/

/* 级别权重：国家级 100 / 省级 60 / 市级 20 */
const lv_level_weight = {
  国家级: 100,
  省级: 60,
  市级: 20
};

/**
 * 热度得分 = 浏览量*0.4 + 收藏数*0.6 + 级别权重
 * @param {number} view_count 浏览量
 * @param {number} collect_num 收藏数
 * @param {string} level 级别
 */
function lv_calc_score(view_count, collect_num, level) {
  const lv_view = Number(view_count) || 0;
  const lv_collect = Number(collect_num) || 0;
  const lv_weight = lv_level_weight[level] === undefined ? 0 : lv_level_weight[level];
  return Number((lv_view * 0.4 + lv_collect * 0.6 + lv_weight).toFixed(2));
}

/**
 * 按热度降序排序（同分按 id 降序），不修改原数组
 * @param {Array} list 项目列表
 */
function lv_sort_hot(list) {
  const lv_arr = Array.isArray(list) ? list.slice() : [];
  lv_arr.sort(function (lv_a, lv_b) {
    const lv_diff = Number(lv_b.score) - Number(lv_a.score);
    if (lv_diff !== 0) {
      return lv_diff;
    }
    return Number(lv_b.id) - Number(lv_a.id);
  });
  return lv_arr;
}

module.exports = {
  lv_level_weight: lv_level_weight,
  lv_calc_score: lv_calc_score,
  lv_sort_hot: lv_sort_hot
};
