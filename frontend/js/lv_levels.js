/*
  姓名：【吕淼】 | 学号：【24001010930】 |
  时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：等级体系页——按级别统计本站收录的项目与传承人数量，填充卡片与对照表
*/

(function (lv_window, lv_document) {
  "use strict";

  const lv_key_map = {
    "国家级": "national",
    "省级": "province",
    "市级": "city",
    "县区级": "county"
  };

  function lv_count_by_level(lv_list) {
    const lv_result = { national: 0, province: 0, city: 0, county: 0 };
    (lv_list || []).forEach(function (lv_item) {
      const lv_key = lv_key_map[String(lv_item.level || "").trim()];
      if (lv_key) {
        lv_result[lv_key] += 1;
      }
    });
    return lv_result;
  }

  async function lv_load_counts() {
    if (!lv_window.lv_api) {
      console.warn("[lv_levels] 未加载 lv_api.js，跳过收录统计");
      return;
    }

    const lv_results = await Promise.all([
      lv_window.lv_api.get("/api/lv_heritage/list", { page: 1, size: 50, sort: "new" }),
      lv_window.lv_api.get("/api/lv_master/list", { page: 1, size: 50 })
    ]);

    const lv_fei_data = (lv_results[0] && lv_results[0].data) || {};
    const lv_master_data = (lv_results[1] && lv_results[1].data) || {};
    const lv_fei_counts = lv_count_by_level(lv_fei_data.list);
    const lv_master_counts = lv_count_by_level(lv_master_data.list);

    ["national", "province", "city", "county"].forEach(function (lv_key) {
      const lv_fei_num = lv_fei_counts[lv_key];
      const lv_master_num = lv_master_counts[lv_key];

      const lv_card = lv_document.getElementById("lv_levels_count_" + lv_key);
      if (lv_card) {
        lv_card.textContent =
          "本站收录：项目 " + lv_fei_num + " 个 · 传承人 " + lv_master_num + " 位";
      }

      const lv_td = lv_document.getElementById("lv_levels_td_" + lv_key);
      if (lv_td) {
        lv_td.textContent = "项目 " + lv_fei_num + " 个 / 传承人 " + lv_master_num + " 位";
      }
    });

    console.log("[lv_levels] 项目级别统计：", lv_fei_counts);
    console.log("[lv_levels] 传承人级别统计：", lv_master_counts);
  }

  lv_load_counts().catch(function (lv_err) {
    console.error("[lv_levels] 收录统计加载失败：", lv_err);
    lv_document
      .querySelectorAll('[id^="lv_levels_count_"], [id^="lv_levels_td_"]')
      .forEach(function (lv_el) {
        lv_el.textContent = "暂无数据";
      });
  });
})(window, document);
