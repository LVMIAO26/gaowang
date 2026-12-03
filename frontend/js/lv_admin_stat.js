/*
  姓名：【吕淼】 | 学号：【24001010930】 |
  时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：后台仪表盘（统计卡、分类占比饼图、近 7 天浏览量折线图、最近更新列表）
*/

(function (lv_window, lv_document) {
  "use strict";

  const lv_pie_colors = [
    "#b3261e",
    "#c9a227",
    "#3f7a4f",
    "#7a5c46",
    "#8c6f9e",
    "#4a6f8c",
    "#a86b32",
    "#6b7a3f"
  ];

  let lv_chart_pie = null;
  let lv_chart_line = null;
  let lv_chart_bound = false;
  let lv_content = null;

  function lv_esc(lv_value) {
    return lv_window.lv_escape_html(lv_value);
  }

  function lv_number(lv_value) {
    return Number(lv_value) || 0;
  }

  function lv_chart_empty(lv_el, lv_text) {
    lv_el.innerHTML = '<div class="lv_admin_chart_empty">' + lv_esc(lv_text || "暂无数据") + "</div>";
  }

  function lv_bind_resize() {
    if (lv_chart_bound) {
      return;
    }
    lv_chart_bound = true;
    lv_window.addEventListener("resize", function () {
      [lv_chart_pie, lv_chart_line].forEach(function (lv_chart) {
        if (lv_chart) {
          lv_chart.resize();
        }
      });
    });
  }

  /* 渲染页面骨架 */
  function lv_render_skeleton() {
    lv_content.innerHTML =
      '<section class="lv_admin_stats">' +
        '<article class="lv_admin_stat_card lv_admin_stat_card--red">' +
          '<p class="lv_admin_stat_card__label">非遗项目</p>' +
          '<p class="lv_admin_stat_card__value" id="lv_stat_heritage">--</p>' +
          '<p class="lv_admin_stat_card__tip">平台收录项目总数</p>' +
        "</article>" +
        '<article class="lv_admin_stat_card lv_admin_stat_card--gold">' +
          '<p class="lv_admin_stat_card__label">传承人</p>' +
          '<p class="lv_admin_stat_card__value" id="lv_stat_master">--</p>' +
          '<p class="lv_admin_stat_card__tip">在档代表性传承人</p>' +
        "</article>" +
        '<article class="lv_admin_stat_card lv_admin_stat_card--jade">' +
          '<p class="lv_admin_stat_card__label">注册用户</p>' +
          '<p class="lv_admin_stat_card__value" id="lv_stat_user">--</p>' +
          '<p class="lv_admin_stat_card__tip">平台累计注册账号</p>' +
        "</article>" +
        '<article class="lv_admin_stat_card lv_admin_stat_card--blue">' +
          '<p class="lv_admin_stat_card__label">收藏总数</p>' +
          '<p class="lv_admin_stat_card__value" id="lv_stat_collect">--</p>' +
          '<p class="lv_admin_stat_card__tip">用户收藏项目次数</p>' +
        "</article>" +
      "</section>" +
      '<section class="lv_admin_charts">' +
        '<article class="lv_admin_panel">' +
          '<header class="lv_admin_panel__head">' +
            "<h2>分类项目占比</h2>" +
            "<p>按分类统计项目数量</p>" +
          "</header>" +
          '<div class="lv_admin_chart" id="lv_chart_pie"></div>' +
        "</article>" +
        '<article class="lv_admin_panel">' +
          '<header class="lv_admin_panel__head">' +
            "<h2>近 7 天浏览量</h2>" +
            "<p>每日浏览记录统计</p>" +
          "</header>" +
          '<div class="lv_admin_chart" id="lv_chart_line"></div>' +
        "</article>" +
      "</section>" +
      '<section class="lv_admin_panel">' +
        '<header class="lv_admin_panel__head">' +
          "<h2>最近更新</h2>" +
          '<a class="lv_admin_panel__link" href="./admin-fei.html">全部项目 →</a>' +
        "</header>" +
        '<div class="lv_admin_recent" id="lv_recent_list">' +
          '<div class="lv_admin_empty">加载中…</div>' +
        "</div>" +
      "</section>";
  }

  function lv_set_total(lv_total) {
    const lv_data = lv_total || {};
    document.getElementById("lv_stat_heritage").textContent = lv_number(lv_data.heritage);
    document.getElementById("lv_stat_master").textContent = lv_number(lv_data.master);
    document.getElementById("lv_stat_user").textContent = lv_number(lv_data.user);
    document.getElementById("lv_stat_collect").textContent = lv_number(lv_data.collect);
  }

  function lv_render_pie(lv_list) {
    const lv_box = document.getElementById("lv_chart_pie");
    if (!lv_box) {
      return;
    }
    if (!lv_window.echarts) {
      console.error("[lv_admin_stat] 未找到 echarts，饼图无法渲染");
      lv_chart_empty(lv_box, "图表组件加载失败");
      return;
    }

    const lv_total = lv_list.reduce(function (lv_sum, lv_item) {
      return lv_sum + lv_number(lv_item.value);
    }, 0);

    if (!lv_list.length || lv_total === 0) {
      lv_chart_empty(lv_box, "暂无数据");
      return;
    }

    lv_box.innerHTML = "";
    lv_chart_pie = lv_window.echarts.init(lv_box);
    lv_chart_pie.setOption({
      color: lv_pie_colors,
      tooltip: {
        trigger: "item",
        formatter: "{b}<br/>项目数：{c} 个（{d}%）"
      },
      legend: {
        bottom: 2,
        type: "scroll",
        icon: "circle",
        itemWidth: 9,
        itemHeight: 9,
        textStyle: {
          color: "#6f5c4c",
          fontSize: 12
        }
      },
      series: [
        {
          name: "分类项目",
          type: "pie",
          radius: ["34%", "64%"],
          center: ["50%", "43%"],
          roseType: "radius",
          itemStyle: {
            borderColor: "#fffaf2",
            borderWidth: 2,
            borderRadius: 4
          },
          label: {
            color: "#5a4636",
            fontSize: 12,
            formatter: "{b}\n{c}"
          },
          labelLine: {
            lineStyle: {
              color: "rgba(111,92,76,0.45)"
            }
          },
          data: lv_list.map(function (lv_item) {
            return { name: lv_item.name, value: lv_number(lv_item.value) };
          })
        }
      ]
    });
    lv_bind_resize();
  }

  function lv_render_line(lv_list) {
    const lv_box = document.getElementById("lv_chart_line");
    if (!lv_box) {
      return;
    }
    if (!lv_window.echarts) {
      console.error("[lv_admin_stat] 未找到 echarts，折线图无法渲染");
      lv_chart_empty(lv_box, "图表组件加载失败");
      return;
    }
    if (!lv_list.length) {
      lv_chart_empty(lv_box, "暂无数据");
      return;
    }

    lv_box.innerHTML = "";
    lv_chart_line = lv_window.echarts.init(lv_box);
    lv_chart_line.setOption({
      color: ["#b3261e"],
      grid: {
        left: 46,
        right: 24,
        top: 34,
        bottom: 34
      },
      tooltip: {
        trigger: "axis",
        formatter: function (lv_params) {
          const lv_item = lv_params[0] || {};
          return lv_item.axisValue + "<br/>浏览量：" + lv_item.data;
        }
      },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: lv_list.map(function (lv_item) {
          const lv_date = String(lv_item.date || "");
          return lv_date.length > 5 ? lv_date.slice(5) : lv_date;
        }),
        axisLine: {
          lineStyle: {
            color: "#d8c8ae"
          }
        },
        axisTick: {
          show: false
        },
        axisLabel: {
          color: "#8a7762",
          fontSize: 12
        }
      },
      yAxis: {
        type: "value",
        minInterval: 1,
        axisLine: {
          show: false
        },
        axisTick: {
          show: false
        },
        axisLabel: {
          color: "#8a7762",
          fontSize: 12
        },
        splitLine: {
          lineStyle: {
            color: "rgba(111,92,76,0.14)"
          }
        }
      },
      series: [
        {
          name: "浏览量",
          type: "line",
          smooth: true,
          symbol: "circle",
          symbolSize: 7,
          data: lv_list.map(function (lv_item) {
            return lv_number(lv_item.count);
          }),
          lineStyle: {
            width: 3
          },
          itemStyle: {
            color: "#b3261e",
            borderColor: "#fffaf2",
            borderWidth: 2
          },
          areaStyle: {
            color: new lv_window.echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: "rgba(179,38,30,0.30)" },
              { offset: 1, color: "rgba(179,38,30,0.02)" }
            ])
          }
        }
      ]
    });
    lv_bind_resize();
  }

  async function lv_load_stat() {
    try {
      const lv_res = await lv_api.get("/api/lv_admin/stat");
      console.log("[lv_admin_stat] 统计数据：", lv_res);
      if (!lv_res || lv_res.code !== 0) {
        lv_toast((lv_res && lv_res.msg) || "统计数据加载失败", "error");
        return;
      }
      const lv_data = lv_res.data || {};
      lv_set_total(lv_data.total);
      lv_render_pie(Array.isArray(lv_data.category_stat) ? lv_data.category_stat : []);
      lv_render_line(Array.isArray(lv_data.view_stat) ? lv_data.view_stat : []);
    } catch (lv_err) {
      console.error("[lv_admin_stat] 统计数据请求异常：", lv_err);
      lv_toast(lv_err.message || "统计数据加载失败", "error");
    }
  }

  async function lv_load_recent() {
    const lv_box = document.getElementById("lv_recent_list");
    if (!lv_box) {
      return;
    }
    try {
      const lv_res = await lv_api.get("/api/lv_admin/heritage", { page: 1, size: 5 });
      console.log("[lv_admin_stat] 最近更新：", lv_res);
      if (!lv_res || lv_res.code !== 0) {
        lv_box.innerHTML = '<div class="lv_admin_empty">最近更新加载失败</div>';
        return;
      }
      const lv_list = (lv_res.data && lv_res.data.list) || [];
      if (!lv_list.length) {
        lv_box.innerHTML = '<div class="lv_admin_empty">暂无项目</div>';
        return;
      }

      lv_box.innerHTML = lv_list
        .map(function (lv_item) {
          const lv_meta = [lv_item.cate_name, lv_item.area].filter(Boolean).join(" · ") || "未填写分类地区";
          return (
            '<div class="lv_admin_recent__item">' +
              '<div class="lv_admin_recent__main">' +
                '<p class="lv_admin_recent__title">' + lv_esc(lv_item.title) + "</p>" +
                '<p class="lv_admin_recent__meta">' + lv_esc(lv_meta) + "</p>" +
              "</div>" +
              '<div class="lv_admin_recent__meta">浏览量 ' + lv_number(lv_item.view_count) + "</div>" +
              lv_admin.status_badge(lv_item.level) +
            "</div>"
          );
        })
        .join("");
    } catch (lv_err) {
      console.error("[lv_admin_stat] 最近更新请求异常：", lv_err);
      lv_box.innerHTML = '<div class="lv_admin_empty">最近更新加载失败</div>';
    }
  }

  lv_document.addEventListener("DOMContentLoaded", function () {
    if (!lv_admin.guard()) {
      return;
    }
    lv_set_page_title("仪表盘");
    lv_content = lv_admin.render_layout("index", "仪表盘");
    if (!lv_content) {
      return;
    }
    lv_render_skeleton();
    lv_load_stat();
    lv_load_recent();
  });
})(window, document);
