/*
  姓名：【吕淼】 | 学号：【24001010930】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：互动留言脚本（登录校验、字数统计、留言提交、列表分页与空态）
*/

(function (lv_window, lv_document) {
  "use strict";

  const lv_size = 10;
  const lv_min = 5;
  const lv_max = 200;

  const lv_el = {
    form: lv_document.getElementById("lv_message_form"),
    content: lv_document.getElementById("lv_message_content"),
    counter: lv_document.getElementById("lv_message_counter"),
    hint: lv_document.getElementById("lv_message_hint"),
    submit: lv_document.getElementById("lv_message_submit"),
    login: lv_document.getElementById("lv_message_login"),
    list: lv_document.getElementById("lv_message_list"),
    empty: lv_document.getElementById("lv_message_empty"),
    total: lv_document.getElementById("lv_message_total"),
    pager: lv_document.getElementById("lv_message_pager")
  };

  const lv_state = {
    page: 1,
    total: 0,
    loading: false,
    submitting: false
  };

  function lv_escape(lv_val) {
    return lv_window.lv_escape_html(lv_val);
  }

  function lv_is_login() {
    return Boolean(
      lv_window.lv_api &&
      lv_window.lv_api.getToken() &&
      lv_window.lv_api.getUser()
    );
  }

  function lv_count_chars(lv_text) {
    return Array.from(lv_text || "").length;
  }

  function lv_update_counter() {
    const lv_len = lv_count_chars(lv_el.content.value);
    lv_el.counter.textContent = lv_len + " / " + lv_max;
    lv_el.counter.classList.toggle(
      "lv_message__counter--error",
      lv_len > 0 && (lv_len < lv_min || lv_len > lv_max)
    );

    if (!lv_is_login()) {
      lv_el.hint.textContent = "登录后可发布留言";
    } else if (lv_len > 0 && lv_len < lv_min) {
      lv_el.hint.textContent = "还差 " + (lv_min - lv_len) + " 字";
    } else {
      lv_el.hint.textContent = "5~200 字";
    }
  }

  function lv_set_auth_ui() {
    const lv_logged = lv_is_login();
    lv_el.content.disabled = !lv_logged;
    lv_el.submit.disabled = !lv_logged;
    lv_el.login.hidden = lv_logged;
    lv_update_counter();
  }

  function lv_item_html(lv_item) {
    const lv_nickname = lv_item.nickname || "匿名观众";
    const lv_date = lv_window.lv_format_date(lv_item.create_time) || "--";
    return (
      '<li class="lv_message__item">' +
        '<div class="lv_message__item_head">' +
          '<span class="lv_message__nick">' + lv_escape(lv_nickname) + "</span>" +
          '<time class="lv_message__time" datetime="' + lv_escape(lv_item.create_time || "") + '">' + lv_escape(lv_date) + "</time>" +
        "</div>" +
        '<p class="lv_message__content">' + lv_escape(lv_item.content) + "</p>" +
      "</li>"
    );
  }

  function lv_pager_html(lv_total, lv_page) {
    const lv_info = lv_window.lv_pager(lv_total, lv_page, lv_size);
    if (lv_info.pages <= 1) {
      return "";
    }
    let lv_html = '<button type="button" data-lv_page="' + (lv_page - 1) + '"' + (lv_page <= 1 ? " disabled" : "") + ">上一页</button>";
    lv_info.list.forEach(function (lv_num) {
      lv_html +=
        '<button type="button" data-lv_page="' + lv_num + '" class="' + (lv_num === lv_page ? "lv_pagination--current" : "") + '"' +
        (lv_num === lv_page ? ' aria-current="page"' : "") + ">" + lv_num + "</button>";
    });
    lv_html += '<button type="button" data-lv_page="' + (lv_page + 1) + '"' + (lv_page >= lv_info.pages ? " disabled" : "") + ">下一页</button>";
    return lv_html;
  }

  function lv_show_empty(lv_title, lv_tip) {
    lv_el.empty.hidden = false;
    lv_el.empty.innerHTML =
      '<p class="lv_message__empty_mark">✦ ✦ ✦</p>' +
      '<p class="lv_message__empty_title">' + lv_escape(lv_title) + "</p>" +
      '<p class="lv_message__empty_tip">' + lv_escape(lv_tip) + "</p>";
  }

  async function lv_load_messages() {
    if (lv_state.loading) {
      return;
    }
    lv_state.loading = true;
    lv_el.empty.hidden = true;
    lv_el.pager.innerHTML = "";
    lv_el.list.innerHTML = '<li class="lv_message__loading">正在加载留言…</li>';

    try {
      const lv_res = await lv_window.lv_api.get("/api/lv_message/list", {
        page: lv_state.page,
        size: lv_size
      });
      console.log("[lv_message] 留言列表接口返回：", lv_res);

      if (!lv_res || lv_res.code !== 0 || !lv_res.data) {
        throw new Error((lv_res && lv_res.msg) || "留言列表接口返回异常");
      }

      const lv_list = lv_res.data.list || [];
      lv_state.total = Number(lv_res.data.total) || 0;
      lv_el.total.textContent = "共 " + lv_state.total + " 条";

      if (!lv_list.length) {
        lv_el.list.innerHTML = "";
        lv_el.pager.innerHTML = "";
        lv_show_empty("还没有留言", "登录后写下你与非遗的第一条故事吧");
        return;
      }

      lv_el.list.innerHTML = lv_list.map(lv_item_html).join("");
      lv_el.pager.innerHTML = lv_pager_html(lv_state.total, lv_state.page);
      lv_el.empty.hidden = true;
    } catch (lv_err) {
      console.error("[lv_message] 留言列表加载失败：", lv_err);
      lv_el.list.innerHTML = "";
      lv_el.pager.innerHTML = "";
      lv_el.total.textContent = "共 0 条";
      lv_show_empty("留言加载失败", lv_err.message || "请检查后端服务是否启动");
    } finally {
      lv_state.loading = false;
    }
  }

  async function lv_submit(lv_event) {
    lv_event.preventDefault();

    if (!lv_is_login()) {
      lv_window.lv_toast("请先登录后留言", "error");
      return;
    }
    if (lv_state.submitting) {
      return;
    }

    const lv_content = (lv_el.content.value || "").trim();
    const lv_len = lv_count_chars(lv_content);
    if (lv_len < lv_min || lv_len > lv_max) {
      lv_window.lv_toast("留言内容需为 5-200 字", "error");
      lv_el.content.focus();
      return;
    }

    lv_state.submitting = true;
    lv_el.submit.disabled = true;
    lv_el.submit.textContent = "提交中…";

    try {
      const lv_res = await lv_window.lv_api.post("/api/lv_message/add", { content: lv_content });
      console.log("[lv_message] 留言提交返回：", lv_res);

      if (!lv_res || lv_res.code !== 0) {
        throw new Error((lv_res && lv_res.msg) || "留言提交失败");
      }

      lv_el.content.value = "";
      lv_update_counter();
      lv_window.lv_toast("留言成功");
      lv_state.page = 1;
      await lv_load_messages();
    } catch (lv_err) {
      console.error("[lv_message] 留言提交失败：", lv_err);
      lv_window.lv_toast(lv_err.message || "留言提交失败", "error");
    } finally {
      lv_state.submitting = false;
      lv_el.submit.disabled = !lv_is_login();
      lv_el.submit.textContent = "提交留言";
    }
  }

  function lv_change_page(lv_page) {
    const lv_next = parseInt(lv_page, 10);
    if (!lv_next || lv_next < 1 || lv_next === lv_state.page) {
      return;
    }
    lv_state.page = lv_next;
    lv_load_messages();
    const lv_list_card = lv_document.querySelector(".lv_message__list_card");
    if (lv_list_card && lv_list_card.scrollIntoView) {
      lv_list_card.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function lv_bind_events() {
    lv_el.content.addEventListener("input", lv_update_counter);
    lv_el.form.addEventListener("submit", lv_submit);
    lv_el.pager.addEventListener("click", function (lv_event) {
      const lv_target = lv_event.target.closest("[data-lv_page]");
      if (lv_target && !lv_target.disabled) {
        lv_change_page(lv_target.getAttribute("data-lv_page"));
      }
    });
  }

  function lv_init() {
    if (!lv_window.lv_api || !lv_window.lv_util) {
      console.error("[lv_message] 缺少 lv_api.js / lv_util.js 依赖，留言功能不可用");
      return;
    }
    lv_set_auth_ui();
    lv_bind_events();
    lv_load_messages();
    console.log("[lv_message] 互动留言初始化完成，登录状态：", lv_is_login());
  }

  if (lv_document.readyState === "loading") {
    lv_document.addEventListener("DOMContentLoaded", lv_init);
  } else {
    lv_init();
  }
})(window, document);
