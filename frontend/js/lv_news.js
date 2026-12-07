/*
  姓名：【吕淼】 | 学号：【24001010930】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：资讯中心脚本（10 条真实资讯渲染、分类纯前端筛选、锚点定位与高亮）
*/

(function (lv_window, lv_document) {
  "use strict";

  const lv_cate_map = {
    policy: { name: "政策", tag: "lv_tag--national" },
    intl: { name: "国际", tag: "lv_tag--province" },
    activity: { name: "活动", tag: "lv_tag--city" },
    exhibition: { name: "展览", tag: "lv_tag--province" },
    inheritance: { name: "传承", tag: "lv_tag--city" }
  };

  /* 10 条已核实的真实资讯（标题、日期、来源链接不得改动） */
  const lv_news_data = [
    {
      id: 1,
      date: "2026-12-01",
      cate: "intl",
      title: "「中餐」列入联合国教科文组织人类非物质文化遗产代表作名录，中国总数达 46 项",
      summary:
        "联合国教科文组织将「中餐」列入人类非物质文化遗产代表作名录。至此，中国列入该名录的项目总数达到 46 项。饮食类非遗的保护与传承再次受到广泛关注。",
      source: "https://www.ihchina.cn/news_details/31733.html"
    },
    {
      id: 2,
      date: "2026-11-30",
      cate: "intl",
      title: "联合国教科文组织第 21 届非遗大会在福建厦门开幕，这是大会首次在中国举办",
      summary:
        "联合国教科文组织保护非物质文化遗产政府间委员会第 21 届会议在福建厦门开幕。这是该大会首次在中国举办，各缔约国代表将围绕非遗保护展开审议与交流。",
      source: "https://www.ihchina.cn/news_details/31732.html"
    },
    {
      id: 3,
      date: "2026-11-25",
      cate: "exhibition",
      title: "“梨墨千年 活字新生——中国活字印刷术保护成果展”在浙江省非物质文化遗产馆开展（11 月 22 日开展）",
      summary:
        "中国活字印刷术保护成果展在浙江省非物质文化遗产馆开展，展览于 11 月 22 日开幕。展览以梨墨与活字为线索，呈现这项传统技艺的保护成果与当代表达。",
      source: "https://www.ihchina.cn/news2_details/31726.html"
    },
    {
      id: 4,
      date: "2026-11-24",
      cate: "policy",
      title: "文化和旅游部、教育部印发《中国非物质文化遗产传承人研修培训计划实施方案（2026—2030）》",
      summary:
        "文化和旅游部、教育部联合印发传承人研修培训计划实施方案，明确 2026—2030 年的工作目标与任务。方案聚焦传承人能力提升，推动研修培训与院校教育资源衔接。",
      source: "https://www.ihchina.cn/news_details/31723.html"
    },
    {
      id: 5,
      date: "2026-10-16",
      cate: "activity",
      title: "第四届中国非物质文化遗产保护年会在辽宁朝阳开幕，举办“五好非遗大集”、非遗舞蹈大巡礼等活动",
      summary:
        "第四届中国非物质文化遗产保护年会在辽宁朝阳开幕。年会期间举办“五好非遗大集”、非遗舞蹈大巡礼等活动，集中展示各地非遗保护成果。",
      source: "https://www.news.cn/politics/20261016/0229af2fdb0142bea631758b7ff2a578/c.html"
    },
    {
      id: 6,
      date: "2026-06-26",
      cate: "inheritance",
      title: "2025 中国非遗年度新闻人物揭晓，丁春梅等 10 人（集体）入选（6 月 25 日在中国非物质文化遗产馆揭晓）",
      summary:
        "2025 中国非遗年度新闻人物在中国非物质文化遗产馆揭晓，丁春梅等 10 人（集体）入选。评选关注在非遗保护传承中作出突出贡献的个人与团队。",
      source: "https://www.cflac.org.cn/new_zixun/202606/t20260626_1366895.html"
    },
    {
      id: 7,
      date: "2026-06-13",
      cate: "activity",
      title: "2026 年“文化和自然遗产日”：北京非遗嘉年华 6 月 12—14 日举办，广州发布 22 家非遗工坊",
      summary:
        "2026 年“文化和自然遗产日”期间，北京非遗嘉年华于 6 月 12—14 日举办。广州同期发布 22 家非遗工坊，各地以展览、市集、体验等形式开展活动。",
      source: "https://www.news.cn/local/20260613/864e5a7a09f54b46bab85c8f564d92d2/c.html"
    },
    {
      id: 8,
      date: "2025-03-18",
      cate: "inheritance",
      title: "习近平总书记在贵州黎平肇兴侗寨考察，了解民族传统文化保护传承等情况",
      summary:
        "习近平总书记在贵州黎平肇兴侗寨考察，了解民族传统文化保护传承等情况。侗寨的鼓楼、风雨桥与侗族大歌等文化事象，是当地民族文化的重要组成部分。",
      source: "https://www.ihchina.cn/news_details/29815.html"
    },
    {
      id: 9,
      date: "2025-02-11",
      cate: "activity",
      title: "首个“非遗版”春节年味更浓，庙会、醒狮、英歌舞、龙舞等年俗活动广泛开展",
      summary:
        "首个“非遗版”春节年味更浓，各地庙会、醒狮、英歌舞、龙舞等年俗活动广泛开展。传统年俗在节日氛围中焕发活力，也让更多人走近非遗。",
      source: "https://www.news.cn/politics/20250211/f0ec8f53afd44a8eada97d608978bee2/c.html"
    },
    {
      id: 10,
      date: "2024-12-04",
      cate: "intl",
      title: "“春节——中国人庆祝传统新年的社会实践”列入人类非物质文化遗产代表作名录，中国项目总数达 44 项",
      summary:
        "“春节——中国人庆祝传统新年的社会实践”被列入人类非物质文化遗产代表作名录。至此，中国列入该名录的项目总数达到 44 项，春节文化获得更广泛的国际关注。",
      source: "https://www.news.cn/zt/cjsycg/index.html"
    }
  ];

  const lv_el = {
    filters: lv_document.getElementById("lv_news_filters"),
    focus_wrap: lv_document.getElementById("lv_news_focus_wrap"),
    list: lv_document.getElementById("lv_news_list"),
    empty: lv_document.getElementById("lv_news_empty"),
    count: lv_document.getElementById("lv_news_count")
  };

  let lv_active_cate = "all";

  function lv_escape(lv_val) {
    return lv_window.lv_escape_html(lv_val);
  }

  function lv_meta_html(lv_item) {
    const lv_cate = lv_cate_map[lv_item.cate] || lv_cate_map.policy;
    return (
      '<div class="lv_news__meta">' +
        '<time class="lv_news__date" datetime="' + lv_escape(lv_item.date) + '">' + lv_escape(lv_item.date) + "</time>" +
        '<span class="lv_tag ' + lv_cate.tag + '">' + lv_escape(lv_cate.name) + "</span>" +
      "</div>"
    );
  }

  function lv_source_html(lv_item) {
    return (
      '<a class="lv_news__source" href="' + lv_escape(lv_item.source) + '" target="_blank" rel="noopener">查看来源 →</a>'
    );
  }

  function lv_focus_html(lv_item) {
    return (
      '<article class="lv_news__focus lv_card" id="lv_news_' + lv_item.id + '" data-lv_cate="' + lv_escape(lv_item.cate) + '">' +
        '<p class="lv_news__focus_label">焦点</p>' +
        lv_meta_html(lv_item) +
        '<h2 class="lv_news__focus_title">' + lv_escape(lv_item.title) + "</h2>" +
        '<p class="lv_news__summary">' + lv_escape(lv_item.summary) + "</p>" +
        lv_source_html(lv_item) +
      "</article>"
    );
  }

  function lv_item_html(lv_item) {
    return (
      '<article class="lv_news__item lv_card" id="lv_news_' + lv_item.id + '" data-lv_cate="' + lv_escape(lv_item.cate) + '">' +
        lv_meta_html(lv_item) +
        '<h3 class="lv_news__title">' + lv_escape(lv_item.title) + "</h3>" +
        '<p class="lv_news__summary">' + lv_escape(lv_item.summary) + "</p>" +
        lv_source_html(lv_item) +
      "</article>"
    );
  }

  function lv_render() {
    lv_el.focus_wrap.innerHTML = lv_focus_html(lv_news_data[0]);
    lv_el.list.innerHTML = lv_news_data.slice(1).map(lv_item_html).join("");
    lv_apply_filter();
  }

  function lv_apply_filter() {
    let lv_shown = 0;

    const lv_focus_card = lv_el.focus_wrap.querySelector(".lv_news__focus");
    const lv_focus_match = lv_focus_card &&
      (lv_active_cate === "all" || lv_focus_card.getAttribute("data-lv_cate") === lv_active_cate);
    lv_el.focus_wrap.hidden = !lv_focus_match;
    if (lv_focus_match) {
      lv_shown += 1;
    }

    Array.prototype.forEach.call(lv_el.list.children, function (lv_node) {
      const lv_match = lv_active_cate === "all" || lv_node.getAttribute("data-lv_cate") === lv_active_cate;
      lv_node.hidden = !lv_match;
      if (lv_match) {
        lv_shown += 1;
      }
    });

    lv_el.empty.hidden = lv_shown > 0;
    lv_el.count.textContent = "共 " + lv_news_data.length + " 条资讯 · 当前显示 " + lv_shown + " 条";
  }

  function lv_set_filter(lv_key) {
    lv_active_cate = lv_key || "all";
    Array.prototype.forEach.call(lv_el.filters.querySelectorAll("[data-lv_cate]"), function (lv_btn) {
      lv_btn.classList.toggle(
        "lv_news__filter--active",
        lv_btn.getAttribute("data-lv_cate") === lv_active_cate
      );
    });
    lv_apply_filter();
  }

  function lv_scroll_to_hash() {
    const lv_hash = (lv_window.location.hash || "").replace("#", "");
    if (!/^lv_news_\d{1,2}$/.test(lv_hash)) {
      return;
    }
    const lv_target = lv_document.getElementById(lv_hash);
    if (!lv_target) {
      return;
    }

    lv_set_filter("all");
    lv_window.requestAnimationFrame(function () {
      lv_target.scrollIntoView({ behavior: "smooth", block: "start" });
      lv_target.classList.add("lv_news__item--highlight");
      lv_window.setTimeout(function () {
        lv_target.classList.remove("lv_news__item--highlight");
      }, 2400);
    });
  }

  function lv_bind_events() {
    lv_el.filters.addEventListener("click", function (lv_event) {
      const lv_btn = lv_event.target.closest("[data-lv_cate]");
      if (lv_btn) {
        lv_set_filter(lv_btn.getAttribute("data-lv_cate"));
      }
    });

    lv_window.addEventListener("hashchange", lv_scroll_to_hash);
  }

  function lv_init() {
    if (!lv_window.lv_util) {
      console.error("[lv_news] 缺少 lv_util.js 依赖，资讯未渲染");
      return;
    }
    lv_render();
    lv_bind_events();
    lv_scroll_to_hash();
    console.log("[lv_news] 资讯中心初始化完成，共 " + lv_news_data.length + " 条资讯");
  }

  if (lv_document.readyState === "loading") {
    lv_document.addEventListener("DOMContentLoaded", lv_init);
  } else {
    lv_init();
  }
})(window, document);
