/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：搜索结果页脚本（关键词搜索、搜索历史 localStorage、热门推荐、分页与 URL 同步）
*/

(function (lv_window, lv_document) {
  "use strict";

  const lv_size = 8;
  const lv_history_key = "lv_search_history";
  const lv_history_max = 8;
  const lv_level_class = {
    "国家级": "lv_tag--national",
    "省级": "lv_tag--province",
    "市级": "lv_tag--city"
  };

  const lv_state = {
    kw: "",
    page: 1,
    total: 0,
    loading: false
  };

  const lv_el = {
    form: lv_document.getElementById("lv_search_form"),
    input: lv_document.getElementById("lv_search_kw"),
    history_box: lv_document.getElementById("lv_search_history_box"),
    history_list: lv_document.getElementById("lv_search_history_list"),
    clear: lv_document.getElementById("lv_search_clear"),
    summary: lv_document.getElementById("lv_search_summary"),
    grid: lv_document.getElementById("lv_search_grid"),
    empty: lv_document.getElementById("lv_search_empty"),
    hot: lv_document.getElementById("lv_search_hot"),
    hot_grid: lv_document.getElementById("lv_search_hot_grid"),
    pager: lv_document.getElementById("lv_search_pager")
  };

  /* ---------- 搜索历史 ---------- */
  function lv_read_history() {
    try {
      const lv_raw = lv_window.localStorage.getItem(lv_history_key);
      const lv_parsed = lv_raw ? JSON.parse(lv_raw) : [];
      return Array.isArray(lv_parsed)
        ? lv_parsed.filter(function (lv_item) {
            return typeof lv_item === "string" && lv_item.trim();
          })
        : [];
    } catch (lv_err) {
      console.error("[lv_search] 搜索历史解析失败：", lv_err);
      return [];
    }
  }

  function lv_write_history(lv_list) {
    try {
      lv_window.localStorage.setItem(lv_history_key, JSON.stringify(lv_list));
    } catch (lv_err) {
      console.error("[lv_search] 搜索历史写入失败：", lv_err);
    }
  }

  function lv_add_history(lv_kw) {
    const lv_word = String(lv_kw || "").trim();
    if (!lv_word) {
      return;
    }
    const lv_list = lv_read_history().filter(function (lv_item) {
      return lv_item !== lv_word;
    });
    lv_list.unshift(lv_word);
    lv_write_history(lv_list.slice(0, lv_history_max));
  }

  function lv_render_history() {
    if (!lv_el.history_box || !lv_el.history_list) {
      return;
    }
    const lv_list = lv_read_history();
    lv_el.history_list.innerHTML = "";
    if (!lv_list.length) {
      lv_el.history_box.hidden = true;
      return;
    }
    lv_el.history_box.hidden = false;
    lv_list.forEach(function (lv_word) {
      const lv_btn = lv_document.createElement("button");
      lv_btn.type = "button";
      lv_btn.className = "lv_search__history_pill";
      lv_btn.textContent = lv_word;
      lv_btn.setAttribute("data-lv_history", lv_word);
      lv_el.history_list.appendChild(lv_btn);
    });
  }

  /* ---------- 卡片 ---------- */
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

  /* ---------- URL ---------- */
  function lv_sync_url() {
    const lv_params = [];
    if (lv_state.kw) {
      lv_params.push("kw=" + encodeURIComponent(lv_state.kw));
    }
    if (lv_state.page > 1) {
      lv_params.push("page=" + lv_state.page);
    }
    const lv_url = lv_window.location.pathname + (lv_params.length ? "?" + lv_params.join("&") : "");
    lv_window.history.replaceState(null, "", lv_url);
  }

  /* ---------- 状态渲染 ---------- */
  function lv_hide_all_blocks() {
    if (lv_el.empty) {
      lv_el.empty.hidden = true;
    }
    if (lv_el.hot) {
      lv_el.hot.hidden = true;
    }
  }

  function lv_show_loading() {
    lv_hide_all_blocks();
    if (lv_el.grid) {
      lv_el.grid.innerHTML = lv_skeleton_html(lv_size);
    }
    if (lv_el.pager) {
      lv_el.pager.innerHTML = "";
    }
    if (lv_el.summary) {
      lv_el.summary.innerHTML = '正在搜索 “<strong>' + lv_window.lv_escape_html(lv_state.kw) + "</strong>”…";
    }
  }

  function lv_show_error(lv_msg) {
    if (lv_el.grid) {
      lv_el.grid.innerHTML = "";
    }
    if (lv_el.pager) {
      lv_el.pager.innerHTML = "";
    }
    if (lv_el.summary) {
      lv_el.summary.textContent = "搜索失败";
    }
    if (!lv_el.empty) {
      return;
    }
    lv_el.empty.hidden = false;
    lv_el.empty.innerHTML =
      '<p class="lv_empty__mark">✦ ✦ ✦</p>' +
      '<p class="lv_empty__title">' + lv_window.lv_escape_html(lv_msg || "搜索失败") + "</p>" +
      '<p class="lv_empty__tip">请检查后端服务是否启动，稍后重试</p>' +
      '<div class="lv_list__empty_actions"><button class="lv_btn lv_btn--sm" type="button" data-lv_retry>重新搜索</button></div>';
  }

  function lv_show_empty() {
    if (lv_el.grid) {
      lv_el.grid.innerHTML = "";
    }
    if (lv_el.pager) {
      lv_el.pager.innerHTML = "";
    }
    if (lv_el.summary) {
      lv_el.summary.innerHTML =
        "共找到 <strong>0</strong> 个与 “<strong>" + lv_window.lv_escape_html(lv_state.kw) + "</strong>” 相关的非遗项目";
    }
    if (!lv_el.empty) {
      return;
    }
    lv_el.empty.hidden = false;
    lv_el.empty.innerHTML =
      '<p class="lv_empty__mark">✦ ✦ ✦</p>' +
      '<p class="lv_empty__title">未找到与 “' + lv_window.lv_escape_html(lv_state.kw) + '” 相关的非遗项目</p>' +
      '<p class="lv_empty__tip">试试更换关键词，或浏览全部非遗项目</p>' +
      '<div class="lv_list__empty_actions"><a class="lv_btn lv_btn--sm" href="./list.html">查看全部项目</a></div>';
  }

  /* ---------- 搜索 ---------- */
  async function lv_load_search() {
    if (!lv_state.kw) {
      return;
    }
    if (lv_state.loading) {
      return;
    }
    lv_state.loading = true;
    lv_show_loading();
    lv_sync_url();

    try {
      const lv_res = await lv_window.lv_api.get("/api/lv_heritage/search", {
        kw: lv_state.kw,
        page: lv_state.page,
        size: lv_size
      });
      console.log("[lv_search] 搜索接口返回：", lv_res);

      if (!lv_res || lv_res.code !== 0 || !lv_res.data) {
        throw new Error((lv_res && lv_res.msg) || "搜索接口返回异常");
      }

      const lv_list = lv_res.data.list || [];
      const lv_total = Number(lv_res.data.total) || 0;
      lv_state.total = lv_total;

      if (!lv_list.length) {
        lv_show_empty();
        return;
      }

      if (lv_el.empty) {
        lv_el.empty.hidden = true;
      }
      if (lv_el.grid) {
        lv_el.grid.innerHTML = lv_list.map(lv_card_html).join("");
      }
      if (lv_el.summary) {
        lv_el.summary.innerHTML =
          "共找到 <strong>" + lv_total + "</strong> 个与 “<strong>" + lv_window.lv_escape_html(lv_state.kw) + "</strong>” 相关的非遗项目";
      }
      if (lv_el.pager) {
        lv_el.pager.innerHTML = lv_pager_html(lv_total, lv_state.page);
      }
      if (lv_window.lv_set_page_title) {
        lv_window.lv_set_page_title("搜索：" + lv_state.kw);
      }
    } catch (lv_err) {
      console.error("[lv_search] 搜索失败：", lv_err);
      lv_show_error(lv_err.message || "搜索失败");
    } finally {
      lv_state.loading = false;
    }
  }

  /* ---------- 无关键词时的热门推荐 ---------- */
  async function lv_load_hot() {
    if (!lv_el.hot || !lv_el.hot_grid) {
      return;
    }
    lv_el.hot.hidden = false;
    lv_el.hot_grid.innerHTML = lv_skeleton_html(6);
    try {
      const lv_res = await lv_window.lv_api.get("/api/lv_heritage/list", { page: 1, size: 6, sort: "hot" });
      console.log("[lv_search] 热门推荐接口返回：", lv_res);
      const lv_list = lv_res && lv_res.code === 0 && lv_res.data ? lv_res.data.list || [] : [];
      lv_el.hot_grid.innerHTML = lv_list.length
        ? lv_list.map(lv_card_html).join("")
        : '<p class="lv_search__history_hint">暂无热门推荐，先去项目库逛逛吧</p>';
    } catch (lv_err) {
      console.error("[lv_search] 热门推荐加载失败：", lv_err);
      lv_el.hot_grid.innerHTML = '<p class="lv_search__history_hint">热门推荐加载失败，请稍后重试</p>';
    }
  }

  /* ---------- 交互 ---------- */
  function lv_submit_kw(lv_raw) {
    const lv_word = String(lv_raw === undefined ? (lv_el.input && lv_el.input.value) || "" : lv_raw).trim();
    if (!lv_word) {
      lv_window.lv_toast("请输入搜索关键词", "error");
      if (lv_el.input) {
        lv_el.input.focus();
      }
      return;
    }
    lv_state.kw = lv_word;
    lv_state.page = 1;
    if (lv_el.input) {
      lv_el.input.value = lv_word;
    }
    lv_add_history(lv_word);
    lv_render_history();
    lv_load_search();
  }

  function lv_bind_events() {
    if (lv_el.form) {
      lv_el.form.addEventListener("submit", function (lv_event) {
        lv_event.preventDefault();
        lv_submit_kw();
      });
    }

    if (lv_el.history_list) {
      lv_el.history_list.addEventListener("click", function (lv_event) {
        const lv_btn = lv_event.target.closest("[data-lv_history]");
        if (lv_btn) {
          lv_submit_kw(lv_btn.getAttribute("data-lv_history"));
        }
      });
    }

    if (lv_el.clear) {
      lv_el.clear.addEventListener("click", function () {
        try {
          lv_window.localStorage.removeItem(lv_history_key);
        } catch (lv_err) {
          console.error("[lv_search] 清空搜索历史失败：", lv_err);
        }
        lv_render_history();
        lv_window.lv_toast("搜索历史已清空");
      });
    }

    if (lv_el.pager) {
      lv_el.pager.addEventListener("click", function (lv_event) {
        const lv_btn = lv_event.target.closest("[data-lv_page]");
        if (!lv_btn || lv_btn.disabled) {
          return;
        }
        const lv_next = parseInt(lv_btn.getAttribute("data-lv_page"), 10);
        if (!lv_next || lv_next < 1 || lv_next === lv_state.page) {
          return;
        }
        lv_state.page = lv_next;
        lv_load_search();
        const lv_head = lv_document.querySelector(".lv_search__head");
        if (lv_head && lv_head.scrollIntoView) {
          lv_head.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    }

    if (lv_el.empty) {
      lv_el.empty.addEventListener("click", function (lv_event) {
        if (lv_event.target.closest("[data-lv_retry]")) {
          lv_load_search();
        }
      });
    }
  }

  function lv_init_state() {
    const lv_kw = (lv_window.lv_query("kw") || "").trim();
    lv_state.kw = lv_kw;
    const lv_page = parseInt(lv_window.lv_query("page"), 10);
    lv_state.page = lv_page > 0 ? lv_page : 1;
  }

  function lv_show_idle() {
    if (lv_el.grid) {
      lv_el.grid.innerHTML = "";
    }
    if (lv_el.pager) {
      lv_el.pager.innerHTML = "";
    }
    if (lv_el.empty) {
      lv_el.empty.hidden = true;
    }
    if (lv_el.summary) {
      lv_el.summary.textContent = "输入关键词，探索感兴趣的非遗项目";
    }
    lv_load_hot();
  }

  function lv_init() {
    if (!lv_window.lv_api || !lv_window.lv_util) {
      console.error("[lv_search] 缺少 lv_api.js / lv_util.js 依赖");
      return;
    }
    lv_init_state();
    lv_render_history();
    lv_bind_events();

    if (lv_el.input && lv_state.kw) {
      lv_el.input.value = lv_state.kw;
    }

    if (lv_state.kw) {
      lv_add_history(lv_state.kw);
      lv_render_history();
      lv_load_search();
    } else {
      lv_show_idle();
    }
    console.log("[lv_search] 搜索结果页初始化完成", lv_state);
  }

  if (lv_document.readyState === "loading") {
    lv_document.addEventListener("DOMContentLoaded", lv_init);
  } else {
    lv_init();
  }
})(window, document);
