/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：首页脚本（非遗映像轮播、热门非遗、分类入口、底部金色浮尘粒子）
*/

(function (lv_window, lv_document) {
  "use strict";

  const lv_level_class = {
    "国家级": "lv_tag--national",
    "省级": "lv_tag--province",
    "市级": "lv_tag--city"
  };

  /* 等级标签 */
  function lv_level_tag(lv_level) {
    if (!lv_level) {
      return "";
    }
    const lv_cls = lv_level_class[lv_level] || "lv_tag--city";
    return '<span class="lv_tag ' + lv_cls + '">' + lv_window.lv_escape_html(lv_level) + "</span>";
  }

  /* 单个热门项目卡片 */
  function lv_card_html(lv_item) {
    const lv_id = encodeURIComponent(lv_item.id);
    const lv_cover = lv_item.cover_img || "./images/lv_cover_01.svg";
    return (
      '<a class="lv_card_item" href="./detail.html?id=' + lv_id + '">' +
        '<div class="lv_card_item__cover">' +
          '<img src="' + lv_window.lv_escape_html(lv_cover) + '" alt="' + lv_window.lv_escape_html(lv_item.title) + '" loading="lazy" />' +
        "</div>" +
        '<div class="lv_card_item__body">' +
          lv_level_tag(lv_item.level) +
          '<h3 class="lv_card_item__title">' + lv_window.lv_escape_html(lv_item.title) + "</h3>" +
          '<p class="lv_card_item__meta">' + lv_window.lv_escape_html(lv_item.area || "地区待补充") + "</p>" +
          '<p class="lv_card_item__meta lv_home__card_stats">' +
            "<span>浏览 " + (Number(lv_item.view_count) || 0) + "</span>" +
            "<span>收藏 " + (Number(lv_item.collect_num) || 0) + "</span>" +
          "</p>" +
        "</div>" +
      "</a>"
    );
  }

  function lv_skeleton_html(lv_count) {
    let lv_html = "";
    for (let lv_i = 0; lv_i < lv_count; lv_i++) {
      lv_html += '<div class="lv_home__skeleton" aria-hidden="true"></div>';
    }
    return lv_html;
  }

  function lv_placeholder_html(lv_text, lv_href, lv_link_text) {
    return (
      '<div class="lv_home__placeholder"><p>' + lv_window.lv_escape_html(lv_text) + "</p>" +
      (lv_href ? '<a href="' + lv_href + '">' + lv_window.lv_escape_html(lv_link_text || "去逛逛") + "</a>" : "") +
      "</div>"
    );
  }

  /* ---------- 热门非遗 ---------- */
  async function lv_load_hot() {
    const lv_grid = lv_document.getElementById("lv_hot_grid");
    if (!lv_grid) {
      return;
    }
    lv_grid.innerHTML = lv_skeleton_html(8);
    try {
      const lv_res = await lv_window.lv_api.get("/api/lv_heritage/list", { page: 1, size: 8, sort: "hot" });
      console.log("[lv_index] 热门非遗接口返回：", lv_res);
      const lv_list = lv_res && lv_res.code === 0 && lv_res.data ? lv_res.data.list || [] : [];
      if (!lv_list.length) {
        lv_grid.innerHTML = lv_placeholder_html("热门项目暂未开放", "./list.html", "前往项目库");
        return;
      }
      lv_grid.innerHTML = lv_list.map(lv_card_html).join("");
    } catch (lv_err) {
      console.error("[lv_index] 热门非遗加载失败：", lv_err);
      lv_grid.innerHTML = lv_placeholder_html("热门项目加载失败，请稍后重试", "./list.html", "前往项目库");
    }
  }

  /* ---------- 分类入口 ---------- */
  async function lv_load_categories() {
    const lv_box = lv_document.getElementById("lv_cate_pills");
    if (!lv_box) {
      return;
    }
    lv_box.innerHTML = lv_skeleton_html(10);
    try {
      const lv_res = await lv_window.lv_api.get("/api/lv_category/list");
      console.log("[lv_index] 分类接口返回：", lv_res);
      const lv_list = lv_res && lv_res.code === 0 && Array.isArray(lv_res.data) ? lv_res.data : [];
      if (!lv_list.length) {
        lv_box.innerHTML = lv_placeholder_html("分类数据暂未开放", "./categories.html", "进入非遗百科");
        return;
      }
      lv_box.innerHTML = lv_list
        .map(function (lv_item) {
          return (
            '<a class="lv_home__cate" href="./list.html?cate_id=' + encodeURIComponent(lv_item.id) + '">' +
              '<span class="lv_home__cate_name">' + lv_window.lv_escape_html(lv_item.cate_name) + "</span>" +
              '<span class="lv_home__cate_count">' + (Number(lv_item.project_count) || 0) + " 项</span>" +
            "</a>"
          );
        })
        .join("");
    } catch (lv_err) {
      console.error("[lv_index] 分类加载失败：", lv_err);
      lv_box.innerHTML = lv_placeholder_html("分类加载失败，请稍后重试", "./categories.html", "进入非遗百科");
    }
  }

  /* ---------- 非遗映像轮播 ---------- */
  function lv_init_swiper() {
    const lv_box = lv_document.getElementById("lv_home_swiper");
    if (!lv_box) {
      return;
    }
    if (!lv_window.Swiper) {
      lv_box.classList.add("lv_home__swiper--static");
      console.log("[lv_index] 未检测到 Swiper，已降级为静态展示");
      return;
    }
    try {
      new lv_window.Swiper(lv_box, {
        loop: true,
        autoplay: { delay: 4200, disableOnInteraction: false },
        pagination: { el: lv_box.querySelector(".swiper-pagination"), clickable: true },
        speed: 700,
        effect: "slide"
      });
      console.log("[lv_index] 非遗映像轮播初始化完成");
    } catch (lv_err) {
      console.error("[lv_index] 轮播初始化失败，降级为静态展示：", lv_err);
      lv_box.classList.add("lv_home__swiper--static");
    }
  }

  /* ---------- 底部金色浮尘粒子 ---------- */
  function lv_init_particle() {
    const lv_canvas = lv_document.getElementById("lv_particle");
    if (!lv_canvas || !lv_canvas.getContext) {
      return;
    }
    const lv_ctx = lv_canvas.getContext("2d");
    if (!lv_ctx) {
      return;
    }

    const lv_reduce =
      lv_window.matchMedia && lv_window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lv_width = 0;
    let lv_height = 0;
    let lv_dots = [];
    let lv_raf = null;

    function lv_make_dots() {
      const lv_count = Math.max(18, Math.min(54, Math.floor(lv_width / 26)));
      const lv_list = [];
      for (let lv_i = 0; lv_i < lv_count; lv_i++) {
        lv_list.push({
          x: Math.random() * lv_width,
          y: Math.random() * lv_height,
          vx: (Math.random() - 0.5) * 0.18,
          vy: (Math.random() - 0.5) * 0.18,
          r: 0.8 + Math.random() * 1.5,
          a: 0.25 + Math.random() * 0.45
        });
      }
      lv_dots = lv_list;
    }

    function lv_resize() {
      const lv_rect = lv_canvas.getBoundingClientRect();
      const lv_dpr = Math.min(lv_window.devicePixelRatio || 1, 2);
      lv_width = Math.max(1, Math.round(lv_rect.width));
      lv_height = Math.max(1, Math.round(lv_rect.height));
      lv_canvas.width = Math.round(lv_width * lv_dpr);
      lv_canvas.height = Math.round(lv_height * lv_dpr);
      lv_ctx.setTransform(lv_dpr, 0, 0, lv_dpr, 0, 0);
      lv_make_dots();
      lv_draw();
    }

    function lv_draw() {
      lv_ctx.clearRect(0, 0, lv_width, lv_height);
      let lv_i;
      let lv_j;

      for (lv_i = 0; lv_i < lv_dots.length; lv_i++) {
        const lv_p1 = lv_dots[lv_i];
        for (lv_j = lv_i + 1; lv_j < lv_dots.length; lv_j++) {
          const lv_p2 = lv_dots[lv_j];
          const lv_dx = lv_p1.x - lv_p2.x;
          const lv_dy = lv_p1.y - lv_p2.y;
          const lv_dist = Math.sqrt(lv_dx * lv_dx + lv_dy * lv_dy);
          if (lv_dist < 118) {
            lv_ctx.beginPath();
            lv_ctx.moveTo(lv_p1.x, lv_p1.y);
            lv_ctx.lineTo(lv_p2.x, lv_p2.y);
            lv_ctx.strokeStyle = "rgba(226, 180, 101, " + ((1 - lv_dist / 118) * 0.16).toFixed(3) + ")";
            lv_ctx.lineWidth = 0.7;
            lv_ctx.stroke();
          }
        }
      }

      for (lv_i = 0; lv_i < lv_dots.length; lv_i++) {
        const lv_p = lv_dots[lv_i];
        lv_ctx.beginPath();
        lv_ctx.arc(lv_p.x, lv_p.y, lv_p.r, 0, Math.PI * 2);
        lv_ctx.fillStyle = "rgba(240, 209, 138, " + lv_p.a.toFixed(2) + ")";
        lv_ctx.fill();
      }
    }

    function lv_step() {
      let lv_i;
      for (lv_i = 0; lv_i < lv_dots.length; lv_i++) {
        const lv_p = lv_dots[lv_i];
        lv_p.x += lv_p.vx;
        lv_p.y += lv_p.vy;
        if (lv_p.x < -10 || lv_p.x > lv_width + 10) {
          lv_p.vx = -lv_p.vx;
          lv_p.x = Math.max(0, Math.min(lv_width, lv_p.x));
        }
        if (lv_p.y < -10 || lv_p.y > lv_height + 10) {
          lv_p.vy = -lv_p.vy;
          lv_p.y = Math.max(0, Math.min(lv_height, lv_p.y));
        }
      }
      lv_draw();
      lv_raf = lv_window.requestAnimationFrame(lv_step);
    }

    function lv_start() {
      if (lv_reduce || lv_document.hidden || lv_raf !== null) {
        return;
      }
      lv_raf = lv_window.requestAnimationFrame(lv_step);
    }

    function lv_stop() {
      if (lv_raf !== null) {
        lv_window.cancelAnimationFrame(lv_raf);
        lv_raf = null;
      }
    }

    lv_resize();
    lv_start();

    lv_document.addEventListener("visibilitychange", function () {
      if (lv_document.hidden) {
        lv_stop();
      } else {
        lv_start();
      }
    });

    let lv_resize_timer = null;
    lv_window.addEventListener(
      "resize",
      function () {
        lv_stop();
        if (lv_resize_timer) {
          lv_window.clearTimeout(lv_resize_timer);
        }
        lv_resize_timer = lv_window.setTimeout(function () {
          lv_resize();
          lv_start();
        }, 200);
      },
      { passive: true }
    );
  }

  function lv_init() {
    if (!lv_window.lv_api || !lv_window.lv_escape_html) {
      console.error("[lv_index] 缺少 lv_api.js / lv_util.js 依赖");
      return;
    }
    lv_init_swiper();
    lv_init_particle();
    lv_load_hot();
    lv_load_categories();
    console.log("[lv_index] 首页初始化完成");
  }

  if (lv_document.readyState === "loading") {
    lv_document.addEventListener("DOMContentLoaded", lv_init);
  } else {
    lv_init();
  }
})(window, document);
