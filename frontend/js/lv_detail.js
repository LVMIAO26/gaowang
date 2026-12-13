/*
  姓名：【吕淼】 | 学号：【24001010930】 |
  时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：非遗项目详情页逻辑（详情渲染、收藏切换、AI 分维度解读与缓存）
*/

(function () {
  "use strict";

  const lv_id = parseInt(lv_query("id"), 10);
  const lv_state = {
    heritage_id: lv_id > 0 ? lv_id : 0,
    collected: false,
    collect_num: 0,
    fav_pending: false,
    ai_dim: "history",
    ai_loading: false
  };
  const lv_ai_cache = Object.create(null);
  const lv_ai_dim_names = { history: "历史溯源", craft: "工艺拆解", value: "现代价值" };

  const lv_el = {
    skeleton: document.getElementById("lv_detail_skeleton"),
    empty: document.getElementById("lv_detail_empty"),
    main: document.getElementById("lv_detail_main"),
    crumb: document.getElementById("lv_crumb_title"),
    cover: document.getElementById("lv_cover"),
    level: document.getElementById("lv_level"),
    cate: document.getElementById("lv_cate"),
    title: document.getElementById("lv_title"),
    intro: document.getElementById("lv_intro"),
    area: document.getElementById("lv_area"),
    views: document.getElementById("lv_views"),
    collects: document.getElementById("lv_collects"),
    time: document.getElementById("lv_time"),
    fav_btn: document.getElementById("lv_fav_btn"),
    fav_icon: document.getElementById("lv_fav_icon"),
    fav_text: document.getElementById("lv_fav_text"),
    summary: document.getElementById("lv_summary"),
    content: document.getElementById("lv_content"),
    craft: document.getElementById("lv_craft"),
    masters: document.getElementById("lv_masters"),
    related: document.getElementById("lv_related"),
    ai_run: document.getElementById("lv_ai_run"),
    ai_loading: document.getElementById("lv_ai_loading"),
    ai_error: document.getElementById("lv_ai_error"),
    ai_result: document.getElementById("lv_ai_result"),
    ai_title: document.getElementById("lv_ai_title"),
    ai_content: document.getElementById("lv_ai_content"),
    ai_source: document.getElementById("lv_ai_source"),
    ai_clear: document.getElementById("lv_ai_clear")
  };

  const lv_tab_buttons = document.querySelectorAll("[data-lv_tab]");
  const lv_panels = document.querySelectorAll("[data-lv_panel]");
  const lv_dim_buttons = document.querySelectorAll("[data-lv_dim]");

  /* ---------- 通用渲染工具 ---------- */
  function lv_level_class(lv_level) {
    if (lv_level === "国家级") {
      return "lv_tag--national";
    }
    if (lv_level === "省级") {
      return "lv_tag--province";
    }
    return "lv_tag--city";
  }

  function lv_render_paragraphs(lv_text) {
    const lv_paras = String(lv_text || "")
      .split(/\r?\n+/)
      .map(function (lv_item) {
        return lv_item.trim();
      })
      .filter(function (lv_item) {
        return lv_item.length > 0;
      });
    if (!lv_paras.length) {
      return '<p class="lv_detail__muted">暂无详细介绍。</p>';
    }
    return lv_paras
      .map(function (lv_item) {
        return "<p>" + lv_escape_html(lv_item) + "</p>";
      })
      .join("");
  }

  function lv_render_craft(lv_steps) {
    if (!Array.isArray(lv_steps) || !lv_steps.length) {
      return '<p class="lv_detail__muted">暂无制作工艺记录。</p>';
    }
    const lv_items = lv_steps
      .map(function (lv_step, lv_index) {
        const lv_num = String(lv_step && lv_step.step ? lv_step.step : lv_index + 1).padStart(2, "0");
        const lv_title = lv_step && lv_step.title ? lv_step.title : "步骤 " + (lv_index + 1);
        return (
          '<li class="lv_timeline__item">' +
          '<span class="lv_timeline__num">' + lv_escape_html(lv_num) + "</span>" +
          '<div class="lv_timeline__body">' +
          "<h4>" + lv_escape_html(lv_title) + "</h4>" +
          "<p>" + lv_escape_html(lv_step && lv_step.desc ? lv_step.desc : "") + "</p>" +
          "</div></li>"
        );
      })
      .join("");
    return '<ol class="lv_timeline">' + lv_items + "</ol>";
  }

  function lv_render_masters(lv_masters) {
    if (!Array.isArray(lv_masters) || !lv_masters.length) {
      return '<p class="lv_detail__muted">暂无传承人记录。</p>';
    }
    return lv_masters
      .map(function (lv_master) {
        const lv_avatar = lv_master.avatar ? lv_master.avatar : "./images/lv_avatar_01.svg";
        return (
          '<article class="lv_master">' +
          '<img class="lv_master__avatar" src="' + lv_escape_html(lv_avatar) + '" alt="' + lv_escape_html(lv_master.name || "传承人") + '" />' +
          '<div class="lv_master__body">' +
          '<h3 class="lv_master__name">' + lv_escape_html(lv_master.name || "佚名") + "</h3>" +
          (lv_master.honor ? '<span class="lv_master__honor">' + lv_escape_html(lv_master.honor) + "</span>" : "") +
          '<p class="lv_master__intro">' + lv_escape_html(lv_master.intro || "暂无简介") + "</p>" +
          "</div></article>"
        );
      })
      .join("");
  }

  function lv_render_related(lv_related) {
    if (!Array.isArray(lv_related) || !lv_related.length) {
      return '<p class="lv_detail__muted">暂无相关推荐。</p>';
    }
    return lv_related
      .map(function (lv_item) {
        const lv_cover = lv_item.cover_img ? lv_item.cover_img : "./images/lv_cover_01.svg";
        return (
          '<a class="lv_related__card" href="./detail.html?id=' + encodeURIComponent(lv_item.id) + '">' +
          '<span class="lv_related__cover"><img src="' + lv_escape_html(lv_cover) + '" alt="' + lv_escape_html(lv_item.title || "非遗项目") + '" /></span>' +
          '<span class="lv_related__body">' +
          '<span class="lv_related__title">' + lv_escape_html(lv_item.title || "未命名项目") + "</span>" +
          '<span class="lv_related__meta">' +
          '<span class="lv_tag ' + lv_level_class(lv_item.level) + '">' + lv_escape_html(lv_item.level || "市级") + "</span>" +
          "<span>" + lv_escape_html(lv_item.area || "未知地区") + "</span>" +
          "</span></span></a>"
        );
      })
      .join("");
  }

  function lv_render_fav() {
    if (!lv_el.fav_btn) {
      return;
    }
    lv_el.fav_btn.classList.toggle("lv_fav--active", lv_state.collected);
    lv_el.fav_btn.setAttribute("aria-pressed", lv_state.collected ? "true" : "false");
    lv_el.fav_icon.textContent = lv_state.collected ? "♥" : "♡";
    lv_el.fav_text.textContent = lv_state.collected ? "已收藏" : "收藏";
    lv_el.collects.textContent = String(lv_state.collect_num);
  }

  /* ---------- 详情加载 ---------- */
  function lv_show_empty() {
    lv_el.skeleton.hidden = true;
    lv_el.main.hidden = true;
    lv_el.empty.hidden = false;
    lv_el.empty.innerHTML =
      '<section class="lv_empty">' +
      "<p>未找到该非遗项目</p>" +
      '<p class="lv_detail__muted">链接可能已失效，或项目已下架</p>' +
      '<div class="lv_detail__empty_actions"><a class="lv_btn" href="./list.html">返回项目库</a></div>' +
      "</section>";
  }

  /* 记录浏览历史到本地（供个人中心「最近浏览」使用） */
  function lv_save_history(lv_detail) {
    try {
      const lv_key = "lv_history";
      let lv_list = JSON.parse(window.localStorage.getItem(lv_key) || "[]");
      if (!Array.isArray(lv_list)) {
        lv_list = [];
      }
      lv_list = lv_list.filter(function (lv_item) {
        return Number(lv_item.id) !== Number(lv_detail.id);
      });
      lv_list.unshift({
        id: lv_detail.id,
        title: lv_detail.title || "",
        cover: lv_detail.cover_img || "",
        time: Date.now()
      });
      window.localStorage.setItem(lv_key, JSON.stringify(lv_list.slice(0, 10)));
    } catch (lv_err) {
      console.error("[lv_detail] 保存浏览记录失败：", lv_err);
    }
  }

  function lv_render_detail(lv_data) {
    const lv_detail = lv_data.detail;
    lv_state.collected = Boolean(lv_detail.collected);
    lv_state.collect_num = Number(lv_detail.collect_num) || 0;

    lv_el.cover.src = lv_detail.cover_img || "./images/lv_cover_01.svg";
    lv_el.cover.alt = lv_detail.title || "非遗项目封面";
    lv_el.level.className = "lv_tag " + lv_level_class(lv_detail.level);
    lv_el.level.textContent = lv_detail.level || "市级";
    lv_el.cate.textContent = lv_detail.cate_name || "未分类";
    lv_el.title.textContent = lv_detail.title || "未命名项目";
    lv_el.intro.textContent = lv_detail.intro || "暂无简介";
    lv_el.area.textContent = lv_detail.area || "未知地区";
    lv_el.views.textContent = String(Number(lv_detail.view_count) || 0);
    lv_el.time.textContent = lv_format_date(lv_detail.create_time) || "--";
    lv_el.summary.textContent = lv_detail.intro || "暂无简介";
    lv_el.content.innerHTML = lv_render_paragraphs(lv_detail.content);
    lv_el.craft.innerHTML = lv_render_craft(lv_detail.craft_step);
    lv_el.masters.innerHTML = lv_render_masters(lv_data.masters);
    lv_el.related.innerHTML = lv_render_related(lv_data.related);

    lv_el.crumb.textContent = lv_detail.title || "项目详情";
    lv_set_page_title(lv_detail.title || "项目详情");
    lv_render_fav();
    lv_save_history(lv_detail);

    lv_el.skeleton.hidden = true;
    lv_el.empty.hidden = true;
    lv_el.main.hidden = false;
  }

  async function lv_load_detail() {
    if (!lv_state.heritage_id) {
      console.error("[lv_detail] URL 缺少合法的 id 参数");
      lv_show_empty();
      return;
    }
    try {
      const lv_res = await lv_api.get("/api/lv_heritage/detail", { id: lv_state.heritage_id });
      console.log("[lv_detail] 详情接口返回：", lv_res);
      if (!lv_res || lv_res.code !== 0 || !lv_res.data || !lv_res.data.detail) {
        console.error("[lv_detail] 详情获取失败：", lv_res && lv_res.msg);
        lv_show_empty();
        return;
      }
      lv_render_detail(lv_res.data);
    } catch (lv_err) {
      console.error("[lv_detail] 详情请求异常：", lv_err);
      lv_show_empty();
    }
  }

  /* ---------- Tab 切换 ---------- */
  function lv_switch_tab(lv_name) {
    lv_tab_buttons.forEach(function (lv_btn) {
      const lv_active = lv_btn.getAttribute("data-lv_tab") === lv_name;
      lv_btn.classList.toggle("lv_tabs__btn--active", lv_active);
      lv_btn.setAttribute("aria-selected", lv_active ? "true" : "false");
    });
    lv_panels.forEach(function (lv_panel) {
      lv_panel.hidden = lv_panel.getAttribute("data-lv_panel") !== lv_name;
    });
  }

  lv_tab_buttons.forEach(function (lv_btn) {
    lv_btn.addEventListener("click", function () {
      lv_switch_tab(lv_btn.getAttribute("data-lv_tab"));
    });
  });

  /* ---------- 收藏 ---------- */
  async function lv_toggle_fav() {
    if (!lv_state.heritage_id || lv_state.fav_pending) {
      return;
    }
    if (!lv_api.getToken()) {
      lv_toast("请先登录", "error");
      const lv_redirect = encodeURIComponent(window.location.pathname + window.location.search);
      window.setTimeout(function () {
        window.location.href = "./login.html?redirect=" + lv_redirect;
      }, 1000);
      return;
    }

    lv_state.fav_pending = true;
    lv_el.fav_btn.disabled = true;
    try {
      const lv_res = await lv_api.post("/api/lv_collect/toggle", { heritage_id: lv_state.heritage_id });
      console.log("[lv_detail] 收藏接口返回：", lv_res);
      if (lv_res && lv_res.code === 0 && lv_res.data) {
        lv_state.collected = Boolean(lv_res.data.collected);
        lv_state.collect_num = Number(lv_res.data.collect_num) || 0;
        lv_render_fav();
        lv_toast(lv_res.msg || "操作成功");
      } else {
        lv_toast((lv_res && lv_res.msg) || "收藏操作失败", "error");
      }
    } catch (lv_err) {
      console.error("[lv_detail] 收藏请求异常：", lv_err);
      lv_toast(lv_err.message || "收藏操作失败", "error");
    } finally {
      lv_state.fav_pending = false;
      lv_el.fav_btn.disabled = false;
    }
  }

  if (lv_el.fav_btn) {
    lv_el.fav_btn.addEventListener("click", lv_toggle_fav);
  }

  /* ---------- AI 解读 ---------- */
  function lv_set_ai_loading(lv_flag) {
    lv_state.ai_loading = lv_flag;
    lv_el.ai_loading.hidden = !lv_flag;
    lv_el.ai_run.disabled = lv_flag;
    lv_el.ai_run.textContent = lv_flag ? "AI 正在解读…" : "开始 AI 解读";
    lv_dim_buttons.forEach(function (lv_btn) {
      lv_btn.disabled = lv_flag;
    });
  }

  function lv_show_ai_result(lv_item) {
    lv_el.ai_error.hidden = true;
    lv_el.ai_error.textContent = "";
    lv_el.ai_result.hidden = false;
    lv_el.ai_title.textContent = lv_item.title || lv_ai_dim_names[lv_state.ai_dim];
    lv_el.ai_content.textContent = lv_item.content || "";
    if (lv_el.ai_source) {
      const lv_name = lv_item.title || (lv_el.title ? lv_el.title.textContent : "");
      lv_el.ai_source.textContent = "知识库来源：本站《" + lv_name + "》条目，解读由 AI 基于该条目生成。";
      lv_el.ai_source.hidden = false;
    }
  }

  function lv_reset_ai_view() {
    lv_el.ai_result.hidden = true;
    lv_el.ai_error.hidden = true;
    lv_el.ai_error.textContent = "";
    lv_el.ai_title.textContent = "";
    lv_el.ai_content.textContent = "";
    if (lv_el.ai_source) {
      lv_el.ai_source.textContent = "";
      lv_el.ai_source.hidden = true;
    }
  }

  function lv_switch_dim(lv_dim) {
    if (lv_state.ai_loading || !lv_ai_dim_names[lv_dim]) {
      return;
    }
    lv_state.ai_dim = lv_dim;
    lv_dim_buttons.forEach(function (lv_btn) {
      const lv_active = lv_btn.getAttribute("data-lv_dim") === lv_dim;
      lv_btn.classList.toggle("lv_ai__dim--active", lv_active);
      lv_btn.setAttribute("aria-selected", lv_active ? "true" : "false");
    });
    if (lv_ai_cache[lv_dim]) {
      lv_show_ai_result(lv_ai_cache[lv_dim]);
    } else {
      lv_reset_ai_view();
    }
  }

  async function lv_run_ai() {
    if (!lv_state.heritage_id || lv_state.ai_loading) {
      return;
    }
    const lv_dim = lv_state.ai_dim;
    if (lv_ai_cache[lv_dim]) {
      lv_show_ai_result(lv_ai_cache[lv_dim]);
      return;
    }

    lv_reset_ai_view();
    lv_el.ai_result.hidden = false;
    lv_el.ai_title.textContent = (lv_el.title ? lv_el.title.textContent : "") || lv_ai_dim_names[lv_dim];
    lv_el.ai_content.textContent = "";
    lv_set_ai_loading(true);

    /* 边生成边显示，避免长时间空白等待 */
    let lv_text = "";
    let lv_raf_pending = false;
    function lv_apply_delta(lv_all) {
      lv_text = lv_all;
      if (lv_raf_pending) {
        return;
      }
      lv_raf_pending = true;
      window.requestAnimationFrame(function () {
        lv_raf_pending = false;
        if (lv_state.ai_dim === lv_dim) {
          lv_el.ai_content.textContent = lv_text;
        }
      });
    }

    try {
      const lv_result = await lv_api.stream(
        "/api/lv_ai/explain/stream",
        { heritage_id: lv_state.heritage_id, type: lv_dim },
        lv_apply_delta
      );
      lv_ai_cache[lv_dim] = {
        title: (lv_el.title ? lv_el.title.textContent : "") || lv_ai_dim_names[lv_dim],
        content: lv_result
      };
      if (lv_state.ai_dim === lv_dim) {
        lv_show_ai_result(lv_ai_cache[lv_dim]);
      }
    } catch (lv_err) {
      console.error("[lv_detail] AI 解读请求异常：", lv_err);
      if (lv_text.trim()) {
        if (lv_state.ai_dim === lv_dim) {
          lv_el.ai_content.textContent = lv_text;
        }
        lv_toast("解读中断，可重新点击生成", "error");
      } else {
        const lv_msg = (lv_err && lv_err.message) || "AI 服务暂时不可用，请稍后尝试";
        if (lv_state.ai_dim === lv_dim) {
          lv_el.ai_error.textContent = lv_msg;
          lv_el.ai_error.hidden = false;
          lv_el.ai_result.hidden = true;
        }
        lv_toast(lv_msg, "error");
      }
    } finally {
      lv_set_ai_loading(false);
    }
  }

  lv_dim_buttons.forEach(function (lv_btn) {
    lv_btn.addEventListener("click", function () {
      lv_switch_dim(lv_btn.getAttribute("data-lv_dim"));
    });
  });

  if (lv_el.ai_run) {
    lv_el.ai_run.addEventListener("click", lv_run_ai);
  }

  if (lv_el.ai_clear) {
    lv_el.ai_clear.addEventListener("click", function () {
      delete lv_ai_cache[lv_state.ai_dim];
      lv_reset_ai_view();
    });
  }

  lv_load_detail();
})();
