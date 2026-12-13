/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：全站顶部导航栏（与首页同款：毛笔字 Logo、金色下划线导航、AI 助手胶囊、
            登录/注册或用户下拉菜单、移动端折叠菜单、滚动阴影）
*/

(function (lv_window, lv_document) {
  "use strict";

  /*
    导航配置：
    name  显示文字
    href  目标页面
    match 用于高亮当前页的文件名（详情页可指向所属栏目）
  */
  const lv_nav_items = [
    { name: "首页", href: "index.html", match: ["index.html", ""] },
    { name: "非遗百科", href: "categories.html", match: ["categories.html", "list.html", "search.html", "detail.html", "project_detail.html"] },
    { name: "传人档案", href: "inheritor.html", match: ["inheritor.html", "inheritor_detail.html"] },
    { name: "等级体系", href: "levels.html", match: ["levels.html"] },
    { name: "地图探索", href: "map.html", match: ["map.html"] },
    { name: "资讯中心", href: "news.html", match: ["news.html"] },
    { name: "非遗文创", href: "craft.html", match: ["craft.html"] }
  ];

  const lv_holder = lv_document.getElementById("lv_topbar");
  if (!lv_holder) {
    console.error('[lv_topbar] 页面缺少 <div id="lv_topbar"></div>，导航未渲染');
    return;
  }

  const lv_current = decodeURIComponent(lv_window.location.pathname.split("/").pop()) || "index.html";

  function lv_is_active(lv_item) {
    const lv_list = lv_item.match || [];
    return lv_list.indexOf(lv_current) > -1;
  }

  function lv_read_user() {
    try {
      return JSON.parse(lv_window.localStorage.getItem("lv_user") || "null");
    } catch (lv_err) {
      console.error("[lv_topbar] 用户信息解析失败：", lv_err);
      return null;
    }
  }

  function lv_esc(lv_value) {
    if (lv_window.lv_util && lv_window.lv_util.lv_escape_html) {
      return lv_window.lv_util.lv_escape_html(lv_value);
    }
    return String(lv_value === undefined || lv_value === null ? "" : lv_value);
  }

  const lv_links = lv_nav_items
    .map(function (lv_item) {
      const lv_class = lv_is_active(lv_item) ? ' class="is_active"' : "";
      return '<a href="./' + lv_item.href + '"' + lv_class + ">" + lv_item.name + "</a>";
    })
    .join("");

  const lv_mobile_links =
    lv_nav_items
      .map(function (lv_item) {
        const lv_class = lv_is_active(lv_item) ? ' class="is_active"' : "";
        return '<li><a href="./' + lv_item.href + '"' + lv_class + ">" + lv_item.name + "</a></li>";
      })
      .join("") +
    '<li><a href="./ai.html">AI 助手</a></li>';

  const lv_token = lv_window.localStorage.getItem("lv_token") || "";
  const lv_user = lv_read_user();
  const lv_is_login = Boolean(lv_token && lv_user && lv_user.username);
  const lv_username = lv_is_login ? lv_esc(lv_user.username) : "";
  const lv_initial = lv_is_login ? lv_esc(String(lv_user.username).charAt(0).toUpperCase()) : "非";

  lv_holder.outerHTML =
    '<header class="lv_navbar" id="lv_navbar">' +
      '<div class="lv_navbar_inner">' +
        '<a class="lv_navbar_logo" href="./index.html" aria-label="传统非遗文化首页">' +
          '<img src="./images/lv_logo_brush.png" alt="传统非遗文化" />' +
        "</a>" +
        '<nav class="lv_navbar_links" aria-label="主导航">' + lv_links + "</nav>" +
        '<div class="lv_navbar_actions">' +
          '<a class="lv_navbar_ai' + (lv_current === "ai.html" ? " is_active" : "") + '" href="./ai.html">AI 助手</a>' +
          (lv_is_login
            ? ""
            : '<div class="lv_navbar_guest" id="lv_navbar_guest">' +
                '<a class="lv_nav_btn lv_nav_btn--ghost" href="./login.html">登 录</a>' +
                '<a class="lv_nav_btn lv_nav_btn--gold" href="./register.html">注 册</a>' +
              "</div>") +
          '<div class="lv_navbar_user' + (lv_is_login ? " is_show" : "") + '" id="lv_navbar_user">' +
            '<button class="lv_nav_user_btn" id="lv_nav_user_btn" type="button" aria-haspopup="true" aria-expanded="false">' +
              '<span class="lv_nav_user_avatar" id="lv_nav_user_avatar">' + lv_initial + "</span>" +
              '<span id="lv_nav_user_name">' + (lv_username || "用户") + "</span>" +
              '<span class="lv_nav_user_caret">▼</span>' +
            "</button>" +
            '<div class="lv_nav_dropdown" id="lv_nav_dropdown" role="menu">' +
              '<a href="./profile.html" role="menuitem">个人中心</a>' +
              '<a href="./profile.html" role="menuitem">我的收藏</a>' +
              '<a href="./admin-login.html" role="menuitem">管理端</a>' +
              '<div class="lv_nav_dropdown_divider"></div>' +
              '<button class="lv_nav_logout" id="lv_nav_logout" type="button" role="menuitem">退出登录</button>' +
            "</div>" +
          "</div>" +
          '<button class="lv_navbar_menu_btn" id="lv_navbar_menu_btn" type="button" aria-label="展开菜单" aria-expanded="false">☰</button>' +
        "</div>" +
      "</div>" +
      '<div class="lv_navbar_mobile" id="lv_navbar_mobile">' +
        "<ul>" + lv_mobile_links + "</ul>" +
        '<div class="lv_navbar_mobile_auth" id="lv_navbar_mobile_auth">' +
          (lv_is_login
            ? '<a class="lv_nav_btn lv_nav_btn--ghost" href="./profile.html">个人中心</a>' +
              '<button class="lv_nav_btn lv_nav_btn--gold" type="button" id="lv_nav_mobile_logout">退出登录</button>'
            : '<a class="lv_nav_btn lv_nav_btn--ghost" href="./login.html">登 录</a>' +
              '<a class="lv_nav_btn lv_nav_btn--gold" href="./register.html">注 册</a>') +
        "</div>" +
      "</div>" +
    "</header>";

  /* 滚动阴影 */
  const lv_navbar = lv_document.getElementById("lv_navbar");
  const lv_on_scroll = function () {
    lv_navbar.classList.toggle("is_scrolled", lv_window.scrollY > 10);
  };
  lv_on_scroll();
  lv_window.addEventListener("scroll", lv_on_scroll, { passive: true });

  /* 移动端菜单 */
  const lv_menu_btn = lv_document.getElementById("lv_navbar_menu_btn");
  const lv_mobile = lv_document.getElementById("lv_navbar_mobile");
  if (lv_menu_btn && lv_mobile) {
    lv_menu_btn.addEventListener("click", function () {
      const lv_open = lv_mobile.classList.toggle("is_open");
      lv_menu_btn.setAttribute("aria-expanded", lv_open ? "true" : "false");
    });
    lv_mobile.addEventListener("click", function (lv_event) {
      if (lv_event.target.tagName === "A") {
        lv_mobile.classList.remove("is_open");
        lv_menu_btn.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* 用户下拉菜单 */
  const lv_user_btn = lv_document.getElementById("lv_nav_user_btn");
  const lv_dropdown = lv_document.getElementById("lv_nav_dropdown");
  if (lv_user_btn && lv_dropdown) {
    lv_user_btn.addEventListener("click", function (lv_event) {
      lv_event.stopPropagation();
      const lv_open = lv_dropdown.classList.toggle("is_open");
      lv_user_btn.setAttribute("aria-expanded", lv_open ? "true" : "false");
    });
    lv_dropdown.addEventListener("click", function (lv_event) {
      lv_event.stopPropagation();
    });
    lv_document.addEventListener("click", function () {
      lv_dropdown.classList.remove("is_open");
      lv_user_btn.setAttribute("aria-expanded", "false");
    });
  }

  /* 退出登录 */
  function lv_bind_logout(lv_id) {
    const lv_btn = lv_document.getElementById(lv_id);
    if (!lv_btn) {
      return;
    }
    lv_btn.addEventListener("click", function () {
      console.log("[lv_topbar] 退出登录");
      if (lv_window.lv_api && lv_window.lv_api.clearAuth) {
        lv_window.lv_api.clearAuth();
      } else {
        lv_window.localStorage.removeItem("lv_token");
        lv_window.localStorage.removeItem("lv_user");
      }
      lv_window.location.reload();
    });
  }
  lv_bind_logout("lv_nav_logout");
  lv_bind_logout("lv_nav_mobile_logout");

  /* 页脚管理端入口（已存在则跳过） */
  function lv_append_footer_admin() {
    const lv_footer = lv_document.querySelector(".lv_footer");
    if (!lv_footer || lv_footer.querySelector(".lv_footer__admin")) {
      return;
    }
    const lv_line = lv_document.createElement("p");
    lv_line.className = "lv_footer__admin";
    lv_line.innerHTML =
      '管理端：<a href="./admin-login.html">后台登录</a> · 后台首页 <a href="./admin-index.html">admin-index.html</a>';
    lv_footer.appendChild(lv_line);
  }

  if (lv_document.readyState === "loading") {
    lv_document.addEventListener("DOMContentLoaded", lv_append_footer_admin);
  } else {
    lv_append_footer_admin();
  }

  console.log("[lv_topbar] 导航已渲染，当前页面：", lv_current, "登录状态：", lv_is_login);
})(window, document);
