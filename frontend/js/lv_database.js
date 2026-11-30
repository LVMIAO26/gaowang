/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：数据库连接测试页逻辑（调用后端 /api/lv_db_test，结果输出到控制台与页面）
*/

(function () {
  "use strict";

  var lv_form = document.getElementById("lv_db_form");
  var lv_submit = document.getElementById("lv_submit");
  var lv_result = document.getElementById("lv_result");
  var lv_result_title = document.getElementById("lv_result_title");
  var lv_result_msg = document.getElementById("lv_result_msg");
  var lv_result_detail = document.getElementById("lv_result_detail");

  /* 直接用 file:// 打开时，接口地址回落到本机后端 */
  var lv_api_base = window.location.protocol === "file:" ? "http://localhost:9930" : "";

  function lv_show_result(lv_type, lv_title, lv_msg, lv_detail) {
    lv_result.hidden = false;
    lv_result.className = "lv_result " + (lv_type === "ok" ? "lv_result--ok" : "lv_result--error");
    lv_result_title.textContent = lv_title;
    lv_result_msg.textContent = lv_msg || "";
    lv_result_detail.innerHTML = "";

    if (lv_detail && lv_detail.length) {
      lv_detail.forEach(function (lv_item) {
        var lv_dt = document.createElement("dt");
        lv_dt.textContent = lv_item[0];
        var lv_dd = document.createElement("dd");
        lv_dd.textContent = lv_item[1] === undefined || lv_item[1] === null ? "-" : String(lv_item[1]);
        lv_result_detail.appendChild(lv_dt);
        lv_result_detail.appendChild(lv_dd);
      });
    }
  }

  function lv_set_loading(lv_loading) {
    lv_submit.disabled = lv_loading;
    lv_submit.textContent = lv_loading ? "连接中…" : "测试连接";
  }

  lv_form.addEventListener("submit", function (lv_event) {
    lv_event.preventDefault();

    var lv_payload = {
      lv_user: document.getElementById("lv_user").value.trim(),
      lv_password: document.getElementById("lv_password").value,
      lv_host: document.getElementById("lv_host").value.trim(),
      lv_port: document.getElementById("lv_port").value.trim(),
      lv_database: document.getElementById("lv_database").value.trim()
    };

    if (!lv_payload.lv_user) {
      lv_show_result("error", "无法提交", "用户名不能为空");
      console.error("[lv_database] 用户名为空，已阻止提交");
      return;
    }

    lv_set_loading(true);
    lv_result.hidden = true;
    console.log("[lv_database] 发起连接测试：", {
      lv_user: lv_payload.lv_user,
      lv_host: lv_payload.lv_host || "127.0.0.1",
      lv_port: lv_payload.lv_port || "3306",
      lv_database: lv_payload.lv_database || "(未指定)"
    });

    fetch(lv_api_base + "/api/lv_db_test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(lv_payload)
    })
      .then(function (lv_res) {
        return lv_res.json();
      })
      .then(function (lv_json) {
        console.log("[lv_database] 服务器返回：", lv_json);

        if (lv_json.code === 0) {
          var lv_data = lv_json.data || {};
          lv_show_result("ok", "连接成功", lv_json.msg, [
            ["主机", lv_data.lv_host],
            ["端口", lv_data.lv_port],
            ["用户名", lv_data.lv_user],
            ["当前数据库", lv_data.lv_database],
            ["MySQL 版本", lv_data.lv_version],
            ["服务器时间", lv_data.lv_server_time],
            ["耗时", lv_data.lv_cost_ms + " ms"]
          ]);
        } else {
          var lv_err_data = lv_json.data || {};
          lv_show_result("error", "连接失败", lv_json.msg, [
            ["错误码", lv_err_data.lv_error_code],
            ["错误详情", lv_err_data.lv_error_message],
            ["耗时", lv_err_data.lv_cost_ms + " ms"]
          ]);
          console.error("[lv_database] 连接失败：", lv_json.msg, lv_err_data);
        }
      })
      .catch(function (lv_err) {
        console.error("[lv_database] 请求接口出错：", lv_err);
        lv_show_result(
          "error",
          "请求失败",
          "无法访问后端接口，请确认后端服务已启动（lv_start.bat 或 npm start），错误：" + lv_err.message
        );
      })
      .finally(function () {
        lv_set_loading(false);
      });
  });

  console.log("[lv_database] 数据库连接测试页已加载，接口地址：", (lv_api_base || window.location.origin) + "/api/lv_db_test");
})();
