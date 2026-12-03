/*
  姓名：【吕淼】 | 学号：【24001010930】 |
  时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：通用工具函数（转义、日期、URL 参数、分页、轻提示、页面标题），
            暴露 window.lv_util，并同步提供同名全局函数方便页面直接调用
*/

(function (lv_window, lv_document) {
  "use strict";

  /* 防 XSS 转义 */
  function lv_escape_html(lv_str) {
    if (lv_str === undefined || lv_str === null) {
      return "";
    }
    return String(lv_str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* 日期格式化为 yyyy-mm-dd */
  function lv_format_date(lv_str) {
    if (!lv_str) {
      return "";
    }
    const lv_text = String(lv_str);
    const lv_match = lv_text.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (lv_match) {
      return lv_match[1] + "-" + lv_match[2] + "-" + lv_match[3];
    }
    const lv_date = new Date(lv_text);
    if (isNaN(lv_date.getTime())) {
      return lv_text;
    }
    const lv_pad = function (lv_num) {
      return String(lv_num).padStart(2, "0");
    };
    return lv_date.getFullYear() + "-" + lv_pad(lv_date.getMonth() + 1) + "-" + lv_pad(lv_date.getDate());
  }

  /* 读取 URL query 参数 */
  function lv_query(lv_name) {
    try {
      return new lv_window.URLSearchParams(lv_window.location.search).get(lv_name);
    } catch (lv_err) {
      console.error("[lv_util] URL 参数解析失败：", lv_err);
      return null;
    }
  }

  /* 分页：返回 {pages, list}，list 最多 7 个页码，始终包含首页与末页 */
  function lv_pager(lv_total, lv_page, lv_size) {
    const lv_page_size = parseInt(lv_size, 10) > 0 ? parseInt(lv_size, 10) : 10;
    const lv_count = Math.max(0, parseInt(lv_total, 10) || 0);
    const lv_pages = Math.max(1, Math.ceil(lv_count / lv_page_size));
    let lv_current = parseInt(lv_page, 10) || 1;
    if (lv_current < 1) {
      lv_current = 1;
    }
    if (lv_current > lv_pages) {
      lv_current = lv_pages;
    }

    let lv_start = 1;
    let lv_end = lv_pages;
    if (lv_pages > 7) {
      lv_start = Math.min(Math.max(1, lv_current - 3), lv_pages - 6);
      lv_end = lv_start + 6;
    }

    const lv_list = [];
    for (let lv_i = lv_start; lv_i <= lv_end; lv_i++) {
      lv_list.push(lv_i);
    }

    return { pages: lv_pages, list: lv_list };
  }

  /* 顶部居中轻提示 */
  function lv_toast(lv_msg, lv_type) {
    const lv_box = lv_document.createElement("div");
    lv_box.className = "lv_toast lv_toast--" + (lv_type === "error" ? "error" : "success");
    lv_box.textContent = lv_msg == null ? "" : String(lv_msg);
    lv_document.body.appendChild(lv_box);

    lv_window.requestAnimationFrame(function () {
      lv_box.classList.add("lv_toast--show");
    });

    lv_window.setTimeout(function () {
      lv_box.classList.remove("lv_toast--show");
      lv_window.setTimeout(function () {
        if (lv_box.parentNode) {
          lv_box.parentNode.removeChild(lv_box);
        }
      }, 300);
    }, 2500);
  }

  /* 统一页面标题后缀 */
  function lv_set_page_title(lv_text) {
    lv_document.title = lv_text ? lv_text + " | 传统非遗文化" : "传统非遗文化";
  }

  const lv_util = {
    lv_escape_html: lv_escape_html,
    lv_format_date: lv_format_date,
    lv_query: lv_query,
    lv_pager: lv_pager,
    lv_toast: lv_toast,
    lv_set_page_title: lv_set_page_title
  };

  lv_window.lv_util = lv_util;
  lv_window.lv_escape_html = lv_escape_html;
  lv_window.lv_format_date = lv_format_date;
  lv_window.lv_query = lv_query;
  lv_window.lv_pager = lv_pager;
  lv_window.lv_toast = lv_toast;
  lv_window.lv_set_page_title = lv_set_page_title;
})(window, document);
