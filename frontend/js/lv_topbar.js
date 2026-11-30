/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：全站顶部导航栏（统一在此处增删导航项与图标，页面只需放 <div id="lv_topbar"></div>）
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
    { name: "非遗分类", href: "categories.html", icon: "" },
    { name: "项目库", href: "list.html", icon: "", match: ["list.html", "project_detail.html"] },
    { name: "传承人", href: "inheritor.html", icon: "", match: ["inheritor.html", "inheritor_detail.html"] },
    { name: "非遗地图", href: "map.html", icon: "" },
    { name: "技艺流程", href: "craft.html", icon: "" },
    { name: "资讯", href: "news.html", icon: "" },
    { name: "留言", href: "message.html", icon: "" },
    { name: "关于我们", href: "about.html", icon: "" }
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
        '<a class="lv_topbar__brand" href="./index.html">' +
          '<span class="lv_topbar__brand_title">传统非遗文化</span>' +
          '<span class="lv_topbar__brand_sub">吕淼 · 24001010930</span>' +
        "</a>" +
        '<nav aria-label="站点导航"><ul class="lv_topbar__nav">' + lv_links + "</ul></nav>" +
      "</div>" +
    "</header>";

  console.log("[lv_topbar] 导航已渲染，当前页面：", lv_current);
})();
