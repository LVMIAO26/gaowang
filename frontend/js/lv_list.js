/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：项目库列表脚本（分类筛选、最新/最热排序、分页、URL 状态同步、空态与加载态）
*/

(function (lv_window, lv_document) {
  "use strict";

  const lv_size = 12;
  const lv_level_class = {
    "国家级": "lv_tag--national",
    "省级": "lv_tag--province",
    "市级": "lv_tag--city"
  };

  let lv_state = {
    page: 1,
    cate_id: "",
    sort: "new",
    total: 0,
    loading: false
  };

  const lv_el = {
    grid: lv_document.getElementById("lv_list_grid"),
    empty: lv_document.getElementById("lv_list_empty"),
    pager: lv_document.getElementById("lv_list_pager"),
    total: lv_document.getElementById("lv_list_total"),
    cate: lv_document.getElementById("lv_filter_cate"),
    search: lv_document.getElementById("lv_list_search"),
    kw: lv_document.getElementById("lv_list_kw"),
    sorts: lv_document.querySelectorAll("[data-lv_sort]")
  };

  function lv_level_tag(lv_level) {
    if (!lv_level) {
      return "";
    }
    const lv_cls = lv_level_class[lv_level] || "lv_tag--city";
    return '<span class="lv_tag ' + lv_cls + '">' + lv_window.lv_escape_html(lv_level) + "</span>";
  }

  function lv_card_html(lv_item) {
    const lv_cover = lv_item.cover_img || "./images/lv_cover_01.svg";
    return (
      '<a class="lv_card_item lv_list__card" href="./detail.html?id=' + encodeURIComponent(lv_item.id) + '">' +
        '<div class="lv_card_item__cover">' +
          '<img src="' + lv_window.lv_escape_html(lv_cover) + '" alt="' + lv_window.lv_escape_html(lv_item.title) + '" loading="lazy" />' +
        "</div>" +
        '<div class="lv_card_item__body">' +
          lv_level_tag(lv_item.level) +
          '<h3 class="lv_card_item__title">' + lv_window.lv_escape_html(lv_item.title) + "</h3>" +
          '<p class="lv_list__intro">' + lv_window.lv_escape_html(lv_item.intro || "暂无简介") + "</p>" +
          '<div class="lv_list__meta_row">' +
            "<span>" + lv_window.lv_escape_html(lv_item.area || "地区待补充") + "</span>" +
            "<span>浏览 " + (Number(lv_item.view_count) || 0) + " · 收藏 " + (Number(lv_item.collect_num) || 0) + "</span>" +
          "</div>" +
        "</div>" +
      "</a>"
    );
  }

  function lv_skeleton_html(lv_count) {
    let lv_html = "";
    for (let lv_i = 0; lv_i < lv_count; lv_i++) {
      lv_html += '<div class="lv_list__skeleton" aria-hidden="true"></div>';
    }
    return lv_html;
  }

  function lv_pager_html(lv_total, lv_page) {
    const lv_info = lv_window.lv_pager(lv_total, lv_page, lv_size);
    if (lv_info.pages <= 1) {
      return "";
    }
    let lv_html = '<button type="button" data-lv_page="' + (lv_page - 1) + '"' + (lv_page <= 1 ? " disabled" : "") + ">上一页</button>";
    lv_info.list.forEach(function (lv_num) {
      lv_html +=
        '<button type="button" data-lv_page="' + lv_num + '" class="' + (lv_num === lv_page ? "lv_pagination--current" : "") + '"' +
        (lv_num === lv_page ? ' aria-current="page"' : "") + ">" + lv_num + "</button>";
    });
    lv_html += '<button type="button" data-lv_page="' + (lv_page + 1) + '"' + (lv_page >= lv_info.pages ? " disabled" : "") + ">下一页</button>";
    return lv_html;
  }

  function lv_sync_url() {
    const lv_params = [];
    if (lv_state.cate_id) {
      lv_params.push("cate_id=" + encodeURIComponent(lv_state.cate_id));
    }
    if (lv_state.page > 1) {
      lv_params.push("page=" + lv_state.page);
    }
    if (lv_state.sort !== "new") {
      lv_params.push("sort=" + lv_state.sort);
    }
    const lv_url = lv_window.location.pathname + (lv_params.length ? "?" + lv_params.join("&") : "");
    lv_window.history.replaceState(null, "", lv_url);
  }

  function lv_set_count_text(lv_text) {
    if (lv_el.total) {
      lv_el.total.innerHTML = lv_text;
    }
  }

  function lv_show_loading() {
    if (lv_el.empty) {
      lv_el.empty.hidden = true;
    }
    if (lv_el.pager) {
      lv_el.pager.innerHTML = "";
    }
    if (lv_el.grid) {
      lv_el.grid.innerHTML = lv_skeleton_html(lv_size);
    }
    lv_set_count_text("正在加载项目…");
  }

  function lv_show_error(lv_msg) {
    if (lv_el.grid) {
      lv_el.grid.innerHTML = "";
    }
    if (lv_el.pager) {
      lv_el.pager.innerHTML = "";
    }
    lv_set_count_text("项目加载失败");
    if (!lv_el.empty) {
      return;
    }
    lv_el.empty.hidden = false;
    lv_el.empty.innerHTML =
      '<p class="lv_empty__mark">✦ ✦ ✦</p>' +
      '<p class="lv_empty__title">' + lv_window.lv_escape_html(lv_msg || "加载失败") + "</p>" +
      '<p class="lv_empty__tip">请检查后端服务是否启动，稍后重试</p>' +
      '<div class="lv_list__empty_actions"><button class="lv_btn lv_btn--sm" type="button" data-lv_retry>重新加载</button></div>';
  }

  function lv_show_empty() {
    lv_set_count_text("共收录 <strong>0</strong> 个非遗项目");
    if (lv_el.pager) {
      lv_el.pager.innerHTML = "";
    }
    if (!lv_el.empty) {
      return;
    }
    lv_el.empty.hidden = false;
    lv_el.empty.innerHTML =
      '<p class="lv_empty__mark">✦ ✦ ✦</p>' +
      '<p class="lv_empty__title">当前筛选下暂无非遗项目</p>' +
      '<p class="lv_empty__tip">换个分类或排序方式，或许会有新的发现</p>' +
      '<div class="lv_list__empty_actions"><button class="lv_btn lv_btn--sm" type="button" data-lv_reset>查看全部项目</button></div>';
  }

  async function lv_load_list() {
    if (lv_state.loading) {
      return;
    }
    lv_state.loading = true;
    lv_show_loading();
    lv_sync_url();

    try {
      const lv_res = await lv_window.lv_api.get("/api/lv_heritage/list", {
        page: lv_state.page,
        size: lv_size,
        cate_id: lv_state.cate_id,
        sort: lv_state.sort
      });
      console.log("[lv_list] 项目列表接口返回：", lv_res);

      if (!lv_res || lv_res.code !== 0 || !lv_res.data) {
        throw new Error((lv_res && lv_res.msg) || "项目列表接口返回异常");
      }

      const lv_list = lv_res.data.list || [];
      const lv_total = Number(lv_res.data.total) || 0;
      lv_state.total = lv_total;

      if (!lv_list.length) {
        if (lv_el.grid) {
          lv_el.grid.innerHTML = "";
        }
        lv_show_empty();
        return;
      }

      if (lv_el.empty) {
        lv_el.empty.hidden = true;
      }
      if (lv_el.grid) {
        lv_el.grid.innerHTML = lv_list.map(lv_card_html).join("");
      }
      lv_set_count_text("共收录 <strong>" + lv_total + "</strong> 个非遗项目");
      if (lv_el.pager) {
        lv_el.pager.innerHTML = lv_pager_html(lv_total, lv_state.page);
      }
    } catch (lv_err) {
      console.error("[lv_list] 项目列表加载失败：", lv_err);
      lv_show_error(lv_err.message || "项目列表加载失败");
    } finally {
      lv_state.loading = false;
    }
  }

  async function lv_load_categories() {
    if (!lv_el.cate) {
      return;
    }
    try {
      const lv_res = await lv_window.lv_api.get("/api/lv_category/list");
      console.log("[lv_list] 分类接口返回：", lv_res);
      const lv_list = lv_res && lv_res.code === 0 && Array.isArray(lv_res.data) ? lv_res.data : [];
      lv_list.forEach(function (lv_item) {
        const lv_opt = lv_document.createElement("option");
        lv_opt.value = String(lv_item.id);
        lv_opt.textContent = lv_item.cate_name + "（" + (Number(lv_item.project_count) || 0) + "）";
        lv_el.cate.appendChild(lv_opt);
      });

      const lv_has_cate = Array.prototype.some.call(lv_el.cate.options, function (lv_opt) {
        return lv_opt.value === lv_state.cate_id;
      });
      if (!lv_has_cate) {
        lv_state.cate_id = "";
      }
      lv_el.cate.value = lv_state.cate_id;
    } catch (lv_err) {
      console.error("[lv_list] 分类加载失败，仅保留全部分类：", lv_err);
    }
  }

  function lv_change_page(lv_page) {
    const lv_next = parseInt(lv_page, 10);
    if (!lv_next || lv_next < 1 || lv_next === lv_state.page) {
      return;
    }
    lv_state.page = lv_next;
    lv_load_list();
    const lv_head = lv_document.querySelector(".lv_list__head");
    if (lv_head && lv_head.scrollIntoView) {
      lv_head.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function lv_bind_events() {
    if (lv_el.cate) {
      lv_el.cate.addEventListener("change", function () {
        lv_state.cate_id = lv_el.cate.value;
        lv_state.page = 1;
        lv_load_list();
      });
    }

    Array.prototype.forEach.call(lv_el.sorts || [], function (lv_btn) {
      lv_btn.addEventListener("click", function () {
        lv_state.sort = lv_btn.getAttribute("data-lv_sort") === "hot" ? "hot" : "new";
        lv_state.page = 1;
        Array.prototype.forEach.call(lv_el.sorts, function (lv_item) {
          lv_item.classList.toggle("lv_list__sort--active", lv_item === lv_btn);
        });
        lv_load_list();
      });
    });

    if (lv_el.search) {
      lv_el.search.addEventListener("submit", function (lv_event) {
        lv_event.preventDefault();
        const lv_kw = ((lv_el.kw && lv_el.kw.value) || "").trim();
        if (!lv_kw) {
          lv_window.lv_toast("请输入搜索关键词", "error");
          if (lv_el.kw) {
            lv_el.kw.focus();
          }
          return;
        }
        lv_window.location.href = "./search.html?kw=" + encodeURIComponent(lv_kw);
      });
    }

    if (lv_el.pager) {
      lv_el.pager.addEventListener("click", function (lv_event) {
        const lv_target = lv_event.target.closest("[data-lv_page]");
        if (lv_target && !lv_target.disabled) {
          lv_change_page(lv_target.getAttribute("data-lv_page"));
        }
      });
    }

    if (lv_el.empty) {
      lv_el.empty.addEventListener("click", function (lv_event) {
        const lv_retry = lv_event.target.closest("[data-lv_retry]");
        if (lv_retry) {
          lv_load_list();
          return;
        }
        const lv_reset = lv_event.target.closest("[data-lv_reset]");
        if (lv_reset) {
          lv_state.cate_id = "";
          lv_state.sort = "new";
          lv_state.page = 1;
          if (lv_el.cate) {
            lv_el.cate.value = "";
          }
          Array.prototype.forEach.call(lv_el.sorts || [], function (lv_item) {
            lv_item.classList.toggle("lv_list__sort--active", lv_item.getAttribute("data-lv_sort") === "new");
          });
          lv_load_list();
        }
      });
    }
  }

  function lv_init_state() {
    const lv_page = parseInt(lv_window.lv_query("page"), 10);
    lv_state.page = lv_page > 0 ? lv_page : 1;

    const lv_cate = lv_window.lv_query("cate_id");
    lv_state.cate_id = lv_cate && /^\d+$/.test(lv_cate) ? lv_cate : "";

    const lv_sort = lv_window.lv_query("sort");
    lv_state.sort = lv_sort === "hot" ? "hot" : "new";

    Array.prototype.forEach.call(lv_el.sorts || [], function (lv_item) {
      lv_item.classList.toggle("lv_list__sort--active", lv_item.getAttribute("data-lv_sort") === lv_state.sort);
    });
  }

  async function lv_init() {
    if (!lv_window.lv_api || !lv_window.lv_util) {
      console.error("[lv_list] 缺少 lv_api.js / lv_util.js 依赖");
      return;
    }
    lv_init_state();
    lv_bind_events();
    lv_show_loading();
    await lv_load_categories();
    lv_load_list();
    console.log("[lv_list] 项目库初始化完成", lv_state);
  }

  if (lv_document.readyState === "loading") {
    lv_document.addEventListener("DOMContentLoaded", lv_init);
  } else {
    lv_init();
  }
})(window, document);
