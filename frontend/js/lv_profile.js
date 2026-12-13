/*
  姓名：【吕淼】 | 学号：【24001010930】 |
  时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：个人中心逻辑（登录守卫、资料加载与邮箱修改、收藏分页与取消收藏、退出登录）
*/

(function () {
  "use strict";

  if (!lv_api.getToken()) {
    console.log("[lv_profile] 未检测到登录态，跳转登录页");
    window.location.replace("./login.html?redirect=profile.html");
    return;
  }

  const lv_email_reg = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const lv_size = 6;
  const lv_state = { page: 1, total: 0, removing: false };
  const lv_user_cache = lv_api.getUser() || {};

  const lv_el = {
    avatar: document.getElementById("lv_profile_avatar"),
    name: document.getElementById("lv_profile_name"),
    role: document.getElementById("lv_profile_role"),
    since: document.getElementById("lv_profile_since"),
    email: document.getElementById("lv_profile_email"),
    collect_count: document.getElementById("lv_profile_collect_count"),
    email_form: document.getElementById("lv_email_form"),
    email_input: document.getElementById("lv_email_input"),
    email_err: document.getElementById("lv_email_err"),
    email_submit: document.getElementById("lv_email_submit"),
    collect_list: document.getElementById("lv_collect_list"),
    collect_total: document.getElementById("lv_collect_total"),
    collect_pager: document.getElementById("lv_collect_pager"),
    logout: document.getElementById("lv_logout_btn"),
    days: document.getElementById("lv_profile_days"),
    history_count: document.getElementById("lv_profile_history_count"),
    meter_fill: document.getElementById("lv_profile_meter_fill"),
    meter_text: document.getElementById("lv_profile_meter_text"),
    history_list: document.getElementById("lv_history_list"),
    history_clear: document.getElementById("lv_history_clear")
  };

  function lv_set_error(lv_msg) {
    lv_el.email_err.textContent = lv_msg || "";
    lv_el.email_err.classList.toggle("lv_auth__error--show", Boolean(lv_msg));
  }

  function lv_level_class(lv_level) {
    if (lv_level === "国家级") {
      return "lv_tag--national";
    }
    if (lv_level === "省级") {
      return "lv_tag--province";
    }
    return "lv_tag--city";
  }

  /* ---------- 加入天数 / 资料完善度 ---------- */
  function lv_days_since(lv_time) {
    if (!lv_time) {
      return 0;
    }
    const lv_start = new Date(String(lv_time).replace(/-/g, "/")).getTime();
    if (!lv_start) {
      return 0;
    }
    return Math.max(0, Math.floor((Date.now() - lv_start) / 86400000));
  }

  function lv_update_meter(lv_user, lv_collect_count) {
    let lv_score = 0;
    if (lv_user.username) {
      lv_score += 30;
    }
    if (lv_user.email) {
      lv_score += 40;
    }
    if (Number(lv_collect_count) > 0) {
      lv_score += 30;
    }
    if (lv_el.meter_fill) {
      lv_el.meter_fill.style.width = lv_score + "%";
    }
    if (lv_el.meter_text) {
      lv_el.meter_text.textContent = "资料完善度 " + lv_score + "%" + (lv_score >= 100 ? " · 已完善" : "");
    }
  }

  /* ---------- 最近浏览（本地记录，详情页写入） ---------- */
  function lv_read_history() {
    try {
      const lv_raw = JSON.parse(window.localStorage.getItem("lv_history") || "[]");
      return Array.isArray(lv_raw) ? lv_raw : [];
    } catch (lv_err) {
      console.error("[lv_profile] 浏览记录解析失败：", lv_err);
      return [];
    }
  }

  function lv_history_time(lv_ts) {
    const lv_date = new Date(Number(lv_ts) || 0);
    if (!lv_date.getTime()) {
      return "--";
    }
    const lv_pad = function (lv_num) {
      return lv_num < 10 ? "0" + lv_num : String(lv_num);
    };
    return (
      lv_date.getMonth() + 1 + "-" + lv_pad(lv_date.getDate()) + " " +
      lv_pad(lv_date.getHours()) + ":" + lv_pad(lv_date.getMinutes())
    );
  }

  function lv_render_history() {
    if (!lv_el.history_list) {
      return;
    }
    const lv_list = lv_read_history().slice(0, 8);
    if (lv_el.history_count) {
      lv_el.history_count.textContent = String(lv_list.length);
    }

    if (!lv_list.length) {
      lv_el.history_list.innerHTML =
        '<div class="lv_empty">' +
        "<p>还没有浏览记录，去项目库逛逛吧</p>" +
        '<a class="lv_btn lv_btn--sm" href="./list.html">浏览项目库</a>' +
        "</div>";
      return;
    }

    lv_el.history_list.innerHTML = lv_list
      .map(function (lv_item) {
        const lv_cover = lv_item.cover || "./images/lv_cover_01.svg";
        return (
          '<a class="lv_history_card" href="./detail.html?id=' + encodeURIComponent(lv_item.id) + '">' +
          '<span class="lv_history_cover"><img src="' + lv_escape_html(lv_cover) + '" alt="' + lv_escape_html(lv_item.title || "非遗项目") + '" loading="lazy" /></span>' +
          '<span class="lv_history_title">' + lv_escape_html(lv_item.title || "未命名项目") + "</span>" +
          '<span class="lv_history_time">浏览于 ' + lv_history_time(lv_item.time) + "</span>" +
          "</a>"
        );
      })
      .join("");
  }

  /* ---------- 个人信息 ---------- */
  function lv_render_profile(lv_user, lv_collect_count) {
    const lv_name = lv_user.username || "非遗用户";
    const lv_first = Array.from(lv_name)[0] || "遗";
    lv_el.avatar.textContent = lv_first;
    lv_el.name.textContent = lv_name;
    const lv_admin = Number(lv_user.is_admin) === 1;
    lv_el.role.textContent = lv_admin ? "管理员" : "普通用户";
    lv_el.role.className = "lv_tag " + (lv_admin ? "lv_tag--national" : "lv_tag--province");
    lv_el.since.textContent = "注册时间：" + (lv_format_date(lv_user.create_time) || "--");
    lv_el.email.textContent = "邮箱：" + (lv_user.email || "未填写");
    lv_el.collect_count.textContent = String(Number(lv_collect_count) || 0);
    if (lv_el.days) {
      lv_el.days.textContent = String(lv_days_since(lv_user.create_time));
    }
    lv_update_meter(lv_user, lv_collect_count);

    if (!lv_el.email_input.value) {
      lv_el.email_input.value = lv_user.email || "";
    }
    lv_user_cache.email = lv_user.email || "";
    lv_user_cache.username = lv_name;
    lv_user_cache.is_admin = lv_user.is_admin;
    lv_api.setUser(lv_user_cache);
  }

  async function lv_load_profile() {
    try {
      const lv_res = await lv_api.get("/api/lv_user/profile");
      console.log("[lv_profile] 个人信息接口返回：", lv_res);
      if (!lv_res || lv_res.code !== 0 || !lv_res.data) {
        lv_toast((lv_res && lv_res.msg) || "获取个人信息失败", "error");
        return;
      }
      lv_render_profile(lv_res.data.user || {}, lv_res.data.collect_count);
    } catch (lv_err) {
      console.error("[lv_profile] 个人信息请求异常：", lv_err);
      lv_toast(lv_err.message || "获取个人信息失败", "error");
    }
  }

  /* ---------- 修改邮箱 ---------- */
  if (lv_el.email_submit) {
    lv_el.email_submit.setAttribute("data-lv_label", lv_el.email_submit.textContent);
  }

  lv_el.email_input.addEventListener("input", function () {
    lv_set_error("");
  });

  lv_el.email_form.addEventListener("submit", async function (lv_event) {
    lv_event.preventDefault();
    const lv_mail = lv_el.email_input.value.trim();
    if (!lv_mail) {
      lv_set_error("请输入邮箱地址");
      return;
    }
    if (!lv_email_reg.test(lv_mail)) {
      lv_set_error("邮箱格式不正确");
      return;
    }

    lv_set_error("");
    lv_el.email_submit.disabled = true;
    lv_el.email_submit.textContent = "保存中…";
    try {
      const lv_res = await lv_api.put("/api/lv_user/profile", { email: lv_mail });
      console.log("[lv_profile] 修改邮箱接口返回：", lv_res);
      if (!lv_res || lv_res.code !== 0 || !lv_res.data) {
        lv_toast((lv_res && lv_res.msg) || "修改邮箱失败", "error");
        if (lv_res && lv_res.msg) {
          lv_set_error(lv_res.msg);
        }
        return;
      }
      lv_el.email.textContent = "邮箱：" + (lv_res.data.email || "未填写");
      lv_el.email_input.value = lv_res.data.email || "";
      lv_user_cache.email = lv_res.data.email || "";
      lv_api.setUser(lv_user_cache);
      lv_toast("邮箱修改成功");
    } catch (lv_err) {
      console.error("[lv_profile] 修改邮箱请求异常：", lv_err);
      lv_toast(lv_err.message || "修改邮箱失败", "error");
    } finally {
      lv_el.email_submit.disabled = false;
      lv_el.email_submit.textContent = lv_el.email_submit.getAttribute("data-lv_label") || "保存邮箱";
    }
  });

  /* ---------- 我的收藏 ---------- */
  function lv_render_collect_empty() {
    lv_el.collect_list.innerHTML =
      '<div class="lv_empty">' +
      "<p>还没有收藏，去项目库看看</p>" +
      '<a class="lv_btn lv_btn--sm" href="./list.html">浏览项目库</a>' +
      "</div>";
    lv_el.collect_pager.innerHTML = "";
  }

  function lv_render_collects(lv_list) {
    if (!Array.isArray(lv_list) || !lv_list.length) {
      lv_render_collect_empty();
      return;
    }
    lv_el.collect_list.innerHTML = lv_list
      .map(function (lv_item) {
        const lv_cover = lv_item.cover_img ? lv_item.cover_img : "./images/lv_cover_01.svg";
        const lv_href = "./detail.html?id=" + encodeURIComponent(lv_item.heritage_id);
        return (
          '<article class="lv_collect_card">' +
          '<a class="lv_collect_card__cover" href="' + lv_href + '">' +
          '<img src="' + lv_escape_html(lv_cover) + '" alt="' + lv_escape_html(lv_item.title || "非遗项目") + '" />' +
          "</a>" +
          '<div class="lv_collect_card__body">' +
          '<a class="lv_collect_card__title" href="' + lv_href + '" title="' + lv_escape_html(lv_item.title || "") + '">' +
          lv_escape_html(lv_item.title || "未命名项目") +
          "</a>" +
          '<p class="lv_collect_card__meta">' +
          '<span class="lv_tag ' + lv_level_class(lv_item.level) + '">' + lv_escape_html(lv_item.level || "市级") + "</span>" +
          "<span>" + lv_escape_html(lv_item.area || "未知地区") + "</span>" +
          "</p>" +
          '<p class="lv_collect_card__time">收藏于 ' + (lv_format_date(lv_item.collect_time) || "--") + "</p>" +
          '<button class="lv_btn lv_btn--ghost lv_btn--sm" type="button" data-lv_remove="' + lv_escape_html(lv_item.heritage_id) + '">取消收藏</button>' +
          "</div></article>"
        );
      })
      .join("");
  }

  function lv_render_pager() {
    const lv_pager_data = lv_pager(lv_state.total, lv_state.page, lv_size);
    lv_el.collect_pager.innerHTML = "";
    if (lv_pager_data.pages <= 1) {
      return;
    }

    function lv_make_btn(lv_text, lv_target, lv_disabled, lv_current) {
      const lv_btn = document.createElement("button");
      lv_btn.type = "button";
      lv_btn.textContent = lv_text;
      if (lv_disabled) {
        lv_btn.disabled = true;
      }
      if (lv_current) {
        lv_btn.classList.add("lv_pagination--current");
      }
      lv_btn.addEventListener("click", function () {
        if (lv_disabled || lv_target === lv_state.page) {
          return;
        }
        lv_load_collects(lv_target);
      });
      return lv_btn;
    }

    lv_el.collect_pager.appendChild(lv_make_btn("上一页", lv_state.page - 1, lv_state.page <= 1, false));
    lv_pager_data.list.forEach(function (lv_page_num) {
      lv_el.collect_pager.appendChild(lv_make_btn(String(lv_page_num), lv_page_num, false, lv_page_num === lv_state.page));
    });
    lv_el.collect_pager.appendChild(lv_make_btn("下一页", lv_state.page + 1, lv_state.page >= lv_pager_data.pages, false));
  }

  async function lv_load_collects(lv_page_num) {
    lv_state.page = Math.max(1, parseInt(lv_page_num, 10) || 1);
    try {
      const lv_res = await lv_api.get("/api/lv_collect/list", { page: lv_state.page, size: lv_size });
      console.log("[lv_profile] 收藏列表接口返回：", lv_res);
      if (!lv_res || lv_res.code !== 0 || !lv_res.data) {
        lv_toast((lv_res && lv_res.msg) || "获取收藏列表失败", "error");
        return;
      }
      const lv_data = lv_res.data;
      lv_state.total = Number(lv_data.total) || 0;
      const lv_list = Array.isArray(lv_data.list) ? lv_data.list : [];

      if (!lv_list.length && lv_state.total > 0 && lv_state.page > 1) {
        lv_load_collects(lv_state.page - 1);
        return;
      }

      lv_el.collect_total.textContent = "共 " + lv_state.total + " 条";
      lv_el.collect_count.textContent = String(lv_state.total);
      lv_render_collects(lv_list);
      lv_render_pager();
    } catch (lv_err) {
      console.error("[lv_profile] 收藏列表请求异常：", lv_err);
      lv_toast(lv_err.message || "获取收藏列表失败", "error");
    }
  }

  lv_el.collect_list.addEventListener("click", async function (lv_event) {
    const lv_btn = lv_event.target.closest("[data-lv_remove]");
    if (!lv_btn || lv_state.removing) {
      return;
    }
    const lv_heritage_id = parseInt(lv_btn.getAttribute("data-lv_remove"), 10);
    if (!lv_heritage_id) {
      return;
    }
    lv_state.removing = true;
    lv_btn.disabled = true;
    try {
      const lv_res = await lv_api.post("/api/lv_collect/toggle", { heritage_id: lv_heritage_id });
      console.log("[lv_profile] 取消收藏接口返回：", lv_res);
      if (lv_res && lv_res.code === 0) {
        lv_toast(lv_res.msg || "已取消收藏");
        await lv_load_collects(lv_state.page);
        lv_load_profile();
      } else {
        lv_toast((lv_res && lv_res.msg) || "取消收藏失败", "error");
        lv_btn.disabled = false;
      }
    } catch (lv_err) {
      console.error("[lv_profile] 取消收藏请求异常：", lv_err);
      lv_toast(lv_err.message || "取消收藏失败", "error");
      lv_btn.disabled = false;
    } finally {
      lv_state.removing = false;
    }
  });

  /* ---------- 退出登录 ---------- */
  if (lv_el.history_clear) {
    lv_el.history_clear.addEventListener("click", function () {
      window.localStorage.removeItem("lv_history");
      lv_render_history();
      lv_toast("浏览记录已清空");
    });
  }

  lv_el.logout.addEventListener("click", function () {
    console.log("[lv_profile] 退出登录");
    lv_api.clearAuth();
    lv_toast("已退出登录");
    window.setTimeout(function () {
      window.location.href = "./index.html";
    }, 500);
  });

  lv_render_history();
  lv_load_profile();
  lv_load_collects(1);
})();
