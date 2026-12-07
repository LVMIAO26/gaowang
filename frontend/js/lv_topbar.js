/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：全站顶部导航栏（深色非遗风，统一在此处增删导航项、搜索框与登录状态操作区）
*/

(function () {
  "use strict";

  /*
    导航配置：
    name  显示文字
    href  目标页面
    icon  iconfont 类名（如 "icon-fenlei"），留空则不显示图标
    match 用于高亮当前页的文件名（详情页可指向所属列表页）
  */
  const lv_nav_items = [
    { name: "首页", href: "index.html", icon: "", match: ["index.html", ""] },
    { name: "非遗百科", href: "categories.html", icon: "", match: ["categories.html"] },
    { name: "项目库", href: "list.html", icon: "", match: ["list.html", "project_detail.html", "detail.html", "search.html"] },
    { name: "传承档案", href: "inheritor.html", icon: "", match: ["inheritor.html", "inheritor_detail.html"] },
    { name: "地图探索", href: "map.html", icon: "", match: ["map.html"] },
    { name: "资讯中心", href: "news.html", icon: "", match: ["news.html"] },
    { name: "非遗文创", href: "craft.html", icon: "", match: ["craft.html"] },
    { name: "AI 助手", href: "ai.html", icon: "", match: ["ai.html"] }
  ];

  const lv_holder = document.getElementById("lv_topbar");
  if (!lv_holder) {
    console.error('[lv_topbar] 页面缺少 <div id="lv_topbar"></div>，导航未渲染');
    return;
  }

  const lv_current = decodeURIComponent(window.location.pathname.split("/").pop()) || "index.html";
  const lv_is_admin = lv_current.indexOf("admin-") === 0;

  function lv_is_active(lv_item) {
    if (lv_is_admin) {
      return false;
    }
    const lv_list = lv_item.match || [lv_item.href];
    return lv_list.indexOf(lv_current) > -1;
  }

  function lv_icon_html(lv_item) {
    if (!lv_item.icon) {
      return "";
    }
    return '<i class="iconfont ' + lv_item.icon + '"></i>';
  }

  function lv_read_user() {
    try {
      return JSON.parse(window.localStorage.getItem("lv_user") || "null");
    } catch (lv_err) {
      console.error("[lv_topbar] 用户信息解析失败：", lv_err);
      return null;
    }
  }

  const lv_links = lv_nav_items
    .map(function (lv_item) {
      const lv_is_ai = lv_item.href === "ai.html";
      const lv_class =
        "lv_topbar__link" +
        (lv_is_ai ? " lv_topbar__link--ai" : "") +
        (lv_is_active(lv_item) ? " lv_topbar__link--active" : "");
      return (
        '<li><a class="' + lv_class + '" href="./' + lv_item.href + '">' +
        lv_icon_html(lv_item) +
        '<span class="lv_topbar__text">' + lv_item.name + "</span></a></li>"
      );
    })
    .join("");

  /* 登录状态决定右侧操作区 */
  const lv_token = window.localStorage.getItem("lv_token") || "";
  const lv_user = lv_read_user();
  let lv_auth_html;
  if (lv_token && lv_user) {
    lv_auth_html =
      '<a class="lv_topbar__btn lv_topbar__btn--ghost lv_topbar__auth" href="./profile.html">个人中心</a>' +
      '<button class="lv_topbar__btn lv_topbar__btn--solid lv_topbar__auth" type="button" data-lv_logout>退出</button>';
  } else {
    lv_auth_html =
      '<a class="lv_topbar__btn lv_topbar__btn--ghost lv_topbar__auth" href="./login.html">登录</a>' +
      '<a class="lv_topbar__btn lv_topbar__btn--solid lv_topbar__auth" href="./register.html">注册</a>';
  }

  lv_holder.outerHTML =
    '<header class="lv_topbar">' +
      '<div class="lv_topbar__inner">' +
        '<a class="lv_topbar__brand" href="./index.html">传统非遗文化</a>' +
        '<nav class="lv_topbar__navwrap" aria-label="站点导航"><ul class="lv_topbar__nav">' + lv_links + "</ul></nav>" +
        '<form class="lv_topbar__search" role="search" data-lv_search>' +
          '<input type="search" name="kw" autocomplete="off" placeholder="搜索非遗项目" aria-label="搜索非遗项目" />' +
          '<button type="submit" aria-label="搜索">搜索</button>' +
        "</form>" +
        '<div class="lv_topbar__actions">' + lv_auth_html + "</div>" +
      "</div>" +
    "</header>";

  /* 搜索：空关键词不跳转，toast 提示 */
  const lv_form = document.querySelector("[data-lv_search]");
  if (lv_form) {
    lv_form.addEventListener("submit", function (lv_event) {
      lv_event.preventDefault();
      const lv_input = lv_form.querySelector("input[name='kw']");
      const lv_kw = (lv_input.value || "").trim();
      if (!lv_kw) {
        console.log("[lv_topbar] 搜索关键词为空，已阻止跳转");
        if (window.lv_util && window.lv_util.lv_toast) {
          window.lv_util.lv_toast("请输入搜索关键词", "error");
        } else {
          lv_input.focus();
        }
        return;
      }
      window.location.href = "./search.html?kw=" + encodeURIComponent(lv_kw);
    });
  }

  /* 退出登录 */
  const lv_logout_btn = document.querySelector("[data-lv_logout]");
  if (lv_logout_btn) {
    lv_logout_btn.addEventListener("click", function () {
      console.log("[lv_topbar] 退出登录");
      if (window.lv_api && window.lv_api.clearAuth) {
        window.lv_api.clearAuth();
      } else {
        window.localStorage.removeItem("lv_token");
        window.localStorage.removeItem("lv_user");
      }
      window.location.reload();
    });
  }

  /* 页脚管理端入口（admin 页面不追加，已存在则跳过） */
  function lv_append_footer_admin() {
    if (lv_is_admin) {
      return;
    }
    const lv_footer = document.querySelector(".lv_footer");
    if (!lv_footer || lv_footer.querySelector(".lv_footer__admin")) {
      return;
    }
    const lv_line = document.createElement("p");
    lv_line.className = "lv_footer__admin";
    lv_line.innerHTML =
      '管理端：<a href="./admin-login.html">后台登录</a> · 后台首页 <a href="./admin-index.html">admin-index.html</a>';
    lv_footer.appendChild(lv_line);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", lv_append_footer_admin);
  } else {
    lv_append_footer_admin();
  }

  console.log("[lv_topbar] 导航已渲染，当前页面：", lv_current, "登录状态：", Boolean(lv_token && lv_user));
})();
