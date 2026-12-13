/*
  姓名：【吕淼】 | 学号：【24001010930】 |
  时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：后台管理公共脚本（登录守卫、侧边栏布局、分页、弹窗、删除确认、等级标签），
            暴露 window.lv_admin
*/

(function (lv_window, lv_document) {
  "use strict";

  const lv_menu_items = [
    { key: "index", name: "仪表盘", href: "./admin-index.html", mark: "盘" },
    { key: "fei", name: "非遗项目", href: "./admin-fei.html", mark: "项" },
    { key: "master", name: "传承人管理", href: "./admin-master.html", mark: "人" },
    { key: "category", name: "分类管理", href: "./admin-category.html", mark: "类" }
  ];

  let lv_modal_el = null;
  let lv_modal_key_handler = null;

  function lv_esc(lv_value) {
    if (lv_window.lv_escape_html) {
      return lv_window.lv_escape_html(lv_value);
    }
    return String(lv_value === undefined || lv_value === null ? "" : lv_value);
  }

  function lv_read_user() {
    if (!lv_window.lv_api) {
      return null;
    }
    return lv_window.lv_api.getUser();
  }

  /* 登录守卫：无 token / 非管理员跳登录页 */
  function lv_guard() {
    const lv_token = lv_window.lv_api ? lv_window.lv_api.getToken() : "";
    const lv_user = lv_read_user();
    if (!lv_token || !lv_user || Number(lv_user.is_admin) !== 1) {
      console.warn("[lv_admin] 未登录或非管理员，跳转后台登录页");
      lv_window.location.replace("./admin-login.html?error=1");
      return false;
    }
    return true;
  }

  function lv_logout() {
    console.log("[lv_admin] 退出后台登录");
    if (lv_window.lv_api) {
      lv_window.lv_api.clearAuth();
    } else {
      lv_window.localStorage.removeItem("lv_token");
      lv_window.localStorage.removeItem("lv_user");
    }
    lv_window.location.href = "./admin-login.html";
  }

  /* 渲染侧边栏 + 顶栏，返回内容区容器 */
  function lv_render_layout(lv_active, lv_title) {
    const lv_holder = lv_document.getElementById("lv_admin_layout");
    if (!lv_holder) {
      console.error('[lv_admin] 页面缺少 <div id="lv_admin_layout"></div>');
      return null;
    }

    const lv_user = lv_read_user() || {};
    const lv_username = lv_esc(lv_user.username || "管理员");
    const lv_page_title = lv_esc(lv_title || "后台管理");

    const lv_menu_html = lv_menu_items
      .map(function (lv_item) {
        const lv_active_class = lv_item.key === lv_active ? " lv_admin_menu__item--active" : "";
        return (
          '<a class="lv_admin_menu__item' + lv_active_class + '" href="' + lv_item.href + '">' +
            '<span class="lv_admin_menu__mark">' + lv_item.mark + "</span>" +
            "<span>" + lv_item.name + "</span>" +
          "</a>"
        );
      })
      .join("");

    lv_holder.innerHTML =
      '<aside class="lv_admin_sidebar">' +
        '<a class="lv_admin_brand" href="./admin-index.html">' +
          '<span class="lv_admin_brand__mark">遗</span>' +
          '<span class="lv_admin_brand__text">非遗文化<br />后台管理</span>' +
        "</a>" +
        '<nav class="lv_admin_menu" aria-label="后台菜单">' + lv_menu_html + "</nav>" +
        '<div class="lv_admin_sidebar__foot">' +
          '<a class="lv_admin_sidebar__link" href="./index.html">返回前台</a>' +
          '<button class="lv_admin_sidebar__link" type="button" data-lv_admin_logout>退出登录</button>' +
        "</div>" +
      "</aside>" +
      '<div class="lv_admin_main">' +
        '<header class="lv_admin_topbar">' +
          '<div class="lv_admin_topbar__title">' +
            "<h1>" + lv_page_title + "</h1>" +
            "<p>非物质文化遗产数字平台 · 管理端</p>" +
          "</div>" +
          '<div class="lv_admin_topbar__user">' +
            '<span class="lv_admin_topbar__avatar">管</span>' +
            '<span class="lv_admin_topbar__name">' + lv_username + "</span>" +
            '<button class="lv_admin_btn lv_admin_btn--ghost lv_admin_btn--sm lv_admin_topbar__logout" type="button" data-lv_admin_logout>退出</button>' +
          "</div>" +
        "</header>" +
        '<main class="lv_admin_content" id="lv_admin_content"></main>' +
      "</div>";

    lv_holder.querySelectorAll("[data-lv_admin_logout]").forEach(function (lv_btn) {
      lv_btn.addEventListener("click", lv_logout);
    });

    return lv_document.getElementById("lv_admin_content");
  }

  /* 分页：返回可插入页面的分页元素，最多 7 个页码 */
  function lv_pager(lv_total, lv_page, lv_size, lv_on_change) {
    const lv_box = lv_document.createElement("div");
    lv_box.className = "lv_admin_pager";

    const lv_total_num = Math.max(0, parseInt(lv_total, 10) || 0);
    const lv_size_num = parseInt(lv_size, 10) > 0 ? parseInt(lv_size, 10) : 10;
    const lv_pages = Math.max(1, Math.ceil(lv_total_num / lv_size_num));
    let lv_current = parseInt(lv_page, 10) || 1;
    lv_current = Math.min(Math.max(lv_current, 1), lv_pages);

    const lv_info = lv_document.createElement("span");
    lv_info.className = "lv_admin_pager__info";
    lv_info.textContent = "共 " + lv_total_num + " 条 · 第 " + lv_current + " / " + lv_pages + " 页";
    lv_box.appendChild(lv_info);

    let lv_numbers = [];
    if (lv_window.lv_util && lv_window.lv_util.lv_pager) {
      lv_numbers = lv_window.lv_util.lv_pager(lv_total_num, lv_current, lv_size_num).list;
    } else {
      for (let lv_i = 1; lv_i <= lv_pages; lv_i++) {
        lv_numbers.push(lv_i);
      }
    }

    function lv_add_btn(lv_text, lv_target, lv_disabled, lv_active) {
      const lv_btn = lv_document.createElement("button");
      lv_btn.type = "button";
      lv_btn.className =
        "lv_admin_pager__btn" + (lv_active ? " lv_admin_pager__btn--active" : "");
      lv_btn.textContent = lv_text;
      lv_btn.disabled = Boolean(lv_disabled);
      if (!lv_disabled && !lv_active) {
        lv_btn.addEventListener("click", function () {
          if (typeof lv_on_change === "function") {
            lv_on_change(lv_target);
          }
        });
      }
      lv_box.appendChild(lv_btn);
    }

    lv_add_btn("上一页", lv_current - 1, lv_current <= 1, false);
    lv_numbers.forEach(function (lv_num) {
      lv_add_btn(String(lv_num), lv_num, false, lv_num === lv_current);
    });
    lv_add_btn("下一页", lv_current + 1, lv_current >= lv_pages, false);

    return lv_box;
  }

  /* 关闭弹窗 */
  function lv_close_modal() {
    if (lv_modal_el && lv_modal_el.parentNode) {
      lv_modal_el.parentNode.removeChild(lv_modal_el);
    }
    lv_modal_el = null;
    if (lv_modal_key_handler) {
      lv_document.removeEventListener("keydown", lv_modal_key_handler);
      lv_modal_key_handler = null;
    }
    lv_document.body.classList.remove("lv_admin_modal_open");
  }

  /* 打开弹窗：formHtml 为表单字段 HTML，提交时以对象形式交给 onSubmit */
  function lv_open_modal(lv_title, lv_form_html, lv_on_submit) {
    lv_close_modal();

    const lv_overlay = lv_document.createElement("div");
    lv_overlay.className = "lv_admin_modal";
    lv_overlay.innerHTML =
      '<div class="lv_admin_modal__mask" data-lv_modal_close></div>' +
      '<div class="lv_admin_modal__dialog" role="dialog" aria-modal="true">' +
        '<header class="lv_admin_modal__head">' +
          '<h3 class="lv_admin_modal__title">' + lv_esc(lv_title) + "</h3>" +
          '<button class="lv_admin_modal__close" type="button" data-lv_modal_close aria-label="关闭">×</button>' +
        "</header>" +
        '<form class="lv_admin_modal__form" novalidate>' +
          '<div class="lv_admin_modal__body">' + lv_form_html + "</div>" +
          '<footer class="lv_admin_modal__foot">' +
            '<button class="lv_admin_btn lv_admin_btn--ghost" type="button" data-lv_modal_close>取消</button>' +
            '<button class="lv_admin_btn lv_admin_btn--primary" type="submit">保存</button>' +
          "</footer>" +
        "</form>" +
      "</div>";

    lv_document.body.appendChild(lv_overlay);
    lv_document.body.classList.add("lv_admin_modal_open");
    lv_modal_el = lv_overlay;

    lv_overlay.querySelectorAll("[data-lv_modal_close]").forEach(function (lv_btn) {
      lv_btn.addEventListener("click", lv_close_modal);
    });

    lv_modal_key_handler = function (lv_event) {
      if (lv_event.key === "Escape") {
        lv_close_modal();
      }
    };
    lv_document.addEventListener("keydown", lv_modal_key_handler);

    const lv_form = lv_overlay.querySelector("form");
    const lv_submit_btn = lv_form.querySelector('button[type="submit"]');

    lv_form.addEventListener("submit", function (lv_event) {
      lv_event.preventDefault();
      const lv_data = {};
      new FormData(lv_form).forEach(function (lv_value, lv_key) {
        lv_data[lv_key] = lv_value;
      });

      let lv_result = null;
      try {
        lv_result = lv_on_submit(lv_data);
      } catch (lv_err) {
        console.error("[lv_admin] 弹窗提交异常：", lv_err);
        lv_window.lv_toast((lv_err && lv_err.message) || "提交失败", "error");
        return;
      }

      if (lv_result && typeof lv_result.then === "function") {
        lv_submit_btn.disabled = true;
        lv_result.then(
          function () {
            lv_submit_btn.disabled = false;
          },
          function (lv_err) {
            console.error("[lv_admin] 弹窗异步提交失败：", lv_err);
            lv_submit_btn.disabled = false;
          }
        );
      }
    });

    const lv_first_input = lv_overlay.querySelector("input, select, textarea");
    if (lv_first_input) {
      lv_window.setTimeout(function () {
        lv_first_input.focus();
      }, 30);
    }
  }

  /* 删除确认（自定义弹窗，替代浏览器原生 confirm） */
  function lv_show_confirm(lv_msg) {
    return new Promise(function (lv_resolve) {
      const lv_prev_focus = lv_document.activeElement;
      const lv_overlay = lv_document.createElement("div");
      lv_overlay.className = "lv_admin_confirm";
      lv_overlay.innerHTML =
        '<div class="lv_admin_confirm__box" role="dialog" aria-modal="true" aria-labelledby="lv_confirm_title" aria-describedby="lv_confirm_msg">' +
          '<div class="lv_admin_confirm__head">' +
            '<span class="lv_admin_confirm__icon" aria-hidden="true">!</span>' +
            '<div>' +
              '<h3 class="lv_admin_confirm__title" id="lv_confirm_title">删除确认</h3>' +
              '<p class="lv_admin_confirm__msg" id="lv_confirm_msg">' + lv_esc(lv_msg || "确定删除该条数据吗？") + "</p>" +
            "</div>" +
          "</div>" +
          '<div class="lv_admin_confirm__actions">' +
            '<button type="button" class="lv_admin_btn lv_admin_btn--ghost" data-lv_confirm="cancel">取消</button>' +
            '<button type="button" class="lv_admin_btn lv_admin_btn--primary" data-lv_confirm="ok">确定删除</button>' +
          "</div>" +
        "</div>";

      lv_document.body.appendChild(lv_overlay);
      lv_document.body.classList.add("lv_admin_confirm_open");

      const lv_cancel_btn = lv_overlay.querySelector('[data-lv_confirm="cancel"]');
      const lv_ok_btn = lv_overlay.querySelector('[data-lv_confirm="ok"]');
      const lv_focus_list = [lv_cancel_btn, lv_ok_btn];
      let lv_done = false;

      function lv_finish(lv_ok) {
        if (lv_done) {
          return;
        }
        lv_done = true;
        lv_document.removeEventListener("keydown", lv_key_handler);
        lv_overlay.classList.remove("lv_admin_confirm--show");
        lv_document.body.classList.remove("lv_admin_confirm_open");
        lv_window.setTimeout(function () {
          if (lv_overlay.parentNode) {
            lv_overlay.parentNode.removeChild(lv_overlay);
          }
          if (lv_prev_focus && typeof lv_prev_focus.focus === "function") {
            lv_prev_focus.focus();
          }
          lv_resolve(lv_ok);
        }, 180);
      }

      function lv_key_handler(lv_event) {
        if (lv_event.key === "Escape") {
          lv_event.preventDefault();
          lv_finish(false);
          return;
        }
        if (lv_event.key !== "Tab") {
          return;
        }
        const lv_index = lv_focus_list.indexOf(lv_document.activeElement);
        if (lv_event.shiftKey && lv_index <= 0) {
          lv_event.preventDefault();
          lv_focus_list[lv_focus_list.length - 1].focus();
        } else if (!lv_event.shiftKey && lv_index === lv_focus_list.length - 1) {
          lv_event.preventDefault();
          lv_focus_list[0].focus();
        }
      }

      lv_overlay.addEventListener("click", function (lv_event) {
        if (lv_event.target === lv_overlay) {
          lv_finish(false);
        }
      });
      lv_cancel_btn.addEventListener("click", function () {
        lv_finish(false);
      });
      lv_ok_btn.addEventListener("click", function () {
        lv_finish(true);
      });
      lv_document.addEventListener("keydown", lv_key_handler);

      lv_window.requestAnimationFrame(function () {
        lv_overlay.classList.add("lv_admin_confirm--show");
      });
      lv_window.setTimeout(function () {
        lv_cancel_btn.focus();
      }, 30);
    });
  }

  function lv_confirm_delete(lv_msg, lv_on_ok) {
    return lv_show_confirm(lv_msg || "确定删除该条数据吗？").then(function (lv_ok) {
      if (lv_ok) {
        return lv_on_ok();
      }
      return null;
    });
  }

  /* 等级标签 */
  function lv_status_badge(lv_level) {
    const lv_text = lv_level === undefined || lv_level === null ? "" : String(lv_level).trim();
    if (!lv_text) {
      return '<span class="lv_admin_badge lv_admin_badge--none">未分级</span>';
    }
    let lv_class = "lv_admin_badge--city";
    if (lv_text.indexOf("国家") > -1) {
      lv_class = "lv_admin_badge--national";
    } else if (lv_text.indexOf("省") > -1) {
      lv_class = "lv_admin_badge--province";
    }
    return '<span class="lv_admin_badge ' + lv_class + '">' + lv_esc(lv_text) + "</span>";
  }

  lv_window.lv_admin = {
    guard: lv_guard,
    render_layout: lv_render_layout,
    logout: lv_logout,
    pager: lv_pager,
    open_modal: lv_open_modal,
    close_modal: lv_close_modal,
    confirm_delete: lv_confirm_delete,
    status_badge: lv_status_badge
  };
})(window, document);
