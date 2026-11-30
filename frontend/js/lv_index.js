/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：首页 canvas 背景动画（宣纸上的墨韵晕染 + 金色浮尘）+ 页面基础信息输出
*/

(function () {
  "use strict";

  var lv_canvas = document.getElementById("lv_bg_canvas");
  if (!lv_canvas) {
    console.error("[lv_index] 未找到 #lv_bg_canvas，背景动画未启动");
    return;
  }

  var lv_ctx = lv_canvas.getContext("2d");
  var lv_dpr = Math.min(window.devicePixelRatio || 1, 2);
  var lv_width = 0;
  var lv_height = 0;
  var lv_blobs = [];
  var lv_specks = [];
  var lv_raf_id = null;
  var lv_start_time = 0;

  var lv_reduce_motion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 墨晕：预渲染成离屏画布，避免每帧重复创建渐变 ---------- */
  function lv_make_blob(lv_radius, lv_rgb, lv_strength) {
    var lv_size = Math.ceil(lv_radius * 2);
    var lv_off = document.createElement("canvas");
    lv_off.width = lv_size;
    lv_off.height = lv_size;
    var lv_g = lv_off.getContext("2d");

    var lv_main = lv_g.createRadialGradient(lv_radius, lv_radius, 0, lv_radius, lv_radius, lv_radius);
    lv_main.addColorStop(0, "rgba(" + lv_rgb + "," + (0.2 * lv_strength).toFixed(3) + ")");
    lv_main.addColorStop(0.45, "rgba(" + lv_rgb + "," + (0.09 * lv_strength).toFixed(3) + ")");
    lv_main.addColorStop(1, "rgba(" + lv_rgb + ",0)");
    lv_g.fillStyle = lv_main;
    lv_g.fillRect(0, 0, lv_size, lv_size);

    /* 叠加两团偏移的小晕，让边缘不那么规整 */
    for (var lv_i = 0; lv_i < 2; lv_i++) {
      var lv_ox = lv_radius * (0.35 + Math.random() * 0.3) * (lv_i === 0 ? 1 : -1);
      var lv_oy = lv_radius * (0.2 + Math.random() * 0.3);
      var lv_r2 = lv_radius * (0.45 + Math.random() * 0.2);
      var lv_sub = lv_g.createRadialGradient(
        lv_radius + lv_ox, lv_radius + lv_oy, 0,
        lv_radius + lv_ox, lv_radius + lv_oy, lv_r2
      );
      lv_sub.addColorStop(0, "rgba(" + lv_rgb + "," + (0.1 * lv_strength).toFixed(3) + ")");
      lv_sub.addColorStop(1, "rgba(" + lv_rgb + ",0)");
      lv_g.fillStyle = lv_sub;
      lv_g.fillRect(0, 0, lv_size, lv_size);
    }

    return { lv_img: lv_off, lv_size: lv_size };
  }

  /* ---------- 初始化墨晕与浮尘 ---------- */
  function lv_build_scene() {
    var lv_min_side = Math.min(lv_width, lv_height);
    var lv_base_radius = Math.max(160, lv_min_side * 0.34);

    /* 水墨为主：墨、青灰、赭石，朱红只做一点点暖色 */
    var lv_palette = [
      { lv_rgb: "43,29,22", lv_strength: 0.95 },
      { lv_rgb: "70,92,102", lv_strength: 0.8 },
      { lv_rgb: "43,29,22", lv_strength: 0.85 },
      { lv_rgb: "140,110,72", lv_strength: 0.7 },
      { lv_rgb: "179,38,30", lv_strength: 0.45 }
    ];

    lv_blobs = [];
    for (var lv_i = 0; lv_i < lv_palette.length; lv_i++) {
      var lv_radius = lv_base_radius * (0.75 + Math.random() * 0.55);
      var lv_blob_img = lv_make_blob(lv_radius, lv_palette[lv_i].lv_rgb, lv_palette[lv_i].lv_strength);

      lv_blobs.push({
        lv_img: lv_blob_img.lv_img,
        lv_size: lv_blob_img.lv_size,
        lv_base_x: lv_width * (0.08 + Math.random() * 0.84),
        lv_base_y: lv_height * (0.06 + Math.random() * 0.88),
        lv_amp_x: 26 + Math.random() * 46,
        lv_amp_y: 20 + Math.random() * 40,
        lv_speed: 0.05 + Math.random() * 0.06,
        lv_phase: Math.random() * Math.PI * 2,
        lv_alpha: 0.5 + Math.random() * 0.3,
        lv_breath: 0.04 + Math.random() * 0.05
      });
    }

    lv_specks = [];
    var lv_count = Math.max(18, Math.min(42, Math.round((lv_width * lv_height) / 42000)));
    for (var lv_j = 0; lv_j < lv_count; lv_j++) {
      lv_specks.push({
        lv_x: Math.random() * lv_width,
        lv_y: Math.random() * lv_height,
        lv_r: 0.7 + Math.random() * 1.6,
        lv_speed_y: 0.06 + Math.random() * 0.18,
        lv_drift: (Math.random() - 0.5) * 0.12,
        lv_alpha: 0.25 + Math.random() * 0.4,
        lv_phase: Math.random() * Math.PI * 2,
        lv_phase_speed: 0.008 + Math.random() * 0.014
      });
    }
  }

  function lv_resize() {
    lv_width = window.innerWidth;
    lv_height = window.innerHeight;
    lv_canvas.width = Math.floor(lv_width * lv_dpr);
    lv_canvas.height = Math.floor(lv_height * lv_dpr);
    lv_canvas.style.width = lv_width + "px";
    lv_canvas.style.height = lv_height + "px";
    lv_ctx.setTransform(lv_dpr, 0, 0, lv_dpr, 0, 0);
    lv_build_scene();
    lv_drawFrame(0);
  }

  function lv_drawFrame(lv_time) {
    lv_ctx.clearRect(0, 0, lv_width, lv_height);

    /* 墨晕：缓慢漂移 + 呼吸缩放 */
    for (var lv_i = 0; lv_i < lv_blobs.length; lv_i++) {
      var lv_blob = lv_blobs[lv_i];
      var lv_t = lv_time * lv_blob.lv_speed + lv_blob.lv_phase;

      var lv_x = lv_blob.lv_base_x + Math.sin(lv_t) * lv_blob.lv_amp_x;
      var lv_y = lv_blob.lv_base_y + Math.cos(lv_t * 0.8) * lv_blob.lv_amp_y;
      var lv_scale = 1 + Math.sin(lv_t * 0.9) * lv_blob.lv_breath;
      var lv_draw_size = lv_blob.lv_size * lv_scale;

      lv_ctx.globalAlpha = lv_blob.lv_alpha;
      lv_ctx.drawImage(
        lv_blob.lv_img,
        lv_x - lv_draw_size / 2,
        lv_y - lv_draw_size / 2,
        lv_draw_size,
        lv_draw_size
      );
    }
    lv_ctx.globalAlpha = 1;

    /* 金色浮尘：缓慢上浮、明暗呼吸 */
    for (var lv_j = 0; lv_j < lv_specks.length; lv_j++) {
      var lv_speck = lv_specks[lv_j];
      lv_speck.lv_phase += lv_speck.lv_phase_speed;
      lv_speck.lv_y -= lv_speck.lv_speed_y;
      lv_speck.lv_x += lv_speck.lv_drift + Math.sin(lv_speck.lv_phase) * 0.1;

      if (lv_speck.lv_y < -6) {
        lv_speck.lv_y = lv_height + 6;
        lv_speck.lv_x = Math.random() * lv_width;
      }
      if (lv_speck.lv_x < -6) {
        lv_speck.lv_x = lv_width + 6;
      } else if (lv_speck.lv_x > lv_width + 6) {
        lv_speck.lv_x = -6;
      }

      var lv_alpha = lv_speck.lv_alpha * (0.55 + 0.45 * Math.sin(lv_speck.lv_phase * 2));
      lv_ctx.beginPath();
      lv_ctx.fillStyle = "rgba(201,162,39," + Math.max(0.05, lv_alpha).toFixed(3) + ")";
      lv_ctx.arc(lv_speck.lv_x, lv_speck.lv_y, lv_speck.lv_r, 0, Math.PI * 2);
      lv_ctx.fill();
    }
  }

  function lv_loop(lv_now) {
    if (!lv_start_time) {
      lv_start_time = lv_now;
    }
    lv_drawFrame((lv_now - lv_start_time) / 1000);
    lv_raf_id = window.requestAnimationFrame(lv_loop);
  }

  function lv_start() {
    if (lv_raf_id === null) {
      lv_raf_id = window.requestAnimationFrame(lv_loop);
    }
  }

  function lv_stop() {
    if (lv_raf_id !== null) {
      window.cancelAnimationFrame(lv_raf_id);
      lv_raf_id = null;
    }
  }

  lv_resize();

  if (lv_reduce_motion) {
    console.log("[lv_index] 系统已开启“减少动效”，背景仅渲染静态画面");
  } else {
    lv_start();
  }

  var lv_resize_timer = null;
  window.addEventListener("resize", function () {
    window.clearTimeout(lv_resize_timer);
    lv_resize_timer = window.setTimeout(function () {
      lv_resize();
      if (!lv_reduce_motion && lv_raf_id === null) {
        lv_start();
      }
    }, 180);
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      lv_stop();
    } else if (!lv_reduce_motion) {
      lv_start();
    }
  });

  /* 页面基础信息与 supabase-js 加载状态输出到控制台 */
  console.log("[lv_index] 传统非遗文化 · 吕淼 · 24001010930");
  if (window.supabase && typeof window.supabase.createClient === "function") {
    console.log("[lv_index] 本地 supabase-js 已加载，版本：", window.supabase.VERSION || "unknown");
  } else {
    console.error("[lv_index] 本地 supabase-js 未加载，请检查 frontend/js/lv_supabase.min.js");
  }
})();
