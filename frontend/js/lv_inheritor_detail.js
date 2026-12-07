/*
  姓名：【吕淼】 | 学号：【24001010930】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：传承人详情脚本（读取 id、渲染人物档案、代表项目与同分类传承人）
*/

(function (lv_window, lv_document) {
  "use strict";

  const lv_level_class = {
    "国家级": "lv_tag--national",
    "省级": "lv_tag--province",
    "市级": "lv_tag--city"
  };

  const lv_id = parseInt(lv_query("id"), 10);
  const lv_state = {
    id: lv_id > 0 ? lv_id : 0
  };

  const lv_el = {
    empty: lv_document.getElementById("lv_idetail_empty"),
    main: lv_document.getElementById("lv_idetail_main"),
    crumb: lv_document.getElementById("lv_idetail_crumb"),
    avatar: lv_document.getElementById("lv_idetail_avatar"),
    level: lv_document.getElementById("lv_idetail_level"),
    project: lv_document.getElementById("lv_idetail_project"),
    name: lv_document.getElementById("lv_idetail_name"),
    area: lv_document.getElementById("lv_idetail_area"),
    honor: lv_document.getElementById("lv_idetail_honor"),
    intro: lv_document.getElementById("lv_idetail_intro"),
    time: lv_document.getElementById("lv_idetail_time"),
    project_block: lv_document.getElementById("lv_idetail_project_block"),
    cover_link: lv_document.getElementById("lv_idetail_cover_link"),
    cover: lv_document.getElementById("lv_idetail_cover"),
    plevel: lv_document.getElementById("lv_idetail_plevel"),
    parea: lv_document.getElementById("lv_idetail_parea"),
    ptitle: lv_document.getElementById("lv_idetail_ptitle"),
    pintro: lv_document.getElementById("lv_idetail_pintro"),
    pviews: lv_document.getElementById("lv_idetail_pviews"),
    pbtn: lv_document.getElementById("lv_idetail_pbtn"),
    others: lv_document.getElementById("lv_idetail_others")
  };

  function lv_level_tag(lv_level) {
    const lv_cls = lv_level_class[lv_level] || "lv_tag--city";
    return '<span class="lv_tag ' + lv_cls + '">' + lv_escape_html(lv_level || "市级") + "</span>";
  }

  function lv_show_empty(lv_msg) {
    if (lv_el.main) {
      lv_el.main.hidden = true;
    }
    if (!lv_el.empty) {
      return;
    }
    lv_el.empty.hidden = false;
    lv_el.empty.innerHTML =
      '<section class="lv_empty">' +
      '<p class="lv_inh__empty_title">' + lv_escape_html(lv_msg || "未找到该传承人档案") + "</p>" +
      '<p class="lv_inh__empty_tip">链接可能已失效，或档案尚未收录</p>' +
      '<div class="lv_idetail__empty_actions"><a class="lv_btn" href="./inheritor.html">返回传承档案</a></div>' +
      "</section>";
  }

  function lv_render_others(lv_list) {
    if (!lv_el.others) {
      return;
    }
    if (!Array.isArray(lv_list) || !lv_list.length) {
      lv_el.others.innerHTML = '<p class="lv_idetail__muted">暂无同分类传承人档案。</p>';
      return;
    }
    lv_el.others.innerHTML = lv_list
      .map(function (lv_item) {
        const lv_avatar = lv_item.avatar || "./images/lv_avatar_01.svg";
        return (
          '<a class="lv_idetail__other" href="./inheritor_detail.html?id=' + encodeURIComponent(lv_item.id) + '">' +
          '<img class="lv_idetail__other_avatar" src="' + lv_escape_html(lv_avatar) + '" alt="' + lv_escape_html(lv_item.name || "传承人") + '" loading="lazy" />' +
          '<span class="lv_idetail__other_body">' +
          '<span class="lv_idetail__other_name">' + lv_escape_html(lv_item.name || "佚名") + "</span>" +
          '<span class="lv_idetail__other_meta">' + lv_level_tag(lv_item.level) +
          "<span>" + lv_escape_html(lv_item.heritage_title || "暂未关联项目") + "</span></span>" +
          "</span></a>"
        );
      })
      .join("");
  }

  function lv_render_detail(lv_data) {
    const lv_master = lv_data.master;
    const lv_heritage = lv_data.heritage || null;

    lv_el.avatar.src = lv_master.avatar || "./images/lv_avatar_01.svg";
    lv_el.avatar.alt = lv_master.name || "传承人";
    lv_el.name.textContent = lv_master.name || "佚名";
    lv_el.crumb.textContent = lv_master.name || "传承人档案";
    lv_el.project.textContent = lv_heritage && lv_heritage.title ? "所属项目：" + lv_heritage.title : "暂未关联非遗项目";
    lv_el.area.textContent = "流传地区：" + (lv_heritage && lv_heritage.area ? lv_heritage.area : "待补充");

    if (lv_heritage && lv_heritage.level) {
      lv_el.level.className = "lv_tag " + (lv_level_class[lv_heritage.level] || "lv_tag--city");
      lv_el.level.textContent = lv_heritage.level;
      lv_el.level.hidden = false;
    } else {
      lv_el.level.hidden = true;
    }

    if (lv_master.honor) {
      lv_el.honor.textContent = "荣誉：" + lv_master.honor;
      lv_el.honor.hidden = false;
    } else {
      lv_el.honor.hidden = true;
    }

    lv_el.intro.textContent = lv_master.intro || "暂无传承人简介。";
    lv_el.time.textContent = "入档时间：" + (lv_format_date(lv_master.create_time) || "待补充");

    if (lv_heritage && lv_heritage.id) {
      const lv_href = "./detail.html?id=" + encodeURIComponent(lv_heritage.id);
      lv_el.project_block.hidden = false;
      lv_el.cover_link.href = lv_href;
      lv_el.pbtn.href = lv_href;
      lv_el.cover.src = lv_heritage.cover_img || "./images/lv_cover_01.svg";
      lv_el.cover.alt = lv_heritage.title || "非遗项目封面";
      lv_el.plevel.className = "lv_tag " + (lv_level_class[lv_heritage.level] || "lv_tag--city");
      lv_el.plevel.textContent = lv_heritage.level || "市级";
      lv_el.parea.textContent = lv_heritage.area || "地区待补充";
      lv_el.ptitle.textContent = lv_heritage.title || "未命名项目";
      lv_el.pintro.textContent = lv_heritage.intro || "暂无项目简介。";
      lv_el.pviews.textContent = "浏览量：" + (Number(lv_heritage.view_count) || 0);
    } else {
      lv_el.project_block.hidden = true;
    }

    lv_render_others(lv_data.others);
    lv_set_page_title(lv_master.name || "传承人档案");
    lv_el.empty.hidden = true;
    lv_el.main.hidden = false;
  }

  async function lv_load_detail() {
    if (!lv_state.id) {
      console.error("[lv_inheritor_detail] URL 缺少合法的 id 参数");
      lv_show_empty("未找到该传承人档案");
      return;
    }
    try {
      const lv_res = await lv_api.get("/api/lv_master/detail", { id: lv_state.id });
      console.log("[lv_inheritor_detail] 传承人详情接口返回：", lv_res);
      if (!lv_res || lv_res.code !== 0 || !lv_res.data || !lv_res.data.master) {
        console.error("[lv_inheritor_detail] 详情获取失败：", lv_res && lv_res.msg);
        lv_show_empty((lv_res && lv_res.msg) || "未找到该传承人档案");
        return;
      }
      lv_render_detail(lv_res.data);
    } catch (lv_err) {
      console.error("[lv_inheritor_detail] 详情请求异常：", lv_err);
      lv_show_empty("传承人档案加载失败");
    }
  }

  if (lv_document.readyState === "loading") {
    lv_document.addEventListener("DOMContentLoaded", lv_load_detail);
  } else {
    lv_load_detail();
  }
})(window, document);
