/*
  姓名：【吕淼】 | 学号：【24001010930】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：非遗地图脚本（地区映射、省份统计、ECharts 中国地图着色与点击筛选、
            省份项目面板、ECharts/geojson 失败时的省份分组降级视图）
*/

(function (lv_window, lv_document) {
  "use strict";

  /* area 关键字 → 省份（按顺序匹配，全部 20 条项目均有归属） */
  const lv_province_rules = [
    { name: "北京市", keys: ["北京"] },
    { name: "天津市", keys: ["天津"] },
    { name: "河北省", keys: ["河北"] },
    { name: "江苏省", keys: ["江苏"] },
    { name: "浙江省", keys: ["浙江"] },
    { name: "江西省", keys: ["江西"] },
    { name: "山东省", keys: ["山东"] },
    { name: "陕西省", keys: ["陕西"] },
    { name: "云南省", keys: ["云南"] },
    { name: "四川省", keys: ["四川"] }
  ];

  const lv_state = {
    list: [],
    counts: {},
    province: "",
    chart: null
  };

  const lv_el = {
    province_total: lv_document.getElementById("lv_map_province_total"),
    item_total: lv_document.getElementById("lv_map_item_total"),
    chart: lv_document.getElementById("lv_map_chart"),
    fallback: lv_document.getElementById("lv_map_fallback"),
    panel_title: lv_document.getElementById("lv_map_panel_title"),
    reset: lv_document.getElementById("lv_map_reset"),
    list: lv_document.getElementById("lv_map_list")
  };

  let lv_resize_timer = null;

  const lv_level_class = {
    "国家级": "lv_tag--national",
    "省级": "lv_tag--province",
    "市级": "lv_tag--city"
  };

  function lv_province_of(lv_area) {
    const lv_text = String(lv_area || "");
    for (let lv_i = 0; lv_i < lv_province_rules.length; lv_i++) {
      const lv_rule = lv_province_rules[lv_i];
      for (let lv_j = 0; lv_j < lv_rule.keys.length; lv_j++) {
        if (lv_text.indexOf(lv_rule.keys[lv_j]) > -1) {
          return lv_rule.name;
        }
      }
    }
    return "";
  }

  function lv_level_tag(lv_level) {
    if (!lv_level) {
      return "";
    }
    const lv_cls = lv_level_class[lv_level] || "lv_tag--city";
    return '<span class="lv_tag ' + lv_cls + '">' + lv_escape_html(lv_level) + "</span>";
  }

  function lv_card_html(lv_item) {
    const lv_cover = lv_item.cover_img || "./images/lv_cover_01.svg";
    return (
      '<a class="lv_map__card" href="./detail.html?id=' + encodeURIComponent(lv_item.id) + '">' +
        '<span class="lv_map__cover"><img src="' + lv_escape_html(lv_cover) + '" alt="' + lv_escape_html(lv_item.title || "非遗项目") + '" loading="lazy" /></span>' +
        '<span class="lv_map__body">' +
          '<span class="lv_map__title">' + lv_escape_html(lv_item.title || "未命名项目") + "</span>" +
          '<span class="lv_map__meta">' + lv_level_tag(lv_item.level) +
          "<span>" + lv_escape_html(lv_item.area || "地区待补充") + "</span></span>" +
          '<span class="lv_map__views">浏览 ' + (Number(lv_item.view_count) || 0) + "</span>" +
        "</span>" +
      "</a>"
    );
  }

  function lv_current_list() {
    if (!lv_state.province) {
      return lv_state.list;
    }
    return lv_state.list.filter(function (lv_item) {
      return lv_province_of(lv_item.area) === lv_state.province;
    });
  }

  function lv_render_panel() {
    const lv_list = lv_current_list();
    if (lv_el.panel_title) {
      lv_el.panel_title.textContent = lv_state.province
        ? lv_state.province + " · " + lv_list.length + " 个项目"
        : "省份项目";
    }
    if (lv_el.reset) {
      lv_el.reset.hidden = !lv_state.province;
    }
    if (!lv_el.list) {
      return;
    }
    if (!lv_list.length) {
      lv_el.list.innerHTML =
        '<div class="lv_empty lv_map__empty">' +
        "<p>该省份暂无收录项目</p>" +
        '<p>可点击「查看全部」浏览全部非遗项目</p>' +
        "</div>";
      return;
    }
    lv_el.list.innerHTML = lv_list.map(lv_card_html).join("");
  }

  function lv_update_stats() {
    const lv_counts = {};
    lv_province_rules.forEach(function (lv_rule) {
      lv_counts[lv_rule.name] = 0;
    });
    lv_state.list.forEach(function (lv_item) {
      const lv_name = lv_province_of(lv_item.area);
      if (lv_name) {
        lv_counts[lv_name] += 1;
      }
    });
    lv_state.counts = lv_counts;

    let lv_covered = 0;
    Object.keys(lv_counts).forEach(function (lv_name) {
      if (lv_counts[lv_name] > 0) {
        lv_covered += 1;
      }
    });

    if (lv_el.province_total) {
      lv_el.province_total.textContent = String(lv_covered);
    }
    if (lv_el.item_total) {
      lv_el.item_total.textContent = String(lv_state.list.length);
    }
  }

  function lv_select_province(lv_name) {
    if (!lv_name) {
      return;
    }
    lv_state.province = lv_name;
    lv_render_panel();
    console.log("[lv_map] 筛选省份：", lv_name);
    if (lv_state.chart) {
      lv_state.chart.dispatchAction({ type: "select", seriesIndex: 0, name: lv_name });
    }
  }

  function lv_reset_province() {
    const lv_prev = lv_state.province;
    lv_state.province = "";
    lv_render_panel();
    console.log("[lv_map] 重置为全部省份");
    if (lv_state.chart && lv_prev) {
      lv_state.chart.dispatchAction({ type: "unselect", seriesIndex: 0, name: lv_prev });
    }
  }

  function lv_render_fallback(lv_reason) {
    if (lv_el.chart) {
      lv_el.chart.hidden = true;
    }
    if (!lv_el.fallback) {
      return;
    }
    lv_el.fallback.hidden = false;

    const lv_groups = lv_province_rules
      .map(function (lv_rule) {
        return {
          name: lv_rule.name,
          items: lv_state.list.filter(function (lv_item) {
            return lv_province_of(lv_item.area) === lv_rule.name;
          })
        };
      })
      .filter(function (lv_group) {
        return lv_group.items.length > 0;
      });

    let lv_html = '<p class="lv_map__note">' + lv_escape_html(lv_reason) + "</p>";
    if (!lv_groups.length) {
      lv_html += '<div class="lv_empty lv_map__empty"><p>暂无可展示的省份分组</p></div>';
      lv_el.fallback.innerHTML = lv_html;
      return;
    }

    lv_html += lv_groups
      .map(function (lv_group) {
        const lv_links = lv_group.items
          .map(function (lv_item) {
            return (
              '<a class="lv_map__fallback_link" href="./detail.html?id=' + encodeURIComponent(lv_item.id) + '">' +
              lv_escape_html(lv_item.title || "未命名项目") +
              "</a>"
            );
          })
          .join("");
        return (
          '<section class="lv_map__fallback_group">' +
          '<h3 class="lv_map__fallback_title"><span>' + lv_escape_html(lv_group.name) + "</span>" +
          '<span class="lv_map__fallback_count">' + lv_group.items.length + " 个项目</span></h3>" +
          '<div class="lv_map__fallback_list">' + lv_links + "</div>" +
          "</section>"
        );
      })
      .join("");

    lv_el.fallback.innerHTML = lv_html;
  }

  async function lv_init_chart() {
    if (!lv_window.echarts) {
      console.error("[lv_map] ECharts 未加载，启用省份分组降级视图");
      lv_render_fallback("地图组件未能加载，已切换为省份分组浏览");
      return;
    }

    try {
      const lv_resp = await lv_window.fetch("./js/lv_china_geo.json");
      if (!lv_resp.ok) {
        throw new Error("中国地图数据请求失败，HTTP " + lv_resp.status);
      }
      const lv_geo = await lv_resp.json();
      lv_window.echarts.registerMap("lv_china", lv_geo);
      console.log("[lv_map] 中国地图数据注册成功");

      const lv_counts = lv_state.counts;
      let lv_max = 1;
      Object.keys(lv_counts).forEach(function (lv_name) {
        if (lv_counts[lv_name] > lv_max) {
          lv_max = lv_counts[lv_name];
        }
      });

      lv_state.chart = lv_window.echarts.init(lv_el.chart, null, { renderer: "canvas" });
      lv_state.chart.setOption({
        backgroundColor: "transparent",
        tooltip: {
          trigger: "item",
          backgroundColor: "rgba(43, 29, 22, 0.92)",
          borderColor: "rgba(201, 162, 39, 0.6)",
          borderWidth: 1,
          padding: [8, 12],
          textStyle: { color: "#fdf6e8", fontSize: 13 },
          formatter: function (lv_params) {
            const lv_name = lv_params && lv_params.name ? lv_params.name : "";
            const lv_num = lv_counts[lv_name] || 0;
            return (
              '<div style="font-weight:700;letter-spacing:1px;">' + lv_escape_html(lv_name) + "</div>" +
              '<div style="font-size:12px;">' + lv_num + " 个项目</div>"
            );
          }
        },
        visualMap: {
          min: 0,
          max: lv_max,
          left: 18,
          bottom: 10,
          orient: "horizontal",
          itemWidth: 120,
          itemHeight: 12,
          text: ["多", "少"],
          textStyle: { color: "#6f5c4c", fontSize: 12 },
          inRange: { color: ["#f7ecd4", "#e7c07a", "#c9553f", "#8c1a14"] },
          calculable: false,
          precision: 0
        },
        series: [
          {
            name: "非遗项目",
            type: "map",
            map: "lv_china",
            roam: false,
            selectedMode: "single",
            zoom: 1,
            layoutCenter: ["50%", "50%"],
            layoutSize: "96%",
            label: { show: false },
            itemStyle: {
              areaColor: "#efe4d0",
              borderColor: "rgba(201, 162, 39, 0.55)",
              borderWidth: 0.8
            },
            emphasis: {
              label: { show: true, color: "#fdf6e8", fontSize: 12 },
              itemStyle: { areaColor: "#c9a227", borderColor: "#f3e6cc" }
            },
            select: {
              label: { show: true, color: "#fdf6e8", fontSize: 12 },
              itemStyle: { areaColor: "#b3261e", borderColor: "#f3e6cc" }
            },
            data: lv_province_rules.map(function (lv_rule) {
              return { name: lv_rule.name, value: lv_counts[lv_rule.name] || 0 };
            })
          }
        ]
      });

      lv_state.chart.on("click", function (lv_params) {
        if (!lv_params || lv_params.seriesType !== "map" || !lv_params.name) {
          return;
        }
        lv_select_province(lv_params.name);
      });

      console.log("[lv_map] 地图初始化完成");
    } catch (lv_err) {
      console.error("[lv_map] 地图加载失败，启用降级视图：", lv_err);
      lv_render_fallback("地图数据加载失败，已切换为省份分组浏览");
    }
  }

  async function lv_load_data() {
    if (lv_el.list) {
      lv_el.list.innerHTML = '<div class="lv_empty lv_map__empty"><p>正在加载非遗项目…</p></div>';
    }
    try {
      const lv_res = await lv_api.get("/api/lv_heritage/list", { page: 1, size: 50 });
      console.log("[lv_map] 非遗项目接口返回：", lv_res);
      if (!lv_res || lv_res.code !== 0 || !lv_res.data) {
        throw new Error((lv_res && lv_res.msg) || "非遗项目接口返回异常");
      }

      lv_state.list = Array.isArray(lv_res.data.list) ? lv_res.data.list : [];
      lv_state.province = "";
      lv_update_stats();
      lv_render_panel();

      if (lv_state.chart) {
        lv_state.chart.dispose();
        lv_state.chart = null;
      }
      if (lv_el.chart) {
        lv_el.chart.hidden = false;
      }
      if (lv_el.fallback) {
        lv_el.fallback.hidden = true;
        lv_el.fallback.innerHTML = "";
      }
      await lv_init_chart();
    } catch (lv_err) {
      console.error("[lv_map] 非遗项目加载失败：", lv_err);
      if (lv_el.province_total) {
        lv_el.province_total.textContent = "--";
      }
      if (lv_el.item_total) {
        lv_el.item_total.textContent = "--";
      }
      if (lv_el.panel_title) {
        lv_el.panel_title.textContent = "省份项目";
      }
      if (lv_el.reset) {
        lv_el.reset.hidden = true;
      }
      if (lv_el.list) {
        lv_el.list.innerHTML =
          '<div class="lv_empty lv_map__empty">' +
          "<p>非遗项目数据加载失败</p>" +
          '<p class="lv_map__note">' + lv_escape_html(lv_err.message || "请稍后重试") + "</p>" +
          '<div class="lv_map__empty_actions"><button class="lv_btn lv_btn--sm" type="button" data-lv_map_retry>重新加载</button></div>' +
          "</div>";
      }
      lv_render_fallback("项目数据加载失败，暂时无法绘制地图");
    }
  }

  function lv_bind_events() {
    if (lv_el.reset) {
      lv_el.reset.addEventListener("click", lv_reset_province);
    }

    if (lv_el.list) {
      lv_el.list.addEventListener("click", function (lv_event) {
        if (lv_event.target.closest("[data-lv_map_retry]")) {
          lv_load_data();
        }
      });
    }

    lv_window.addEventListener("resize", function () {
      if (!lv_state.chart) {
        return;
      }
      lv_window.clearTimeout(lv_resize_timer);
      lv_resize_timer = lv_window.setTimeout(function () {
        lv_state.chart.resize();
      }, 150);
    });
  }

  function lv_init() {
    if (!lv_window.lv_api || !lv_window.lv_util) {
      console.error("[lv_map] 缺少 lv_api.js / lv_util.js 依赖");
      return;
    }
    lv_bind_events();
    lv_load_data();
    console.log("[lv_map] 非遗地图初始化完成");
  }

  if (lv_document.readyState === "loading") {
    lv_document.addEventListener("DOMContentLoaded", lv_init);
  } else {
    lv_init();
  }
})(window, document);
