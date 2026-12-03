/*
  姓名：【吕淼】 | 学号：【24001010930】 |
  时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：后台非遗项目管理（列表、搜索、分类筛选、新增、编辑、删除、分页）
*/

(function (lv_window, lv_document) {
  "use strict";

  const lv_state = {
    page: 1,
    size: 10,
    kw: "",
    cate_id: "",
    list: [],
    total: 0
  };

  const lv_default_cover = "./images/lv_cover_01.svg";
  const lv_levels = ["国家级", "省级", "市级"];

  let lv_categories = [];
  let lv_cate_promise = null;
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
            '<input class="lv_admin_input lv_admin_toolbar__search" id="lv_fei_kw" type="search" autocomplete="off" placeholder="搜索标题 / 地区" />' +
            '<select class="lv_admin_select" id="lv_fei_cate"><option value="">全部分类</option></select>' +
            '<button class="lv_admin_btn lv_admin_btn--gold" type="button" id="lv_fei_search">搜索</button>' +
          "</div>" +
          '<button class="lv_admin_btn lv_admin_btn--primary" type="button" id="lv_fei_add">+ 新增项目</button>' +
        "</div>" +
        '<div class="lv_admin_table_wrap">' +
          '<table class="lv_admin_table">' +
            "<thead><tr>" +
              "<th>ID</th>" +
              "<th>封面</th>" +
              "<th>标题</th>" +
              "<th>分类</th>" +
              "<th>地区</th>" +
              "<th>等级</th>" +
              "<th>浏览量</th>" +
              "<th>创建时间</th>" +
              '<th class="lv_admin_table__ops">操作</th>' +
            "</tr></thead>" +
            '<tbody id="lv_fei_tbody">' +
              '<tr><td colspan="9"><div class="lv_admin_empty">加载中…</div></td></tr>' +
            "</tbody>" +
          "</table>" +
        "</div>" +
        '<div id="lv_fei_pager"></div>' +
      "</section>";

    lv_document.getElementById("lv_fei_search").addEventListener("click", lv_apply_search);
    lv_document.getElementById("lv_fei_kw").addEventListener("keydown", function (lv_event) {
      if (lv_event.key === "Enter") {
        lv_event.preventDefault();
        lv_apply_search();
      }
    });
    lv_document.getElementById("lv_fei_cate").addEventListener("change", lv_apply_search);
    lv_document.getElementById("lv_fei_add").addEventListener("click", function () {
      lv_open_form(null);
    });
    lv_document.getElementById("lv_fei_tbody").addEventListener("click", lv_handle_table_click);
  }

  function lv_apply_search() {
    const lv_kw_input = lv_document.getElementById("lv_fei_kw");
    const lv_cate_select = lv_document.getElementById("lv_fei_cate");
    lv_state.kw = (lv_kw_input.value || "").trim();
    lv_state.cate_id = lv_cate_select.value || "";
    lv_state.page = 1;
    lv_load_list();
  }

  function lv_handle_table_click(lv_event) {
    const lv_btn = lv_event.target.closest("[data-lv_fei_action]");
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
    if (lv_btn.getAttribute("data-lv_fei_action") === "edit") {
      lv_open_form(lv_item);
    } else if (lv_btn.getAttribute("data-lv_fei_action") === "del") {
      lv_delete_item(lv_item);
    }
  }

  /* ---------- 数据加载 ---------- */
  async function lv_load_categories() {
    try {
      const lv_res = await lv_api.get("/api/lv_admin/category", { page: 1, size: 100 });
      console.log("[lv_admin_fei] 分类数据：", lv_res);
      if (!lv_res || lv_res.code !== 0) {
        console.error("[lv_admin_fei] 分类加载失败：", lv_res);
        lv_cate_promise = null;
        return [];
      }
      lv_categories = (lv_res.data && lv_res.data.list) || [];
      lv_fill_cate_filter();
      return lv_categories;
    } catch (lv_err) {
      console.error("[lv_admin_fei] 分类请求异常：", lv_err);
      lv_cate_promise = null;
      return [];
    }
  }

  function lv_ensure_categories() {
    if (lv_categories.length) {
      return Promise.resolve(lv_categories);
    }
    if (!lv_cate_promise) {
      lv_cate_promise = lv_load_categories();
    }
    return lv_cate_promise;
  }

  function lv_fill_cate_filter() {
    const lv_select = lv_document.getElementById("lv_fei_cate");
    if (!lv_select) {
      return;
    }
    const lv_current = lv_select.value;
    lv_select.innerHTML =
      '<option value="">全部分类</option>' +
      lv_categories
        .map(function (lv_item) {
          return '<option value="' + lv_esc(lv_item.id) + '">' + lv_esc(lv_item.cate_name) + "</option>";
        })
        .join("");
    lv_select.value = lv_current;
    if (!lv_select.value && lv_state.cate_id) {
      lv_select.value = lv_state.cate_id;
    }
  }

  async function lv_load_list() {
    const lv_tbody = lv_document.getElementById("lv_fei_tbody");
    if (!lv_tbody) {
      return;
    }
    lv_tbody.innerHTML = '<tr><td colspan="9"><div class="lv_admin_empty">加载中…</div></td></tr>';

    try {
      const lv_res = await lv_api.get("/api/lv_admin/heritage", {
        page: lv_state.page,
        size: lv_state.size,
        kw: lv_state.kw,
        cate_id: lv_state.cate_id
      });
      console.log("[lv_admin_fei] 项目列表：", lv_res);

      if (!lv_res || lv_res.code !== 0) {
        lv_tbody.innerHTML =
          '<tr><td colspan="9"><div class="lv_admin_empty">' +
          lv_esc((lv_res && lv_res.msg) || "项目列表加载失败") +
          "</div></td></tr>";
        lv_toast((lv_res && lv_res.msg) || "项目列表加载失败", "error");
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
      console.error("[lv_admin_fei] 项目列表请求异常：", lv_err);
      lv_tbody.innerHTML = '<tr><td colspan="9"><div class="lv_admin_empty">项目列表加载失败</div></td></tr>';
      lv_toast(lv_err.message || "项目列表加载失败", "error");
    }
  }

  function lv_render_rows() {
    const lv_tbody = lv_document.getElementById("lv_fei_tbody");
    if (!lv_tbody) {
      return;
    }

    if (!lv_state.list.length) {
      lv_tbody.innerHTML = '<tr><td colspan="9"><div class="lv_admin_empty">暂无符合条件的非遗项目</div></td></tr>';
      return;
    }

    lv_tbody.innerHTML = lv_state.list
      .map(function (lv_item) {
        const lv_cover = lv_item.cover_img || lv_default_cover;
        return (
          "<tr>" +
            "<td>" + lv_esc(lv_item.id) + "</td>" +
            '<td><img class="lv_admin_thumb" src="' + lv_esc(lv_cover) + '" alt="' + lv_esc(lv_item.title) + '" loading="lazy" /></td>' +
            "<td>" +
              '<div class="lv_admin_cell_title">' + lv_esc(lv_item.title) + "</div>" +
              '<div class="lv_admin_cell_sub">' + lv_esc(lv_truncate(lv_item.intro, 30)) + "</div>" +
            "</td>" +
            "<td>" + lv_esc(lv_item.cate_name || "—") + "</td>" +
            "<td>" + lv_esc(lv_item.area || "—") + "</td>" +
            "<td>" + lv_admin.status_badge(lv_item.level) + "</td>" +
            "<td>" + lv_number(lv_item.view_count) + "</td>" +
            "<td>" + lv_esc(lv_format_date(lv_item.create_time)) + "</td>" +
            '<td class="lv_admin_table__ops">' +
              '<button class="lv_admin_btn lv_admin_btn--sm lv_admin_btn--gold" type="button" data-lv_fei_action="edit" data-id="' + lv_esc(lv_item.id) + '">编辑</button>' +
              '<button class="lv_admin_btn lv_admin_btn--sm lv_admin_btn--danger" type="button" data-lv_fei_action="del" data-id="' + lv_esc(lv_item.id) + '">删除</button>' +
            "</td>" +
          "</tr>"
        );
      })
      .join("");
  }

  function lv_render_pager() {
    const lv_box = lv_document.getElementById("lv_fei_pager");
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

  /* ---------- 工艺步骤转换 ---------- */
  function lv_parse_steps(lv_text) {
    return String(lv_text || "")
      .split(/\r?\n/)
      .map(function (lv_line) {
        return lv_line.trim();
      })
      .filter(Boolean)
      .map(function (lv_line, lv_index) {
        const lv_pos = lv_line.indexOf("|");
        if (lv_pos < 0) {
          return { step: lv_index + 1, title: lv_line, desc: "" };
        }
        return {
          step: lv_index + 1,
          title: lv_line.slice(0, lv_pos).trim(),
          desc: lv_line.slice(lv_pos + 1).trim()
        };
      });
  }

  function lv_steps_to_text(lv_value) {
    let lv_list = lv_value;
    if (typeof lv_value === "string") {
      try {
        lv_list = JSON.parse(lv_value);
      } catch (lv_err) {
        lv_list = [];
      }
    }
    if (!Array.isArray(lv_list)) {
      return "";
    }
    return lv_list
      .map(function (lv_step) {
        if (typeof lv_step === "string") {
          return lv_step;
        }
        return (lv_step.title || "") + "|" + (lv_step.desc || "");
      })
      .join("\n");
  }

  /* ---------- 新增 / 编辑弹窗 ---------- */
  async function lv_open_form(lv_item) {
    const lv_is_edit = Boolean(lv_item);
    await lv_ensure_categories();

    const lv_cate_options =
      '<option value="">请选择分类</option>' +
      lv_categories
        .map(function (lv_cate) {
          const lv_selected =
            lv_item && Number(lv_item.cate_id) === Number(lv_cate.id) ? " selected" : "";
          return '<option value="' + lv_esc(lv_cate.id) + '"' + lv_selected + ">" + lv_esc(lv_cate.cate_name) + "</option>";
        })
        .join("");

    const lv_level_options = lv_levels
      .map(function (lv_level) {
        const lv_current_level = lv_item ? lv_item.level : "国家级";
        const lv_selected = lv_current_level === lv_level ? " selected" : "";
        return '<option value="' + lv_level + '"' + lv_selected + ">" + lv_level + "</option>";
      })
      .join("");

    const lv_cover = lv_item && lv_item.cover_img ? lv_item.cover_img : lv_default_cover;
    const lv_steps = lv_item ? lv_steps_to_text(lv_item.craft_step) : "";

    const lv_html =
      '<label class="lv_admin_field">' +
        '<span class="lv_admin_field__label">所属分类<em>*</em></span>' +
        '<select class="lv_admin_select" name="cate_id">' + lv_cate_options + "</select>" +
      "</label>" +
      '<label class="lv_admin_field">' +
        '<span class="lv_admin_field__label">项目标题<em>*</em></span>' +
        '<input class="lv_admin_input" name="title" type="text" value="' + lv_esc(lv_item ? lv_item.title : "") + '" placeholder="如：南京云锦木机妆花手工织造技艺" />' +
      "</label>" +
      '<label class="lv_admin_field lv_admin_field--full">' +
        '<span class="lv_admin_field__label">一句话简介</span>' +
        '<input class="lv_admin_input" name="intro" type="text" value="' + lv_esc(lv_item ? lv_item.intro : "") + '" placeholder="用于列表页展示的简短介绍" />' +
      "</label>" +
      '<label class="lv_admin_field lv_admin_field--full">' +
        '<span class="lv_admin_field__label">正文内容</span>' +
        '<textarea class="lv_admin_textarea" name="content" rows="5" placeholder="项目的历史渊源、艺术特征、传承价值等">' + lv_esc(lv_item ? lv_item.content : "") + "</textarea>" +
      "</label>" +
      '<label class="lv_admin_field lv_admin_field--full">' +
        '<span class="lv_admin_field__label">工艺步骤</span>' +
        '<textarea class="lv_admin_textarea" name="craft_step_text" rows="4" placeholder="每行一个步骤，格式：步骤标题|步骤描述">' + lv_esc(lv_steps) + "</textarea>" +
        '<span class="lv_admin_field__hint">每行一个步骤，使用竖线「|」分隔标题与描述，例如：选料|挑选纹样所需的丝线与金线。</span>' +
      "</label>" +
      '<label class="lv_admin_field">' +
        '<span class="lv_admin_field__label">封面路径</span>' +
        '<input class="lv_admin_input" name="cover_img" type="text" value="' + lv_esc(lv_cover) + '" placeholder="' + lv_default_cover + '" />' +
      "</label>" +
      '<label class="lv_admin_field">' +
        '<span class="lv_admin_field__label">所属地区</span>' +
        '<input class="lv_admin_input" name="area" type="text" value="' + lv_esc(lv_item ? lv_item.area : "") + '" placeholder="如：江苏南京" />' +
      "</label>" +
      '<label class="lv_admin_field">' +
        '<span class="lv_admin_field__label">项目等级</span>' +
        '<select class="lv_admin_select" name="level">' + lv_level_options + "</select>" +
      "</label>" +
      '<label class="lv_admin_field">' +
        '<span class="lv_admin_field__label">浏览量</span>' +
        '<input class="lv_admin_input" name="view_count" type="number" min="0" step="1" value="' + lv_esc(lv_item ? lv_item.view_count : 0) + '" />' +
      "</label>";

    lv_admin.open_modal(lv_is_edit ? "编辑非遗项目" : "新增非遗项目", lv_html, function (lv_data) {
      return lv_submit_form(lv_item, lv_data);
    });
  }

  async function lv_submit_form(lv_item, lv_data) {
    const lv_cate_id = Number(lv_data.cate_id);
    const lv_title = (lv_data.title || "").trim();

    if (!lv_cate_id) {
      lv_toast("请选择所属分类", "error");
      return;
    }
    if (!lv_title) {
      lv_toast("请填写项目标题", "error");
      return;
    }

    const lv_payload = {
      cate_id: lv_cate_id,
      title: lv_title,
      intro: lv_data.intro || "",
      content: lv_data.content || "",
      craft_step: lv_parse_steps(lv_data.craft_step_text),
      cover_img: (lv_data.cover_img || "").trim() || lv_default_cover,
      area: lv_data.area || "",
      level: lv_data.level || "国家级",
      view_count: lv_data.view_count === "" ? 0 : lv_data.view_count
    };

    try {
      const lv_res = lv_item
        ? await lv_api.put("/api/lv_admin/heritage/" + lv_item.id, lv_payload)
        : await lv_api.post("/api/lv_admin/heritage", lv_payload);
      console.log("[lv_admin_fei] 保存项目响应：", lv_res);

      if (!lv_res || lv_res.code !== 0) {
        lv_toast((lv_res && lv_res.msg) || "保存失败", "error");
        return;
      }

      lv_toast(lv_res.msg || "保存成功");
      lv_admin.close_modal();
      lv_load_list();
    } catch (lv_err) {
      console.error("[lv_admin_fei] 保存项目异常：", lv_err);
      lv_toast(lv_err.message || "保存失败", "error");
    }
  }

  function lv_delete_item(lv_item) {
    lv_admin.confirm_delete(
      "确定删除《" + lv_item.title + "》吗？该操作会同时清除相关收藏、传承人与浏览记录，且不可恢复。",
      async function () {
        try {
          const lv_res = await lv_api.del("/api/lv_admin/heritage/" + lv_item.id);
          console.log("[lv_admin_fei] 删除项目响应：", lv_res);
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
          console.error("[lv_admin_fei] 删除项目异常：", lv_err);
          lv_toast(lv_err.message || "删除失败", "error");
        }
      }
    );
  }

  lv_document.addEventListener("DOMContentLoaded", function () {
    if (!lv_admin.guard()) {
      return;
    }
    lv_set_page_title("非遗项目管理");
    lv_content = lv_admin.render_layout("fei", "非遗项目管理");
    if (!lv_content) {
      return;
    }
    lv_build_skeleton();
    lv_ensure_categories();
    lv_load_list();
  });
})(window, document);
