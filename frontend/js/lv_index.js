/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：首页 canvas 背景动画（飘动的墨点与金线）+ 页面基础信息输出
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
  var lv_dots = [];
  var lv_raf_id = null;
  var lv_last_time = 0;

  var lv_colors = [
    "rgba(179, 38, 30, ",
    "rgba(201, 162, 39, ",
    "rgba(90, 62, 44, "
  ];

  /* 根据画布面积决定粒子数量 */
  function lv_getDotCount() {
    var lv_area = lv_width * lv_height;
    return Math.max(28, Math.min(90, Math.round(lv_area / 18000)));
  }

  function lv_createDot() {
    return {
      lv_x: Math.random() * lv_width,
      lv_y: Math.random() * lv_height,
      lv_r: 1 + Math.random() * 2.6,
      lv_speed_y: 0.12 + Math.random() * 0.35,
      lv_speed_x: (Math.random() - 0.5) * 0.18,
      lv_alpha: 0.25 + Math.random() * 0.45,
      lv_color: lv_colors[Math.floor(Math.random() * lv_colors.length)],
      lv_phase: Math.random() * Math.PI * 2
    };
  }

  function lv_resize() {
    lv_width = window.innerWidth;
    lv_height = window.innerHeight;
    lv_canvas.width = Math.floor(lv_width * lv_dpr);
    lv_canvas.height = Math.floor(lv_height * lv_dpr);
    lv_canvas.style.width = lv_width + "px";
    lv_canvas.style.height = lv_height + "px";
    lv_ctx.setTransform(lv_dpr, 0, 0, lv_dpr, 0, 0);

    var lv_target = lv_getDotCount();
    lv_dots = [];
    for (var lv_i = 0; lv_i < lv_target; lv_i++) {
      lv_dots.push(lv_createDot());
    }
    lv_drawFrame(0);
  }

  /* 相邻粒子之间画淡金色连线 */
  function lv_drawLinks() {
    for (var lv_i = 0; lv_i < lv_dots.length; lv_i++) {
      for (var lv_j = lv_i + 1; lv_j < lv_dots.length; lv_j++) {
        var lv_dx = lv_dots[lv_i].lv_x - lv_dots[lv_j].lv_x;
        var lv_dy = lv_dots[lv_i].lv_y - lv_dots[lv_j].lv_y;
        var lv_dist = Math.sqrt(lv_dx * lv_dx + lv_dy * lv_dy);
        if (lv_dist < 130) {
          var lv_opacity = (1 - lv_dist / 130) * 0.16;
          lv_ctx.beginPath();
          lv_ctx.strokeStyle = "rgba(201, 162, 39, " + lv_opacity.toFixed(3) + ")";
          lv_ctx.lineWidth = 1;
          lv_ctx.moveTo(lv_dots[lv_i].lv_x, lv_dots[lv_i].lv_y);
          lv_ctx.lineTo(lv_dots[lv_j].lv_x, lv_dots[lv_j].lv_y);
          lv_ctx.stroke();
        }
      }
    }
  }

  function lv_drawFrame(lv_delta) {
    lv_ctx.clearRect(0, 0, lv_width, lv_height);
    lv_drawLinks();

    for (var lv_i = 0; lv_i < lv_dots.length; lv_i++) {
      var lv_dot = lv_dots[lv_i];

      lv_dot.lv_phase += 0.008;
      lv_dot.lv_y -= lv_dot.lv_speed_y * lv_delta;
      lv_dot.lv_x += (lv_dot.lv_speed_x + Math.sin(lv_dot.lv_phase) * 0.14) * lv_delta;

      if (lv_dot.lv_y < -12) {
        lv_dot.lv_y = lv_height + 12;
        lv_dot.lv_x = Math.random() * lv_width;
      }
      if (lv_dot.lv_x < -12) {
        lv_dot.lv_x = lv_width + 12;
      } else if (lv_dot.lv_x > lv_width + 12) {
        lv_dot.lv_x = -12;
      }

      var lv_glow = lv_ctx.createRadialGradient(
        lv_dot.lv_x, lv_dot.lv_y, 0,
        lv_dot.lv_x, lv_dot.lv_y, lv_dot.lv_r * 6
      );
      lv_glow.addColorStop(0, lv_dot.lv_color + lv_dot.lv_alpha.toFixed(2) + ")");
      lv_glow.addColorStop(1, lv_dot.lv_color + "0)");

      lv_ctx.beginPath();
      lv_ctx.fillStyle = lv_glow;
      lv_ctx.arc(lv_dot.lv_x, lv_dot.lv_y, lv_dot.lv_r * 6, 0, Math.PI * 2);
      lv_ctx.fill();

      lv_ctx.beginPath();
      lv_ctx.fillStyle = lv_dot.lv_color + Math.min(1, lv_dot.lv_alpha + 0.25).toFixed(2) + ")";
      lv_ctx.arc(lv_dot.lv_x, lv_dot.lv_y, lv_dot.lv_r, 0, Math.PI * 2);
      lv_ctx.fill();
    }
  }

  function lv_loop(lv_time) {
    var lv_delta = lv_last_time ? Math.min((lv_time - lv_last_time) / 16.67, 3) : 1;
    lv_last_time = lv_time;
    lv_drawFrame(lv_delta);
    lv_raf_id = window.requestAnimationFrame(lv_loop);
  }

  function lv_start() {
    if (lv_raf_id === null) {
      lv_last_time = 0;
      lv_raf_id = window.requestAnimationFrame(lv_loop);
    }
  }

  function lv_stop() {
    if (lv_raf_id !== null) {
      window.cancelAnimationFrame(lv_raf_id);
      lv_raf_id = null;
    }
  }

  var lv_reduce_motion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
    }, 150);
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
