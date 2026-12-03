/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：全站顶部导航栏（深色非遗风，统一在此处增删导航项与图标）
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
  var lv_nav_items = [
    { name: "首页", href: "index.html", icon: "", match: ["index.html", ""] },
    { name: "非遗百科", href: "categories.html", icon: "" },
    { name: "项目库", href: "list.html", icon: "", match: ["list.html", "project_detail.html"] },
    { name: "传承档案", href: "inheritor.html", icon: "", match: ["inheritor.html", "inheritor_detail.html"] },
    { name: "地图探索", href: "map.html", icon: "" },
    { name: "资讯中心", href: "news.html", icon: "" },
    { name: "非遗文创", href: "craft.html", icon: "" }
  ];

  var lv_holder = document.getElementById("lv_topbar");
  if (!lv_holder) {
    console.error("[lv_topbar] 页面缺少 <div id=\"lv_topbar\"></div>，导航未渲染");
    return;
  }

  var lv_current = decodeURIComponent(window.location.pathname.split("/").pop()) || "index.html";

  function lv_is_active(lv_item) {
    var lv_list = lv_item.match || [lv_item.href];
    return lv_list.indexOf(lv_current) > -1;
  }

  function lv_icon_html(lv_item) {
    if (!lv_item.icon) {
      return "";
    }
    return '<i class="iconfont ' + lv_item.icon + '"></i>';
  }

  var lv_links = lv_nav_items
    .map(function (lv_item) {
      var lv_class = "lv_topbar__link" + (lv_is_active(lv_item) ? " lv_topbar__link--active" : "");
      return (
        '<li><a class="' + lv_class + '" href="./' + lv_item.href + '">' +
        lv_icon_html(lv_item) +
        '<span class="lv_topbar__text">' + lv_item.name + "</span></a></li>"
      );
    })
    .join("");

  lv_holder.outerHTML =
    '<header class="lv_topbar">' +
      '<div class="lv_topbar__inner">' +
        '<a class="lv_topbar__brand" href="./index.html">传统非遗文化</a>' +
        '<nav aria-label="站点导航"><ul class="lv_topbar__nav">' + lv_links + "</ul></nav>" +
        '<div class="lv_topbar__actions">' +
          '<button class="lv_topbar__btn lv_topbar__btn--ghost" type="button" data-lv_action="登录">登录</button>' +
          '<button class="lv_topbar__btn lv_topbar__btn--solid" type="button" data-lv_action="注册">注册</button>' +
        "</div>" +
      "</div>" +
    "</header>";

  /* 登录 / 注册暂未开发，点击仅提示 */
  document.querySelectorAll("[data-lv_action]").forEach(function (lv_btn) {
    lv_btn.addEventListener("click", function () {
      console.log("[lv_topbar] 功能待开发：", lv_btn.getAttribute("data-lv_action"));
      window.alert(lv_btn.getAttribute("data-lv_action") + "功能开发中，敬请期待");
    });
  });

  console.log("[lv_topbar] 导航已渲染，当前页面：", lv_current);
})();
