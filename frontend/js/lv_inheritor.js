/*
  姓名：【吕淼】 | 学号：【24001010930】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：传承档案列表脚本（关键词检索、分页、URL 状态同步、加载骨架与空态/错误态）
*/

(function (lv_window, lv_document) {
  "use strict";

  const lv_size = 12;
  const lv_level_class = {
    "国家级": "lv_tag--national",
    "省级": "lv_tag--province",
    "市级": "lv_tag--city"
  };

  const lv_state = {
    page: 1,
    kw: "",
    total: 0,
    loading: false
  };

  const lv_el = {
    grid: lv_document.getElementById("lv_inh_grid"),
    empty: lv_document.getElementById("lv_inh_empty"),
    pager: lv_document.getElementById("lv_inh_pager"),
    total: lv_document.getElementById("lv_inh_total"),
    search: lv_document.getElementById("lv_inh_search"),
    kw: lv_document.getElementById("lv_inh_kw")
  };

  function lv_level_tag(lv_level) {
    if (!lv_level) {
      return "";
    }
    const lv_cls = lv_level_class[lv_level] || "lv_tag--city";
    return '<span class="lv_tag ' + lv_cls + '">' + lv_escape_html(lv_level) + "</span>";
  }

  function lv_card_html(lv_item) {
    const lv_avatar = lv_item.avatar || "./images/lv_avatar_01.svg";
    return (
      '<a class="lv_card_item lv_inh__card" href="./inheritor_detail.html?id=' + encodeURIComponent(lv_item.id) + '">' +
        '<div class="lv_inh__top">' +
          '<img class="lv_inh__avatar" src="' + lv_escape_html(lv_avatar) + '" alt="' + lv_escape_html(lv_item.name || "传承人") + '" loading="lazy" />' +
          '<div class="lv_inh__info">' +
            '<h3 class="lv_inh__name">' + lv_escape_html(lv_item.name || "佚名") + "</h3>" +
            '<p class="lv_inh__project">所属项目：' + lv_escape_html(lv_item.heritage_title || "暂未关联") + "</p>" +
            '<p class="lv_inh__meta"><span>' + lv_escape_html(lv_item.area || "地区待补充") + "</span>" + lv_level_tag(lv_item.level) + "</p>" +
          "</div>" +
        "</div>" +
        '<p class="lv_inh__honor">荣誉：' + lv_escape_html(lv_item.honor || "暂无记录") + "</p>" +
        '<p class="lv_inh__intro">' + lv_escape_html(lv_item.intro || "暂无简介") + "</p>" +
        '<span class="lv_inh__more">查看档案 →</span>' +
      "</a>"
    );
  }

  function lv_skeleton_html(lv_count) {
    let lv_html = "";
    for (let lv_i = 0; lv_i < lv_count; lv_i++) {
      lv_html += '<div class="lv_inh__skeleton" aria-hidden="true"></div>';
    }
    return lv_html;
  }

  function lv_pager_html(lv_total, lv_page) {
    const lv_info = lv_pager(lv_total, lv_page, lv_size);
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
    if (lv_state.kw) {
      lv_params.push("kw=" + encodeURIComponent(lv_state.kw));
    }
    if (lv_state.page > 1) {
      lv_params.push("page=" + lv_state.page);
    }
    const lv_url = lv_window.location.pathname + (lv_params.length ? "?" + lv_params.join("&") : "");
    lv_window.history.replaceState(null, "", lv_url);
  }

  function lv_set_count(lv_text) {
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
    lv_set_count("正在加载传承人档案…");
  }

  function lv_show_empty() {
    lv_set_count("共收录 <strong>0</strong> 位传承人");
    if (lv_el.pager) {
      lv_el.pager.innerHTML = "";
    }
    if (!lv_el.empty) {
      return;
    }
    lv_el.empty.hidden = false;
    lv_el.empty.innerHTML =
      '<p class="lv_inh__mark">✦ ✦ ✦</p>' +
      '<p class="lv_inh__empty_title">未找到' + (lv_state.kw ? "「" + lv_escape_html(lv_state.kw) + "」相关" : "") + '传承人档案</p>' +
      '<p class="lv_inh__empty_tip">可尝试更换姓名或非遗项目关键词</p>' +
      '<div class="lv_inh__empty_actions"><button class="lv_btn lv_btn--sm" type="button" data-lv_reset>查看全部传承人</button></div>';
  }

  function lv_show_error(lv_msg) {
    if (lv_el.grid) {
      lv_el.grid.innerHTML = "";
    }
    if (lv_el.pager) {
      lv_el.pager.innerHTML = "";
    }
    lv_set_count("传承人档案加载失败");
    if (!lv_el.empty) {
      return;
    }
    lv_el.empty.hidden = false;
    lv_el.empty.innerHTML =
      '<p class="lv_inh__mark">✦ ✦ ✦</p>' +
      '<p class="lv_inh__empty_title">' + lv_escape_html(lv_msg || "传承人档案加载失败") + "</p>" +
      '<p class="lv_inh__empty_tip">请检查后端服务是否启动，稍后重试</p>' +
      '<div class="lv_inh__empty_actions"><button class="lv_btn lv_btn--sm" type="button" data-lv_retry>重新加载</button></div>';
  }

  async function lv_load_list() {
    if (lv_state.loading) {
      return;
    }
    lv_state.loading = true;
    lv_show_loading();
    lv_sync_url();

    try {
      const lv_res = await lv_api.get("/api/lv_master/list", {
        page: lv_state.page,
        size: lv_size,
        kw: lv_state.kw
      });
      console.log("[lv_inheritor] 传承人列表接口返回：", lv_res);

      if (!lv_res || lv_res.code !== 0 || !lv_res.data) {
        throw new Error((lv_res && lv_res.msg) || "传承人列表接口返回异常");
      }

      const lv_list = lv_res.data.list || [];
      const lv_total = Number(lv_res.data.total) || 0;
      lv_state.total = lv_total;

      if (!lv_list.length) {
        if (lv_el.grid) {
          lv_el.grid.innerHTML = "";
        }
        if (lv_total > 0 && lv_state.page > 1) {
          lv_state.page = 1;
          lv_state.loading = false;
          lv_load_list();
          return;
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
      lv_set_count(
        "共收录 <strong>" + lv_total + "</strong> 位传承人" +
        (lv_state.kw ? " · 检索「" + lv_escape_html(lv_state.kw) + "」" : "")
      );
      if (lv_el.pager) {
        lv_el.pager.innerHTML = lv_pager_html(lv_total, lv_state.page);
      }
    } catch (lv_err) {
      console.error("[lv_inheritor] 传承人列表加载失败：", lv_err);
      lv_show_error(lv_err.message || "传承人档案加载失败");
    } finally {
      lv_state.loading = false;
    }
  }

  function lv_change_page(lv_page) {
    const lv_next = parseInt(lv_page, 10);
    if (!lv_next || lv_next < 1 || lv_next === lv_state.page) {
      return;
    }
    lv_state.page = lv_next;
    lv_load_list();
    const lv_head = lv_document.querySelector(".lv_inh__head");
    if (lv_head && lv_head.scrollIntoView) {
      lv_head.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function lv_bind_events() {
    if (lv_el.search) {
      lv_el.search.addEventListener("submit", function (lv_event) {
        lv_event.preventDefault();
        lv_state.kw = ((lv_el.kw && lv_el.kw.value) || "").trim();
        lv_state.page = 1;
        lv_load_list();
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
        if (lv_event.target.closest("[data-lv_retry]")) {
          lv_load_list();
          return;
        }
        if (lv_event.target.closest("[data-lv_reset]")) {
          lv_state.kw = "";
          lv_state.page = 1;
          if (lv_el.kw) {
            lv_el.kw.value = "";
          }
          lv_load_list();
        }
      });
    }
  }

  function lv_init_state() {
    const lv_page = parseInt(lv_query("page"), 10);
    lv_state.page = lv_page > 0 ? lv_page : 1;
    lv_state.kw = (lv_query("kw") || "").trim();
    if (lv_el.kw) {
      lv_el.kw.value = lv_state.kw;
    }
  }

  function lv_init() {
    if (!lv_window.lv_api || !lv_window.lv_util) {
      console.error("[lv_inheritor] 缺少 lv_api.js / lv_util.js 依赖");
      return;
    }
    lv_init_state();
    lv_bind_events();
    lv_load_list();
    console.log("[lv_inheritor] 传承档案初始化完成", lv_state);
  }

  if (lv_document.readyState === "loading") {
    lv_document.addEventListener("DOMContentLoaded", lv_init);
  } else {
    lv_init();
  }
})(window, document);
