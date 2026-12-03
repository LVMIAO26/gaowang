/*
  姓名：【吕淼】 | 学号：【24001010930】 |
  时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：后台分类管理（列表、搜索、新增、编辑、删除、分页）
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
            '<input class="lv_admin_input lv_admin_toolbar__search" id="lv_cate_kw" type="search" autocomplete="off" placeholder="搜索分类名称" />' +
            '<button class="lv_admin_btn lv_admin_btn--gold" type="button" id="lv_cate_search">搜索</button>' +
          "</div>" +
          '<button class="lv_admin_btn lv_admin_btn--primary" type="button" id="lv_cate_add">+ 新增分类</button>' +
        "</div>" +
        '<div class="lv_admin_table_wrap">' +
          '<table class="lv_admin_table">' +
            "<thead><tr>" +
              "<th>ID</th>" +
              "<th>分类名</th>" +
              "<th>简介</th>" +
              "<th>项目数</th>" +
              "<th>创建时间</th>" +
              '<th class="lv_admin_table__ops">操作</th>' +
            "</tr></thead>" +
            '<tbody id="lv_cate_tbody">' +
              '<tr><td colspan="6"><div class="lv_admin_empty">加载中…</div></td></tr>' +
            "</tbody>" +
          "</table>" +
        "</div>" +
        '<div id="lv_cate_pager"></div>' +
      "</section>";

    lv_document.getElementById("lv_cate_search").addEventListener("click", lv_apply_search);
    lv_document.getElementById("lv_cate_kw").addEventListener("keydown", function (lv_event) {
      if (lv_event.key === "Enter") {
        lv_event.preventDefault();
        lv_apply_search();
      }
    });
    lv_document.getElementById("lv_cate_add").addEventListener("click", function () {
      lv_open_form(null);
    });
    lv_document.getElementById("lv_cate_tbody").addEventListener("click", lv_handle_table_click);
  }

  function lv_apply_search() {
    const lv_kw_input = lv_document.getElementById("lv_cate_kw");
    lv_state.kw = (lv_kw_input.value || "").trim();
    lv_state.page = 1;
    lv_load_list();
  }

  function lv_handle_table_click(lv_event) {
    const lv_btn = lv_event.target.closest("[data-lv_cate_action]");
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
    if (lv_btn.getAttribute("data-lv_cate_action") === "edit") {
      lv_open_form(lv_item);
    } else if (lv_btn.getAttribute("data-lv_cate_action") === "del") {
      lv_delete_item(lv_item);
    }
  }

  /* ---------- 列表 ---------- */
  async function lv_load_list() {
    const lv_tbody = lv_document.getElementById("lv_cate_tbody");
    if (!lv_tbody) {
      return;
    }
    lv_tbody.innerHTML = '<tr><td colspan="6"><div class="lv_admin_empty">加载中…</div></td></tr>';

    try {
      const lv_res = await lv_api.get("/api/lv_admin/category", {
        page: lv_state.page,
        size: lv_state.size,
        kw: lv_state.kw
      });
      console.log("[lv_admin_category] 分类列表：", lv_res);

      if (!lv_res || lv_res.code !== 0) {
        lv_tbody.innerHTML =
          '<tr><td colspan="6"><div class="lv_admin_empty">' +
          lv_esc((lv_res && lv_res.msg) || "分类列表加载失败") +
          "</div></td></tr>";
        lv_toast((lv_res && lv_res.msg) || "分类列表加载失败", "error");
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
      console.error("[lv_admin_category] 分类列表请求异常：", lv_err);
      lv_tbody.innerHTML = '<tr><td colspan="6"><div class="lv_admin_empty">分类列表加载失败</div></td></tr>';
      lv_toast(lv_err.message || "分类列表加载失败", "error");
    }
  }

  function lv_render_rows() {
    const lv_tbody = lv_document.getElementById("lv_cate_tbody");
    if (!lv_tbody) {
      return;
    }

    if (!lv_state.list.length) {
      lv_tbody.innerHTML = '<tr><td colspan="6"><div class="lv_admin_empty">暂无符合条件的分类</div></td></tr>';
      return;
    }

    lv_tbody.innerHTML = lv_state.list
      .map(function (lv_item) {
        return (
          "<tr>" +
            "<td>" + lv_esc(lv_item.id) + "</td>" +
            '<td><div class="lv_admin_cell_title">' + lv_esc(lv_item.cate_name) + "</div></td>" +
            '<td><div class="lv_admin_cell_sub">' + lv_esc(lv_truncate(lv_item.cate_desc, 48) || "—") + "</div></td>" +
            "<td>" + lv_number(lv_item.project_count) + "</td>" +
            "<td>" + lv_esc(lv_format_date(lv_item.create_time)) + "</td>" +
            '<td class="lv_admin_table__ops">' +
              '<button class="lv_admin_btn lv_admin_btn--sm lv_admin_btn--gold" type="button" data-lv_cate_action="edit" data-id="' + lv_esc(lv_item.id) + '">编辑</button>' +
              '<button class="lv_admin_btn lv_admin_btn--sm lv_admin_btn--danger" type="button" data-lv_cate_action="del" data-id="' + lv_esc(lv_item.id) + '">删除</button>' +
            "</td>" +
          "</tr>"
        );
      })
      .join("");
  }

  function lv_render_pager() {
    const lv_box = lv_document.getElementById("lv_cate_pager");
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
  function lv_open_form(lv_item) {
    const lv_is_edit = Boolean(lv_item);

    const lv_html =
      '<label class="lv_admin_field lv_admin_field--full">' +
        '<span class="lv_admin_field__label">分类名称<em>*</em></span>' +
        '<input class="lv_admin_input" name="cate_name" type="text" value="' + lv_esc(lv_item ? lv_item.cate_name : "") + '" placeholder="如：剪纸、刺绣、皮影" />' +
      "</label>" +
      '<label class="lv_admin_field lv_admin_field--full">' +
        '<span class="lv_admin_field__label">分类简介</span>' +
        '<textarea class="lv_admin_textarea" name="cate_desc" rows="4" placeholder="简要介绍该分类的技艺特征与代表项目">' + lv_esc(lv_item ? lv_item.cate_desc : "") + "</textarea>" +
      "</label>";

    lv_admin.open_modal(lv_is_edit ? "编辑分类" : "新增分类", lv_html, function (lv_data) {
      return lv_submit_form(lv_item, lv_data);
    });
  }

  async function lv_submit_form(lv_item, lv_data) {
    const lv_cate_name = (lv_data.cate_name || "").trim();
    if (!lv_cate_name) {
      lv_toast("请填写分类名称", "error");
      return;
    }

    const lv_payload = {
      cate_name: lv_cate_name,
      cate_desc: lv_data.cate_desc || ""
    };

    try {
      const lv_res = lv_item
        ? await lv_api.put("/api/lv_admin/category/" + lv_item.id, lv_payload)
        : await lv_api.post("/api/lv_admin/category", lv_payload);
      console.log("[lv_admin_category] 保存分类响应：", lv_res);

      if (!lv_res || lv_res.code !== 0) {
        lv_toast((lv_res && lv_res.msg) || "保存失败", "error");
        return;
      }

      lv_toast(lv_res.msg || "保存成功");
      lv_admin.close_modal();
      lv_load_list();
    } catch (lv_err) {
      console.error("[lv_admin_category] 保存分类异常：", lv_err);
      lv_toast(lv_err.message || "保存失败", "error");
    }
  }

  function lv_delete_item(lv_item) {
    lv_admin.confirm_delete("确定删除分类「" + lv_item.cate_name + "」吗？删除后不可恢复。", async function () {
      try {
        const lv_res = await lv_api.del("/api/lv_admin/category/" + lv_item.id);
        console.log("[lv_admin_category] 删除分类响应：", lv_res);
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
        console.error("[lv_admin_category] 删除分类异常：", lv_err);
        lv_toast(lv_err.message || "删除失败", "error");
      }
    });
  }

  lv_document.addEventListener("DOMContentLoaded", function () {
    if (!lv_admin.guard()) {
      return;
    }
    lv_set_page_title("分类管理");
    lv_content = lv_admin.render_layout("category", "分类管理");
    if (!lv_content) {
      return;
    }
    lv_build_skeleton();
    lv_load_list();
  });
})(window, document);
