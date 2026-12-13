/*
  姓名：【吕淼】 | 学号：【24001010930】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：传统非遗文化首页脚本（导航登录态、非遗百科、传承人、地图探索、资讯中心、
            非遗文创筛选、滚动淡入；数据来自 /api/lv_heritage/list 与 /api/lv_master/list）
*/

(function (lv_window, lv_document) {
  "use strict";

  const lv_esc = function (lv_value) {
    return lv_window.lv_escape_html(lv_value);
  };

  const lv_state = {
    heritage: [],
    masters: [],
    baike_cat: "全部",
    baike_kw: "",
    master_level: "全部",
    master_kw: "",
    map_filter: "全部",
    news_type: "全部",
    craft_size: "全部",
    craft_style: "全部",
    chart: null,
    chart_inited: false
  };

  /* 分类 → 类别 / 图标 / 列入年份 */
  const lv_cate_meta = {
    "剪纸": { cat: "传统美术", icon: '<svg class="lv_icon_svg" aria-hidden="true" focusable="false"><use href="./images/lv_icons.svg#icon-chufangyongpin-jiandao"></use></svg>', year: 2006 },
    "刺绣": { cat: "传统美术", icon: '<svg class="lv_icon_svg" aria-hidden="true" focusable="false"><use href="./images/lv_icons.svg#icon-huiyuanzhongxin-cixiu"></use></svg>', year: 2006 },
    "皮影": { cat: "传统戏剧", icon: '<svg class="lv_icon_svg" aria-hidden="true" focusable="false"><use href="./images/lv_icons.svg#icon-piying"></use></svg>', year: 2006 },
    "陶瓷": { cat: "传统技艺", icon: '<svg class="lv_icon_svg" aria-hidden="true" focusable="false"><use href="./images/lv_icons.svg#icon-taoci1"></use></svg>', year: 2006 },
    "木版年画": { cat: "传统美术", icon: '<svg class="lv_icon_svg" aria-hidden="true" focusable="false"><use href="./images/lv_icons.svg#icon-hualang"></use></svg>', year: 2006 },
    "泥塑": { cat: "传统美术", icon: '<svg class="lv_icon_svg" aria-hidden="true" focusable="false"><use href="./images/lv_icons.svg#icon-icon-test"></use></svg>', year: 2006 },
    "漆器": { cat: "传统技艺", icon: '<svg class="lv_icon_svg" aria-hidden="true" focusable="false"><use href="./images/lv_icons.svg#icon-icon-designer"></use></svg>', year: 2006 },
    "竹编": { cat: "传统技艺", icon: '<svg class="lv_icon_svg" aria-hidden="true" focusable="false"><use href="./images/lv_icons.svg#icon-gouwulan"></use></svg>', year: 2006 },
    "织锦": { cat: "传统技艺", icon: '<svg class="lv_icon_svg" aria-hidden="true" focusable="false"><use href="./images/lv_icons.svg#icon-zhenzhi"></use></svg>', year: 2006 },
    "扎染": { cat: "传统技艺", icon: '<svg class="lv_icon_svg" aria-hidden="true" focusable="false"><use href="./images/lv_icons.svg#icon-zaranjuhua"></use></svg>', year: 2006 },
    "风筝": { cat: "传统技艺", icon: '<svg class="lv_icon_svg" aria-hidden="true" focusable="false"><use href="./images/lv_icons.svg#icon-fengzheng"></use></svg>', year: 2006 },
    "灯彩": { cat: "民俗", icon: '<svg class="lv_icon_svg" aria-hidden="true" focusable="false"><use href="./images/lv_icons.svg#icon-icon-test1"></use></svg>', year: 2006 },
    "玉雕": { cat: "传统美术", icon: '<svg class="lv_icon_svg" aria-hidden="true" focusable="false"><use href="./images/lv_icons.svg#icon-yuqi"></use></svg>', year: 2006 },
    "木雕": { cat: "传统美术", icon: '<svg class="lv_icon_svg" aria-hidden="true" focusable="false"><use href="./images/lv_icons.svg#icon-pine"></use></svg>', year: 2006 },
    "砖雕": { cat: "传统美术", icon: '<svg class="lv_icon_svg" aria-hidden="true" focusable="false"><use href="./images/lv_icons.svg#icon-huxinggaizao-"></use></svg>', year: 2014 },
    "面塑": { cat: "传统美术", icon: '<svg class="lv_icon_svg" aria-hidden="true" focusable="false"><use href="./images/lv_icons.svg#icon-a-huaban1"></use></svg>', year: 2008 },
    "糖画": { cat: "传统美术", icon: '<svg class="lv_icon_svg" aria-hidden="true" focusable="false"><use href="./images/lv_icons.svg#icon-dianxingyingxiang"></use></svg>', year: 2008 },
    "古琴": { cat: "传统音乐", icon: '<svg class="lv_icon_svg" aria-hidden="true" focusable="false"><use href="./images/lv_icons.svg#icon-guqin"></use></svg>', year: 2006 },
    "戏曲": { cat: "传统戏剧", icon: '<svg class="lv_icon_svg" aria-hidden="true" focusable="false"><use href="./images/lv_icons.svg#icon-xiqu"></use></svg>', year: 2006 },
    "传统医药": { cat: "传统医药", icon: '<svg class="lv_icon_svg" aria-hidden="true" focusable="false"><use href="./images/lv_icons.svg#icon-faxian-jiudatizhi-cha01"></use></svg>', year: 2006 }
  };

  const lv_level_class = {
    "国家级": "lv_tag--national",
    "省级": "lv_tag--province",
    "市级": "lv_tag--city",
    "县区级": "lv_tag--county"
  };

  /* ---------------- 通用 ---------------- */
  function lv_level_tag(lv_level) {
    if (!lv_level) {
      return "";
    }
    const lv_cls = lv_level_class[lv_level] || "lv_tag--city";
    return '<span class="lv_tag ' + lv_cls + '">' + lv_esc(lv_level) + "</span>";
  }

  function lv_meta_of(lv_item) {
    const lv_cate_name = String(lv_item.cate_name || "").trim();
    if (lv_cate_meta[lv_cate_name]) {
      return lv_cate_meta[lv_cate_name];
    }
    const lv_title = String(lv_item.title || "");
    const lv_keys = Object.keys(lv_cate_meta);
    for (let lv_i = 0; lv_i < lv_keys.length; lv_i++) {
      if (lv_title.indexOf(lv_keys[lv_i]) > -1) {
        return lv_cate_meta[lv_keys[lv_i]];
      }
    }
    return { cat: "传统美术", icon: "📂", year: 2006 };
  }

  function lv_year_text(lv_year, lv_level) {
    if (lv_level === "国家级") {
      return lv_year + "年列入" + (lv_year === 2006 ? "首批" : "") + "国家级非遗";
    }
    return lv_year + "年列入" + (lv_level || "各级") + "非遗";
  }

  /* =====================================================
     导航：滚动阴影、移动端菜单、登录态
     ===================================================== */
  function lv_init_navbar() {
    const lv_navbar = lv_document.getElementById("lv_navbar");
    const lv_menu_btn = lv_document.getElementById("lv_navbar_menu_btn");
    const lv_mobile = lv_document.getElementById("lv_navbar_mobile");

    if (lv_navbar) {
      const lv_on_scroll = function () {
        lv_navbar.classList.toggle("is_scrolled", lv_window.scrollY > 10);
      };
      lv_on_scroll();
      lv_window.addEventListener("scroll", lv_on_scroll, { passive: true });
    }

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

    lv_render_auth();
  }

  function lv_render_auth() {
    const lv_guest = lv_document.getElementById("lv_navbar_guest");
    const lv_user_box = lv_document.getElementById("lv_navbar_user");
    const lv_mobile_auth = lv_document.getElementById("lv_navbar_mobile_auth");
    const lv_token = lv_window.localStorage.getItem("lv_token") || "";
    const lv_user = lv_window.lv_api ? lv_window.lv_api.getUser() : null;

    if (lv_token && lv_user && lv_user.username) {
      if (lv_guest) {
        lv_guest.style.display = "none";
      }
      if (lv_user_box) {
        lv_user_box.classList.add("is_show");
      }
      const lv_avatar = lv_document.getElementById("lv_nav_user_avatar");
      const lv_name = lv_document.getElementById("lv_nav_user_name");
      const lv_initial = String(lv_user.username).charAt(0).toUpperCase();
      if (lv_avatar) {
        lv_avatar.textContent = lv_initial;
      }
      if (lv_name) {
        lv_name.textContent = lv_user.username;
      }
      if (lv_mobile_auth) {
        lv_mobile_auth.innerHTML =
          '<a class="lv_nav_btn lv_nav_btn--ghost" href="./profile.html">个人中心</a>' +
          '<button class="lv_nav_btn lv_nav_btn--gold" type="button" id="lv_nav_mobile_logout">退出登录</button>';
      }
      lv_bind_logout("lv_nav_logout");
      lv_bind_logout("lv_nav_mobile_logout");
      lv_bind_user_dropdown();
    } else {
      if (lv_guest) {
        lv_guest.style.display = "";
      }
      if (lv_user_box) {
        lv_user_box.classList.remove("is_show");
      }
      if (lv_mobile_auth) {
        lv_mobile_auth.innerHTML =
          '<a class="lv_nav_btn lv_nav_btn--ghost" href="./login.html">登 录</a>' +
          '<a class="lv_nav_btn lv_nav_btn--gold" href="./register.html">注 册</a>';
      }
    }
  }

  function lv_bind_logout(lv_id) {
    const lv_btn = lv_document.getElementById(lv_id);
    if (!lv_btn) {
      return;
    }
    lv_btn.addEventListener("click", function () {
      if (lv_window.lv_api) {
        lv_window.lv_api.clearAuth();
      } else {
        lv_window.localStorage.removeItem("lv_token");
        lv_window.localStorage.removeItem("lv_user");
      }
      console.log("[lv_index] 已退出登录");
      lv_window.location.reload();
    });
  }

  function lv_bind_user_dropdown() {
    const lv_btn = lv_document.getElementById("lv_nav_user_btn");
    const lv_dropdown = lv_document.getElementById("lv_nav_dropdown");
    if (!lv_btn || !lv_dropdown) {
      return;
    }
    lv_btn.addEventListener("click", function (lv_event) {
      lv_event.stopPropagation();
      const lv_open = lv_dropdown.classList.toggle("is_open");
      lv_btn.setAttribute("aria-expanded", lv_open ? "true" : "false");
    });
    lv_dropdown.addEventListener("click", function (lv_event) {
      lv_event.stopPropagation();
    });
    lv_document.addEventListener("click", function () {
      lv_dropdown.classList.remove("is_open");
      lv_btn.setAttribute("aria-expanded", "false");
    });
  }

  /* =====================================================
     03 非遗百科
     ===================================================== */
  function lv_baike_card(lv_item) {
    const lv_meta = lv_meta_of(lv_item);
    const lv_level = lv_item.level || "";
    return (
      '<a class="lv_baike_card" href="./detail.html?id=' + encodeURIComponent(lv_item.id) + '">' +
        '<div class="lv_baike_icon" aria-hidden="true">' + lv_meta.icon + "</div>" +
        '<h3 class="lv_baike_title">' + lv_esc(lv_item.title || "未命名项目") + "</h3>" +
        '<div class="lv_baike_tags">' +
          '<span class="lv_tag lv_tag--cat">' + lv_esc(lv_item.cate_name || "非遗") + "</span>" +
          lv_level_tag(lv_level) +
        "</div>" +
        '<p class="lv_baike_meta">📍 ' + lv_esc(lv_item.area || "地区待补充") +
          " · " + lv_esc(lv_year_text(lv_meta.year, lv_level)) + "</p>" +
      "</a>"
    );
  }

  function lv_render_baike() {
    const lv_grid = lv_document.getElementById("lv_baike_grid");
    const lv_empty = lv_document.getElementById("lv_baike_empty");
    const lv_count = lv_document.getElementById("lv_baike_count");
    if (!lv_grid) {
      return;
    }

    let lv_items = lv_state.heritage.slice();
    if (lv_state.baike_cat !== "全部") {
      lv_items = lv_items.filter(function (lv_item) {
        return (lv_item.cate_name || "") === lv_state.baike_cat;
      });
    }
    if (lv_state.baike_kw) {
      const lv_kw = lv_state.baike_kw.toLowerCase();
      lv_items = lv_items.filter(function (lv_item) {
        return (
          String(lv_item.title || "").toLowerCase().indexOf(lv_kw) > -1 ||
          String(lv_item.area || "").toLowerCase().indexOf(lv_kw) > -1
        );
      });
    }

    if (lv_count) {
      lv_count.textContent = String(lv_items.length);
    }
    if (!lv_items.length) {
      lv_grid.innerHTML = "";
      if (lv_empty) {
        lv_empty.hidden = false;
      }
      return;
    }
    if (lv_empty) {
      lv_empty.hidden = true;
    }
    lv_grid.innerHTML = lv_items.map(lv_baike_card).join("");
  }

  async function lv_load_heritage() {
    try {
      const lv_res = await lv_window.lv_api.get("/api/lv_heritage/list", { page: 1, size: 50 });
      console.log("[lv_index] 非遗项目接口返回：", lv_res);
      if (!lv_res || lv_res.code !== 0 || !lv_res.data) {
        throw new Error((lv_res && lv_res.msg) || "非遗项目接口返回异常");
      }
      lv_state.heritage = Array.isArray(lv_res.data.list) ? lv_res.data.list : [];
      lv_render_baike();
      lv_render_map_provinces();
    } catch (lv_err) {
      console.error("[lv_index] 非遗项目加载失败：", lv_err);
      const lv_grid = lv_document.getElementById("lv_baike_grid");
      if (lv_grid) {
        lv_grid.innerHTML =
          '<div class="lv_empty" style="grid-column:1/-1;"><div class="lv_empty_icon">📂</div>' +
          "<p>非遗项目数据加载失败，请稍后重试</p></div>";
      }
      const lv_count = lv_document.getElementById("lv_baike_count");
      if (lv_count) {
        lv_count.textContent = "--";
      }
    }
  }

  /* =====================================================
     04 非遗传承人
     ===================================================== */
  function lv_master_card(lv_item) {
    const lv_name = lv_item.name || "未知";
    const lv_initial = lv_esc(String(lv_name).charAt(0));
    const lv_avatar = lv_item.avatar
      ? '<img src="' + lv_esc(lv_item.avatar) + '" alt="' + lv_esc(lv_name) + '" loading="lazy" ' +
        "onerror=\"this.parentNode.textContent='" + lv_initial + "'\" />"
      : "";
    return (
      '<article class="lv_master_card">' +
        '<div class="lv_master_head">' +
          '<div class="lv_master_avatar">' + (lv_avatar || lv_initial) + "</div>" +
        "</div>" +
        '<div class="lv_master_body">' +
          '<h3 class="lv_master_name">' + lv_esc(lv_name) + "</h3>" +
          '<p class="lv_master_project">' + lv_esc(lv_item.heritage_title || "非遗项目待补充") + "</p>" +
          '<div class="lv_master_tags">' +
            lv_level_tag(lv_item.level || "") +
            '<span class="lv_tag lv_tag--area">📍 ' + lv_esc(lv_item.area || "地区待补充") + "</span>" +
          "</div>" +
          '<p class="lv_master_honor">' + lv_esc(lv_item.honor || "荣誉待补充") + "</p>" +
        "</div>" +
      "</article>"
    );
  }

  function lv_render_masters() {
    const lv_grid = lv_document.getElementById("lv_master_grid");
    const lv_empty = lv_document.getElementById("lv_master_empty");
    const lv_count = lv_document.getElementById("lv_master_count");
    if (!lv_grid) {
      return;
    }

    let lv_items = lv_state.masters.slice();
    if (lv_state.master_level !== "全部") {
      lv_items = lv_items.filter(function (lv_item) {
        return (lv_item.level || "") === lv_state.master_level;
      });
    }
    if (lv_state.master_kw) {
      const lv_kw = lv_state.master_kw.toLowerCase();
      lv_items = lv_items.filter(function (lv_item) {
        return (
          String(lv_item.name || "").toLowerCase().indexOf(lv_kw) > -1 ||
          String(lv_item.heritage_title || "").toLowerCase().indexOf(lv_kw) > -1 ||
          String(lv_item.area || "").toLowerCase().indexOf(lv_kw) > -1
        );
      });
    }

    if (lv_count) {
      lv_count.textContent = String(lv_items.length);
    }
    if (!lv_items.length) {
      lv_grid.innerHTML = "";
      if (lv_empty) {
        lv_empty.hidden = false;
      }
      return;
    }
    if (lv_empty) {
      lv_empty.hidden = true;
    }

    const lv_show_all = lv_state.master_level !== "全部" || lv_state.master_kw !== "";
    const lv_render_list = lv_show_all ? lv_items : lv_items.slice(0, 8);
    lv_grid.innerHTML = lv_render_list.map(lv_master_card).join("");
  }

  async function lv_load_masters() {
    try {
      const lv_res = await lv_window.lv_api.get("/api/lv_master/list", { page: 1, size: 50 });
      console.log("[lv_index] 传承人接口返回：", lv_res);
      if (!lv_res || lv_res.code !== 0 || !lv_res.data) {
        throw new Error((lv_res && lv_res.msg) || "传承人接口返回异常");
      }
      lv_state.masters = Array.isArray(lv_res.data.list) ? lv_res.data.list : [];
      lv_render_masters();
    } catch (lv_err) {
      console.error("[lv_index] 传承人加载失败：", lv_err);
      const lv_grid = lv_document.getElementById("lv_master_grid");
      if (lv_grid) {
        lv_grid.innerHTML =
          '<div class="lv_empty" style="grid-column:1/-1;"><div class="lv_empty_icon">👤</div>' +
          "<p>传承人数据加载失败，请稍后重试</p></div>";
      }
      const lv_count = lv_document.getElementById("lv_master_count");
      if (lv_count) {
        lv_count.textContent = "--";
      }
    }
  }

  /* =====================================================
     06 地图探索
     ===================================================== */
  const lv_heritage_regions = [
    { name: "北京", icon: "🏯", province: "北京市", cats: ["传统美术", "民俗"], items: ["北京砖雕", "古琴艺术", "同仁堂中医药文化"] },
    { name: "苏州", icon: "🪡", province: "江苏省", cats: ["传统美术", "戏剧曲艺"], items: ["苏绣", "苏州玉雕", "昆曲"] },
    { name: "景德镇", icon: "🏺", province: "江西省", cats: ["传统技艺"], items: ["景德镇手工制瓷技艺"] },
    { name: "天津", icon: "🖼️", province: "天津市", cats: ["传统美术"], items: ["杨柳青木版年画", "天津面塑"] },
    { name: "潍坊", icon: "🪁", province: "山东省", cats: ["传统技艺"], items: ["潍坊风筝制作技艺"] },
    { name: "自贡", icon: "🏮", province: "四川省", cats: ["民俗"], items: ["自贡灯会"] },
    { name: "成都", icon: "🎨", province: "四川省", cats: ["传统美术"], items: ["成都糖画"] },
    { name: "大理", icon: "🌀", province: "云南省", cats: ["传统技艺"], items: ["大理白族扎染技艺"] }
  ];

  const lv_province_rules = [
    { name: "北京市", keys: ["北京"] },
    { name: "天津市", keys: ["天津"] },
    { name: "河北省", keys: ["河北"] },
    { name: "江苏省", keys: ["江苏"] },
    { name: "浙江省", keys: ["浙江"] },
    { name: "江西省", keys: ["江西"] },
    { name: "山东省", keys: ["山东"] },
    { name: "陕西省", keys: ["陕西"] },
    { name: "云南省", keys: ["云南"] },
    { name: "四川省", keys: ["四川"] }
  ];

  function lv_province_of(lv_area) {
    const lv_text = String(lv_area || "");
    for (let lv_i = 0; lv_i < lv_province_rules.length; lv_i++) {
      const lv_rule = lv_province_rules[lv_i];
      for (let lv_j = 0; lv_j < lv_rule.keys.length; lv_j++) {
        if (lv_text.indexOf(lv_rule.keys[lv_j]) > -1) {
          return lv_rule.name;
        }
      }
    }
    return "";
  }

  function lv_render_map_regions() {
    const lv_grid = lv_document.getElementById("lv_region_grid");
    const lv_count = lv_document.getElementById("lv_map_count");
    if (!lv_grid) {
      return;
    }

    const lv_items = lv_heritage_regions.filter(function (lv_region) {
      return lv_state.map_filter === "全部" || lv_region.cats.indexOf(lv_state.map_filter) > -1;
    });

    if (lv_count) {
      lv_count.textContent = String(lv_items.length);
    }

    if (!lv_items.length) {
      lv_grid.innerHTML =
        '<div class="lv_empty" style="grid-column:1/-1;"><div class="lv_empty_icon">🗺️</div>' +
        "<p>暂无该类型的非遗重镇</p></div>";
      return;
    }

    lv_grid.innerHTML = lv_items.map(function (lv_region) {
      const lv_tags = lv_region.items.map(function (lv_name) {
        return '<span class="lv_region_tag">' + lv_esc(lv_name) + "</span>";
      }).join("");
      return (
        '<article class="lv_region_card">' +
          '<div class="lv_region_head">' +
            '<span class="lv_region_icon" aria-hidden="true">' + lv_region.icon + "</span>" +
            '<span class="lv_region_name">' + lv_esc(lv_region.name) + "</span>" +
          "</div>" +
          '<div class="lv_region_province">📍 ' + lv_esc(lv_region.province) + "</div>" +
          '<div class="lv_region_tags">' + lv_tags + "</div>" +
          '<div class="lv_region_count">' + lv_region.items.length + " 个项目</div>" +
        "</article>"
      );
    }).join("");
  }

  function lv_map_counts() {
    const lv_counts = {};
    lv_province_rules.forEach(function (lv_rule) {
      lv_counts[lv_rule.name] = 0;
    });
    lv_state.heritage.forEach(function (lv_item) {
      const lv_name = lv_province_of(lv_item.area);
      if (lv_name) {
        lv_counts[lv_name] += 1;
      }
    });
    return lv_counts;
  }

  async function lv_init_map_chart() {
    if (lv_state.chart_inited) {
      return;
    }
    lv_state.chart_inited = true;

    const lv_el = lv_document.getElementById("lv_map_chart");
    const lv_fallback = lv_document.getElementById("lv_map_fallback");
    const lv_fallback_text = lv_document.getElementById("lv_map_fallback_text");

    if (!lv_el) {
      return;
    }
    if (!lv_window.echarts) {
      console.error("[lv_index] ECharts 未加载，保留地区卡片视图");
      if (lv_fallback) {
        lv_fallback.hidden = false;
      }
      if (lv_fallback_text) {
        lv_fallback_text.textContent = "地图组件未能加载，可浏览下方非遗重镇卡片";
      }
      return;
    }

    try {
      const lv_resp = await lv_window.fetch("./js/lv_china_geo.json");
      if (!lv_resp.ok) {
        throw new Error("中国地图数据请求失败，HTTP " + lv_resp.status);
      }
      const lv_geo = await lv_resp.json();
      lv_window.echarts.registerMap("lv_china_home", lv_geo);
      console.log("[lv_index] 中国地图数据注册成功");

      const lv_counts = lv_map_counts();
      let lv_max = 1;
      Object.keys(lv_counts).forEach(function (lv_name) {
        if (lv_counts[lv_name] > lv_max) {
          lv_max = lv_counts[lv_name];
        }
      });

      lv_state.chart = lv_window.echarts.init(lv_el, null, { renderer: "canvas" });
      lv_state.chart.setOption({
        backgroundColor: "transparent",
        tooltip: {
          trigger: "item",
          backgroundColor: "rgba(43, 29, 22, 0.92)",
          borderColor: "rgba(200, 150, 62, 0.6)",
          borderWidth: 1,
          padding: [8, 12],
          textStyle: { color: "#fdf6e8", fontSize: 13 },
          formatter: function (lv_params) {
            const lv_name = lv_params && lv_params.name ? lv_params.name : "";
            return (
              '<div style="font-weight:700;letter-spacing:1px;">' + lv_esc(lv_name) + "</div>" +
              '<div style="font-size:12px;">' + (lv_counts[lv_name] || 0) + " 个项目</div>"
            );
          }
        },
        visualMap: {
          min: 0,
          max: lv_max,
          left: 18,
          bottom: 12,
          orient: "horizontal",
          itemWidth: 120,
          itemHeight: 12,
          text: ["多", "少"],
          textStyle: { color: "#6f5c4c", fontSize: 12 },
          inRange: { color: ["#f7ecd4", "#e7c07a", "#c9553f", "#8c1a14"] },
          calculable: false,
          precision: 0
        },
        series: [
          {
            name: "非遗项目",
            type: "map",
            map: "lv_china_home",
            roam: false,
            selectedMode: false,
            zoom: 1,
            layoutCenter: ["50%", "50%"],
            layoutSize: "90%",
            label: { show: false },
            itemStyle: {
              areaColor: "#efe4d0",
              borderColor: "rgba(200, 150, 62, 0.55)",
              borderWidth: 0.8
            },
            emphasis: {
              label: { show: true, color: "#fdf6e8", fontSize: 12 },
              itemStyle: { areaColor: "#c9a227", borderColor: "#f3e6cc" }
            },
            data: lv_province_rules.map(function (lv_rule) {
              return { name: lv_rule.name, value: lv_counts[lv_rule.name] || 0 };
            })
          }
        ]
      });

      if (lv_fallback) {
        lv_fallback.hidden = true;
      }
      console.log("[lv_index] 首页地图初始化完成");
    } catch (lv_err) {
      console.error("[lv_index] 地图初始化失败，保留地区卡片：", lv_err);
      if (lv_fallback) {
        lv_fallback.hidden = false;
      }
      if (lv_fallback_text) {
        lv_fallback_text.textContent = "地图数据加载失败，可浏览下方非遗重镇卡片";
      }
    }
  }

  function lv_render_map_provinces() {
    if (lv_state.chart_inited && lv_state.chart) {
      lv_state.chart.dispose();
      lv_state.chart = null;
      lv_state.chart_inited = false;
      lv_init_map_chart();
    }
  }

  function lv_map_near_viewport() {
    const lv_box = lv_document.querySelector(".lv_map_box");
    if (!lv_box) {
      return false;
    }
    const lv_rect = lv_box.getBoundingClientRect();
    const lv_height = lv_window.innerHeight || 0;
    return lv_rect.top < lv_height + 200 && lv_rect.bottom > -200;
  }

  function lv_observe_map() {
    const lv_box = lv_document.querySelector(".lv_map_box");
    if (!lv_box) {
      return;
    }
    if (!("IntersectionObserver" in lv_window)) {
      lv_init_map_chart();
      return;
    }
    const lv_observer = new lv_window.IntersectionObserver(function (lv_entries) {
      lv_entries.forEach(function (lv_entry) {
        if (lv_entry.isIntersecting) {
          lv_observer.disconnect();
          lv_init_map_chart();
        }
      });
    }, { threshold: 0.15 });
    lv_observer.observe(lv_box);

    /* 兜底：可见性回调未触发但地图已在视口附近时，延迟初始化 */
    lv_window.setTimeout(function () {
      if (!lv_state.chart_inited && lv_map_near_viewport()) {
        lv_observer.disconnect();
        lv_init_map_chart();
      }
    }, 2500);
  }

  /* =====================================================
     07 资讯中心
     ===================================================== */
  const lv_news_list = [
    {
      type: "政策要闻",
      date: "2026-12-01",
      title: "中餐列入人类非物质文化遗产代表作名录",
      summary: "联合国教科文组织相关会议审议通过，中餐作为中华饮食文化的代表列入人类非物质文化遗产代表作名录。",
      source: "https://www.ihchina.cn/news_details/31733.html",
      source_name: "ihchina.cn"
    },
    {
      type: "政策要闻",
      date: "2026-11-30",
      title: "第21届非遗大会在厦门开幕",
      summary: "第21届非物质文化遗产大会在福建厦门开幕，来自各地的非遗保护工作者与传承人围绕保护实践展开交流。",
      source: "https://www.ihchina.cn/news_details/31732.html",
      source_name: "ihchina.cn"
    },
    {
      type: "人物故事",
      date: "2026-06-26",
      title: "2025中国非遗年度新闻人物揭晓",
      summary: "2025中国非遗年度新闻人物正式揭晓，多位长期坚守一线的非遗传承人与保护工作者获得表彰。",
      source: "https://www.cflac.org.cn/new_zixun/202606/t20260626_1366895.html",
      source_name: "cflac.org.cn"
    },
    {
      type: "传承动态",
      date: "2026-06-13",
      title: "2026年文化和自然遗产日活动举办",
      summary: "2026年文化和自然遗产日期间，各地围绕非遗展示、体验与传播开展形式多样的主题活动。",
      source: "https://www.news.cn/local/20260613/864e5a7a09f54b46bab85c8f564d92d2/c.html",
      source_name: "news.cn"
    },
    {
      type: "传承动态",
      date: "2026-11-25",
      title: "中国活字印刷术保护成果展举办",
      summary: "中国活字印刷术保护成果展集中展示木活字印刷技艺的抢救记录、传承实践与创新应用成果。",
      source: "https://www.ihchina.cn/news2_details/31726.html",
      source_name: "ihchina.cn"
    },
    {
      type: "深度报道",
      date: "2025-02-11",
      title: "首个“非遗版”春节年味更浓",
      summary: "春节申遗成功后的首个“非遗版”春节，各地年俗、灯会与非遗展演让传统年味更加浓郁。",
      source: "https://www.news.cn/politics/20250211/f0ec8f53afd44a8eada97d608978bee2/c.html",
      source_name: "news.cn"
    }
  ];

  const lv_news_type_class = {
    "政策要闻": "lv_news_type--policy",
    "传承动态": "lv_news_type--dynamic",
    "人物故事": "lv_news_type--person",
    "深度报道": "lv_news_type--deep"
  };

  function lv_render_news() {
    const lv_grid = lv_document.getElementById("lv_news_grid");
    const lv_empty = lv_document.getElementById("lv_news_empty");
    const lv_count = lv_document.getElementById("lv_news_count");
    if (!lv_grid) {
      return;
    }

    const lv_items = lv_news_list.filter(function (lv_item) {
      return lv_state.news_type === "全部" || lv_item.type === lv_state.news_type;
    });

    if (lv_count) {
      lv_count.textContent = String(lv_items.length);
    }
    if (!lv_items.length) {
      lv_grid.innerHTML = "";
      if (lv_empty) {
        lv_empty.hidden = false;
      }
      return;
    }
    if (lv_empty) {
      lv_empty.hidden = true;
    }

    lv_grid.innerHTML = lv_items.map(function (lv_item) {
      const lv_cls = lv_news_type_class[lv_item.type] || "lv_news_type--dynamic";
      return (
        '<article class="lv_news_card">' +
          '<div class="lv_news_top">' +
            '<span class="lv_news_type ' + lv_cls + '">' + lv_esc(lv_item.type) + "</span>" +
            '<span class="lv_news_date">' + lv_esc(lv_item.date) + "</span>" +
          "</div>" +
          '<h3 class="lv_news_title">' + lv_esc(lv_item.title) + "</h3>" +
          '<p class="lv_news_summary">' + lv_esc(lv_item.summary) + "</p>" +
          '<a class="lv_news_source" href="' + lv_esc(lv_item.source) + '" target="_blank" rel="noopener">' +
            "查看来源 <span>· " + lv_esc(lv_item.source_name) + "</span> →</a>" +
        "</article>"
      );
    }).join("");
  }

  /* =====================================================
     08 非遗文创集
     ===================================================== */
  const lv_craft_list = [
    { name: "蔚县剪纸灯饰", style: "剪纸", cat: "传统美术", size: "60×60cm", w: 60, h: 60, level: "国家级", artist: "周淑英", img: "./images/lv_craft_01.jpg" },
    { name: "苏绣团扇", style: "刺绣", cat: "传统美术", size: "32×48cm", w: 32, h: 48, level: "国家级", artist: "姚建萍", img: "./images/lv_craft_02.jpg" },
    { name: "景德镇手工茶器", style: "陶瓷", cat: "传统技艺", size: "25×15cm", w: 25, h: 15, level: "国家级", artist: "王锡良", img: "./images/lv_craft_03.jpg" },
    { name: "杨柳青木版年画礼盒", style: "年画", cat: "传统美术", size: "45×30cm", w: 45, h: 30, level: "国家级", artist: "霍庆有", img: "./images/lv_craft_04.jpg" },
    { name: "潍坊风筝", style: "风筝", cat: "传统技艺", size: "110×80cm", w: 110, h: 80, level: "市级", artist: "王永训", img: "./images/lv_craft_05.jpg" },
    { name: "南京云锦丝巾", style: "织锦", cat: "传统技艺", size: "90×90cm", w: 90, h: 90, level: "国家级", artist: "周双喜", img: "./images/lv_craft_06.jpg" },
    { name: "自贡灯会灯组", style: "灯彩", cat: "民俗", size: "220×150cm", w: 220, h: 150, level: "国家级", artist: "胡德芳", img: "./images/lv_craft_07.jpg" },
    { name: "苏州玉雕摆件", style: "玉雕", cat: "传统美术", size: "18×12cm", w: 18, h: 12, level: "国家级", artist: "蒋喜", img: "./images/lv_craft_08.jpg" }
  ];

  function lv_craft_size_match(lv_item) {
    const lv_max = Math.max(lv_item.w, lv_item.h);
    if (lv_state.craft_size === "全部") {
      return true;
    }
    if (lv_state.craft_size === "1-100") {
      return lv_max > 1 && lv_max <= 100;
    }
    if (lv_state.craft_size === "100-200") {
      return lv_max > 100 && lv_max <= 200;
    }
    if (lv_state.craft_size === "200-300") {
      return lv_max > 200 && lv_max <= 300;
    }
    if (lv_state.craft_size === "300-") {
      return lv_max > 300;
    }
    return true;
  }

  function lv_render_craft() {
    const lv_grid = lv_document.getElementById("lv_craft_grid");
    const lv_empty = lv_document.getElementById("lv_craft_empty");
    if (!lv_grid) {
      return;
    }

    const lv_items = lv_craft_list.filter(function (lv_item) {
      const lv_size_ok = lv_craft_size_match(lv_item);
      const lv_style_ok = lv_state.craft_style === "全部" || lv_item.style === lv_state.craft_style;
      return lv_size_ok && lv_style_ok;
    });

    if (!lv_items.length) {
      lv_grid.innerHTML = "";
      if (lv_empty) {
        lv_empty.hidden = false;
      }
      return;
    }
    if (lv_empty) {
      lv_empty.hidden = true;
    }

    lv_grid.innerHTML = lv_items.map(function (lv_item) {
      return (
        '<article class="lv_craft_card">' +
          '<div class="lv_craft_img">' +
            '<img src="' + lv_esc(lv_item.img) + '" alt="' + lv_esc(lv_item.name) + '" loading="lazy" />' +
            '<span class="lv_craft_badge">' + lv_esc(lv_item.level) + "</span>" +
          "</div>" +
          '<div class="lv_craft_body">' +
            '<h3 class="lv_craft_name">' + lv_esc(lv_item.name) + "</h3>" +
            '<div class="lv_craft_meta">' +
              '<span class="lv_tag lv_tag--cat">' + lv_esc(lv_item.style) + "</span>" +
              '<span class="lv_tag lv_tag--area">' + lv_esc(lv_item.cat) + "</span>" +
              '<span class="lv_tag lv_tag--city">' + lv_esc(lv_item.size) + "</span>" +
            "</div>" +
            '<div class="lv_craft_footer">' +
              '<span class="lv_craft_only">仅作展示</span>' +
              '<span class="lv_craft_artist"><span class="lv_craft_artist_avatar">' +
                lv_esc(String(lv_item.artist).charAt(0)) + "</span>" + lv_esc(lv_item.artist) + "</span>" +
            "</div>" +
          "</div>" +
        "</article>"
      );
    }).join("");
  }

  /* =====================================================
     交互绑定
     ===================================================== */
  function lv_bind_pills(lv_id, lv_attr, lv_on_change) {
    const lv_box = lv_document.getElementById(lv_id);
    if (!lv_box) {
      return;
    }
    lv_box.addEventListener("click", function (lv_event) {
      const lv_btn = lv_event.target.closest(".lv_pill");
      if (!lv_btn || !lv_box.contains(lv_btn)) {
        return;
      }
      lv_box.querySelectorAll(".lv_pill").forEach(function (lv_item) {
        lv_item.classList.remove("is_active");
      });
      lv_btn.classList.add("is_active");
      lv_on_change(lv_btn.getAttribute(lv_attr) || "全部");
    });
  }

  function lv_bind_search(lv_id, lv_on_input) {
    const lv_input = lv_document.getElementById(lv_id);
    if (!lv_input) {
      return;
    }
    lv_input.addEventListener("input", function () {
      lv_on_input(lv_input.value.trim());
    });
  }

  function lv_bind_events() {
    lv_bind_search("lv_baike_search", function (lv_kw) {
      lv_state.baike_kw = lv_kw;
      lv_render_baike();
    });
    lv_bind_pills("lv_baike_pills", "data_lv_cat", function (lv_cat) {
      lv_state.baike_cat = lv_cat;
      lv_render_baike();
    });

    lv_bind_search("lv_master_search", function (lv_kw) {
      lv_state.master_kw = lv_kw;
      lv_render_masters();
    });
    lv_bind_pills("lv_master_pills", "data_lv_level", function (lv_level) {
      lv_state.master_level = lv_level;
      lv_render_masters();
    });

    lv_bind_pills("lv_map_pills", "data_lv_map", function (lv_filter) {
      lv_state.map_filter = lv_filter;
      lv_render_map_regions();
    });

    lv_bind_pills("lv_news_pills", "data_lv_news", function (lv_type) {
      lv_state.news_type = lv_type;
      lv_render_news();
    });

    lv_bind_pills("lv_craft_size", "data_lv_size", function (lv_size) {
      lv_state.craft_size = lv_size;
      lv_render_craft();
    });
    lv_bind_pills("lv_craft_style", "data_lv_style", function (lv_style) {
      lv_state.craft_style = lv_style;
      lv_render_craft();
    });

    lv_window.addEventListener("resize", function () {
      if (lv_state.chart) {
        lv_state.chart.resize();
      }
    });
  }

  /* =====================================================
     滚动淡入
     ===================================================== */
  function lv_init_reveal() {
    const lv_items = lv_document.querySelectorAll(".lv_scroll_reveal");
    if (!("IntersectionObserver" in lv_window)) {
      lv_items.forEach(function (lv_item) {
        lv_item.classList.add("is_visible");
      });
      return;
    }
    const lv_observer = new lv_window.IntersectionObserver(function (lv_entries) {
      lv_entries.forEach(function (lv_entry) {
        if (lv_entry.isIntersecting) {
          lv_entry.target.classList.add("is_visible");
          lv_observer.unobserve(lv_entry.target);
        }
      });
    }, { threshold: 0.12 });
    lv_items.forEach(function (lv_item) {
      lv_observer.observe(lv_item);
    });
  }

  /* =====================================================
     初始化
     ===================================================== */
  function lv_init() {
    if (!lv_window.lv_api || !lv_window.lv_util) {
      console.error("[lv_index] 缺少 lv_api.js / lv_util.js 依赖");
      return;
    }
    lv_init_navbar();
    lv_bind_events();
    lv_init_reveal();

    lv_render_map_regions();
    lv_render_news();
    lv_render_craft();

    lv_load_heritage();
    lv_load_masters();
    lv_observe_map();

    console.log("[lv_index] 首页初始化完成");
  }

  if (lv_document.readyState === "loading") {
    lv_document.addEventListener("DOMContentLoaded", lv_init);
  } else {
    lv_init();
  }
})(window, document);

