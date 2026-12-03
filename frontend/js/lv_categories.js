/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：非遗百科分类页脚本（加载分类列表、统计项目数、渲染分类卡片）
*/

(function (lv_window, lv_document) {
  "use strict";

  const lv_el = {
    grid: lv_document.getElementById("lv_cate_grid"),
    empty: lv_document.getElementById("lv_cate_empty"),
    summary: lv_document.getElementById("lv_cate_summary")
  };

  function lv_pad(lv_num) {
    return String(lv_num).padStart(2, "0");
  }

  function lv_skeleton_html(lv_count) {
    let lv_html = "";
    for (let lv_i = 0; lv_i < lv_count; lv_i++) {
      lv_html += '<div class="lv_list__skeleton" aria-hidden="true"></div>';
    }
    return lv_html;
  }

  function lv_card_html(lv_item, lv_index) {
    return (
      '<a class="lv_cate__card" href="./list.html?cate_id=' + encodeURIComponent(lv_item.id) + '">' +
        '<span class="lv_cate__index">NO.' + lv_pad(lv_index + 1) + "</span>" +
        '<h2 class="lv_cate__name">' + lv_window.lv_escape_html(lv_item.cate_name) + "</h2>" +
        '<p class="lv_cate__desc">' + lv_window.lv_escape_html(lv_item.cate_desc || "暂无介绍") + "</p>" +
        '<div class="lv_cate__foot">' +
          "<span>收录 " + (Number(lv_item.project_count) || 0) + " 个项目</span>" +
          '<span class="lv_cate__arrow">查看项目 →</span>' +
        "</div>" +
      "</a>"
    );
  }

  function lv_show_empty(lv_title, lv_tip, lv_retry) {
    if (lv_el.grid) {
      lv_el.grid.innerHTML = "";
    }
    if (!lv_el.empty) {
      return;
    }
    lv_el.empty.hidden = false;
    lv_el.empty.innerHTML =
      '<p class="lv_empty__mark">✦ ✦ ✦</p>' +
      '<p class="lv_empty__title">' + lv_window.lv_escape_html(lv_title) + "</p>" +
      '<p class="lv_empty__tip">' + lv_window.lv_escape_html(lv_tip) + "</p>" +
      (lv_retry
        ? '<div class="lv_list__empty_actions"><button class="lv_btn lv_btn--sm" type="button" data-lv_retry>重新加载</button></div>'
        : "");
  }

  async function lv_load_categories() {
    if (!lv_el.grid) {
      return;
    }
    lv_el.grid.innerHTML = lv_skeleton_html(10);
    if (lv_el.empty) {
      lv_el.empty.hidden = true;
    }
    if (lv_el.summary) {
      lv_el.summary.textContent = "正在加载分类…";
    }

    try {
      const lv_res = await lv_window.lv_api.get("/api/lv_category/list");
      console.log("[lv_categories] 分类接口返回：", lv_res);

      if (!lv_res || lv_res.code !== 0 || !Array.isArray(lv_res.data)) {
        throw new Error((lv_res && lv_res.msg) || "分类接口返回异常");
      }

      const lv_list = lv_res.data;
      if (!lv_list.length) {
        if (lv_el.summary) {
          lv_el.summary.textContent = "分类数据暂未开放";
        }
        lv_show_empty("暂无非遗分类", "请稍后再来看看", false);
        return;
      }

      let lv_total = 0;
      lv_list.forEach(function (lv_item) {
        lv_total += Number(lv_item.project_count) || 0;
      });

      if (lv_el.empty) {
        lv_el.empty.hidden = true;
      }
      lv_el.grid.innerHTML = lv_list.map(lv_card_html).join("");
      if (lv_el.summary) {
        lv_el.summary.innerHTML =
          "共 <strong>" + lv_list.length + "</strong> 个类别 · 收录 <strong>" + lv_total + "</strong> 个非遗项目";
      }
    } catch (lv_err) {
      console.error("[lv_categories] 分类加载失败：", lv_err);
      if (lv_el.summary) {
        lv_el.summary.textContent = "分类加载失败";
      }
      lv_show_empty("分类加载失败，请稍后重试", "请检查后端服务是否启动", true);
    }
  }

  function lv_init() {
    if (!lv_window.lv_api || !lv_window.lv_escape_html) {
      console.error("[lv_categories] 缺少 lv_api.js / lv_util.js 依赖");
      return;
    }
    if (lv_el.empty) {
      lv_el.empty.addEventListener("click", function (lv_event) {
        if (lv_event.target.closest("[data-lv_retry]")) {
          lv_load_categories();
        }
      });
    }
    lv_load_categories();
    console.log("[lv_categories] 非遗百科分类页初始化完成");
  }

  if (lv_document.readyState === "loading") {
    lv_document.addEventListener("DOMContentLoaded", lv_init);
  } else {
    lv_init();
  }
})(window, document);
