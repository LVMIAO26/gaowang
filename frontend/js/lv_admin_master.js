/*
  姓名：【吕淼】 | 学号：【24001010930】 |
  时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：后台传承人管理（列表、搜索、新增、编辑、删除、分页）
*/

(function (lv_window, lv_document) {
  "use strict";

  const lv_state = {
    page: 1,
    size: 10,
    kw: "",
    list: [],
    total: 0
  };

  const lv_default_avatar = "./images/lv_avatar_01.svg";

  let lv_heritage_options = [];
  let lv_heritage_promise = null;
  let lv_content = null;

  function lv_esc(lv_value) {
    return lv_window.lv_escape_html(lv_value);
  }

  function lv_number(lv_value) {
    return Number(lv_value) || 0;
  }

  function lv_truncate(lv_text, lv_max) {
    const lv_str = lv_text === undefined || lv_text === null ? "" : String(lv_text).trim();
    return lv_str.length > lv_max ? lv_str.slice(0, lv_max) + "…" : lv_str;
  }

  /* ---------- 页面骨架 ---------- */
  function lv_build_skeleton() {
    lv_content.innerHTML =
      '<section class="lv_admin_panel">' +
        '<div class="lv_admin_toolbar">' +
          '<div class="lv_admin_toolbar__group">' +
            '<input class="lv_admin_input lv_admin_toolbar__search" id="lv_master_kw" type="search" autocomplete="off" placeholder="搜索姓名 / 荣誉" />' +
            '<button class="lv_admin_btn lv_admin_btn--gold" type="button" id="lv_master_search">搜索</button>' +
          "</div>" +
          '<button class="lv_admin_btn lv_admin_btn--primary" type="button" id="lv_master_add">+ 新增传承人</button>' +
        "</div>" +
        '<div class="lv_admin_table_wrap">' +
          '<table class="lv_admin_table">' +
            "<thead><tr>" +
              "<th>ID</th>" +
              "<th>姓名</th>" +
              "<th>所属项目</th>" +
              "<th>荣誉</th>" +
              "<th>简介摘要</th>" +
              '<th class="lv_admin_table__ops">操作</th>' +
            "</tr></thead>" +
            '<tbody id="lv_master_tbody">' +
              '<tr><td colspan="6"><div class="lv_admin_empty">加载中…</div></td></tr>' +
            "</tbody>" +
          "</table>" +
        "</div>" +
        '<div id="lv_master_pager"></div>' +
      "</section>";

    lv_document.getElementById("lv_master_search").addEventListener("click", lv_apply_search);
    lv_document.getElementById("lv_master_kw").addEventListener("keydown", function (lv_event) {
      if (lv_event.key === "Enter") {
        lv_event.preventDefault();
        lv_apply_search();
      }
    });
    lv_document.getElementById("lv_master_add").addEventListener("click", function () {
      lv_open_form(null);
    });
    lv_document.getElementById("lv_master_tbody").addEventListener("click", lv_handle_table_click);
  }

  function lv_apply_search() {
    const lv_kw_input = lv_document.getElementById("lv_master_kw");
    lv_state.kw = (lv_kw_input.value || "").trim();
    lv_state.page = 1;
    lv_load_list();
  }

  function lv_handle_table_click(lv_event) {
    const lv_btn = lv_event.target.closest("[data-lv_master_action]");
    if (!lv_btn) {
      return;
    }
    const lv_id = String(lv_btn.getAttribute("data-id") || "");
    const lv_item = lv_state.list.find(function (lv_row) {
      return String(lv_row.id) === lv_id;
    });
    if (!lv_item) {
      return;
    }
    if (lv_btn.getAttribute("data-lv_master_action") === "edit") {
      lv_open_form(lv_item);
    } else if (lv_btn.getAttribute("data-lv_master_action") === "del") {
      lv_delete_item(lv_item);
    }
  }

  /* ---------- 项目下拉数据 ---------- */
  async function lv_load_heritage() {
    try {
      const lv_res = await lv_api.get("/api/lv_admin/heritage", { page: 1, size: 100 });
      console.log("[lv_admin_master] 项目下拉数据：", lv_res);
      if (!lv_res || lv_res.code !== 0) {
        console.error("[lv_admin_master] 项目数据加载失败：", lv_res);
        lv_heritage_promise = null;
        return [];
      }
      lv_heritage_options = (lv_res.data && lv_res.data.list) || [];
      return lv_heritage_options;
    } catch (lv_err) {
      console.error("[lv_admin_master] 项目数据请求异常：", lv_err);
      lv_heritage_promise = null;
      return [];
    }
  }

  function lv_ensure_heritage() {
    if (lv_heritage_options.length) {
      return Promise.resolve(lv_heritage_options);
    }
    if (!lv_heritage_promise) {
      lv_heritage_promise = lv_load_heritage();
    }
    return lv_heritage_promise;
  }

  /* ---------- 列表 ---------- */
  async function lv_load_list() {
    const lv_tbody = lv_document.getElementById("lv_master_tbody");
    if (!lv_tbody) {
      return;
    }
    lv_tbody.innerHTML = '<tr><td colspan="6"><div class="lv_admin_empty">加载中…</div></td></tr>';

    try {
      const lv_res = await lv_api.get("/api/lv_admin/master", {
        page: lv_state.page,
        size: lv_state.size,
        kw: lv_state.kw
      });
      console.log("[lv_admin_master] 传承人列表：", lv_res);

      if (!lv_res || lv_res.code !== 0) {
        lv_tbody.innerHTML =
          '<tr><td colspan="6"><div class="lv_admin_empty">' +
          lv_esc((lv_res && lv_res.msg) || "传承人列表加载失败") +
          "</div></td></tr>";
        lv_toast((lv_res && lv_res.msg) || "传承人列表加载失败", "error");
        return;
      }

      const lv_data = lv_res.data || {};
      lv_state.list = lv_data.list || [];
      lv_state.total = lv_number(lv_data.total);
      lv_state.page = lv_number(lv_data.page) || lv_state.page;

      const lv_pages = Math.max(1, Math.ceil(lv_state.total / lv_state.size));
      if (lv_state.page > lv_pages) {
        lv_state.page = lv_pages;
        return lv_load_list();
      }

      lv_render_rows();
      lv_render_pager();
    } catch (lv_err) {
      console.error("[lv_admin_master] 传承人列表请求异常：", lv_err);
      lv_tbody.innerHTML = '<tr><td colspan="6"><div class="lv_admin_empty">传承人列表加载失败</div></td></tr>';
      lv_toast(lv_err.message || "传承人列表加载失败", "error");
    }
  }

  function lv_render_rows() {
    const lv_tbody = lv_document.getElementById("lv_master_tbody");
    if (!lv_tbody) {
      return;
    }

    if (!lv_state.list.length) {
      lv_tbody.innerHTML = '<tr><td colspan="6"><div class="lv_admin_empty">暂无符合条件的传承人</div></td></tr>';
      return;
    }

    lv_tbody.innerHTML = lv_state.list
      .map(function (lv_item) {
        const lv_avatar = lv_item.avatar || lv_default_avatar;
        return (
          "<tr>" +
            "<td>" + lv_esc(lv_item.id) + "</td>" +
            "<td>" +
              '<div class="lv_admin_name_cell">' +
                '<img class="lv_admin_avatar" src="' + lv_esc(lv_avatar) + '" alt="' + lv_esc(lv_item.name) + '" loading="lazy" />' +
                "<span>" + lv_esc(lv_item.name) + "</span>" +
              "</div>" +
            "</td>" +
            "<td>" + lv_esc(lv_item.heritage_title || "—") + "</td>" +
            "<td>" + lv_esc(lv_truncate(lv_item.honor, 24) || "—") + "</td>" +
            '<td><div class="lv_admin_cell_sub">' + lv_esc(lv_truncate(lv_item.intro, 42) || "—") + "</div></td>" +
            '<td class="lv_admin_table__ops">' +
              '<button class="lv_admin_btn lv_admin_btn--sm lv_admin_btn--gold" type="button" data-lv_master_action="edit" data-id="' + lv_esc(lv_item.id) + '">编辑</button>' +
              '<button class="lv_admin_btn lv_admin_btn--sm lv_admin_btn--danger" type="button" data-lv_master_action="del" data-id="' + lv_esc(lv_item.id) + '">删除</button>' +
            "</td>" +
          "</tr>"
        );
      })
      .join("");
  }

  function lv_render_pager() {
    const lv_box = lv_document.getElementById("lv_master_pager");
    if (!lv_box) {
      return;
    }
    lv_box.innerHTML = "";
    lv_box.appendChild(
      lv_admin.pager(lv_state.total, lv_state.page, lv_state.size, function (lv_page) {
        lv_state.page = lv_page;
        lv_load_list();
      })
    );
  }

  /* ---------- 新增 / 编辑弹窗 ---------- */
  async function lv_open_form(lv_item) {
    const lv_is_edit = Boolean(lv_item);
    await lv_ensure_heritage();

    const lv_options =
      '<option value="">请选择所属项目</option>' +
      lv_heritage_options
        .map(function (lv_heritage) {
          const lv_selected =
            lv_item && Number(lv_item.heritage_id) === Number(lv_heritage.id) ? " selected" : "";
          return (
            '<option value="' + lv_esc(lv_heritage.id) + '"' + lv_selected + ">" +
            lv_esc(lv_heritage.title) +
            "</option>"
          );
        })
        .join("");

    const lv_html =
      '<label class="lv_admin_field lv_admin_field--full">' +
        '<span class="lv_admin_field__label">所属非遗项目<em>*</em></span>' +
        '<select class="lv_admin_select" name="heritage_id">' + lv_options + "</select>" +
      "</label>" +
      '<label class="lv_admin_field">' +
        '<span class="lv_admin_field__label">传承人姓名<em>*</em></span>' +
        '<input class="lv_admin_input" name="name" type="text" value="' + lv_esc(lv_item ? lv_item.name : "") + '" placeholder="请输入传承人姓名" />' +
      "</label>" +
      '<label class="lv_admin_field">' +
        '<span class="lv_admin_field__label">头像路径</span>' +
        '<input class="lv_admin_input" name="avatar" type="text" value="' + lv_esc(lv_item && lv_item.avatar ? lv_item.avatar : lv_default_avatar) + '" placeholder="' + lv_default_avatar + '" />' +
      "</label>" +
      '<label class="lv_admin_field lv_admin_field--full">' +
        '<span class="lv_admin_field__label">人物简介</span>' +
        '<textarea class="lv_admin_textarea" name="intro" rows="4" placeholder="籍贯、技艺特点、从艺经历等">' + lv_esc(lv_item ? lv_item.intro : "") + "</textarea>" +
      "</label>" +
      '<label class="lv_admin_field lv_admin_field--full">' +
        '<span class="lv_admin_field__label">代表性荣誉</span>' +
        '<input class="lv_admin_input" name="honor" type="text" value="' + lv_esc(lv_item ? lv_item.honor : "") + '" placeholder="如：中国工艺美术大师" />' +
      "</label>";

    lv_admin.open_modal(lv_is_edit ? "编辑传承人" : "新增传承人", lv_html, function (lv_data) {
      return lv_submit_form(lv_item, lv_data);
    });
  }

  async function lv_submit_form(lv_item, lv_data) {
    const lv_heritage_id = Number(lv_data.heritage_id);
    const lv_name = (lv_data.name || "").trim();

    if (!lv_heritage_id) {
      lv_toast("请选择所属非遗项目", "error");
      return;
    }
    if (!lv_name) {
      lv_toast("请填写传承人姓名", "error");
      return;
    }

    const lv_payload = {
      heritage_id: lv_heritage_id,
      name: lv_name,
      avatar: (lv_data.avatar || "").trim() || lv_default_avatar,
      intro: lv_data.intro || "",
      honor: lv_data.honor || ""
    };

    try {
      const lv_res = lv_item
        ? await lv_api.put("/api/lv_admin/master/" + lv_item.id, lv_payload)
        : await lv_api.post("/api/lv_admin/master", lv_payload);
      console.log("[lv_admin_master] 保存传承人响应：", lv_res);

      if (!lv_res || lv_res.code !== 0) {
        lv_toast((lv_res && lv_res.msg) || "保存失败", "error");
        return;
      }

      lv_toast(lv_res.msg || "保存成功");
      lv_admin.close_modal();
      lv_load_list();
    } catch (lv_err) {
      console.error("[lv_admin_master] 保存传承人异常：", lv_err);
      lv_toast(lv_err.message || "保存失败", "error");
    }
  }

  function lv_delete_item(lv_item) {
    lv_admin.confirm_delete("确定删除传承人「" + lv_item.name + "」吗？删除后不可恢复。", async function () {
      try {
        const lv_res = await lv_api.del("/api/lv_admin/master/" + lv_item.id);
        console.log("[lv_admin_master] 删除传承人响应：", lv_res);
        if (!lv_res || lv_res.code !== 0) {
          lv_toast((lv_res && lv_res.msg) || "删除失败", "error");
          return;
        }
        lv_toast(lv_res.msg || "删除成功");
        if (lv_state.list.length === 1 && lv_state.page > 1) {
          lv_state.page -= 1;
        }
        lv_load_list();
      } catch (lv_err) {
        console.error("[lv_admin_master] 删除传承人异常：", lv_err);
        lv_toast(lv_err.message || "删除失败", "error");
      }
    });
  }

  lv_document.addEventListener("DOMContentLoaded", function () {
    if (!lv_admin.guard()) {
      return;
    }
    lv_set_page_title("传承人管理");
    lv_content = lv_admin.render_layout("master", "传承人管理");
    if (!lv_content) {
      return;
    }
    lv_build_skeleton();
    lv_ensure_heritage();
    lv_load_list();
  });
})(window, document);
