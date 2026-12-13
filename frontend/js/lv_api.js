/*
  姓名：【吕淼】 | 学号：【24001010930】 |
  时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：统一接口请求层（同源 fetch、自动携带 token、401 统一跳转登录），
            暴露 window.lv_api，页面通过 lv_api.get/post/put/del 调用后端 /api 接口
*/

(function (lv_window) {
  "use strict";

  const lv_token_key = "lv_token";
  const lv_user_key = "lv_user";

  function lv_safe_parse(lv_raw) {
    if (!lv_raw) {
      return null;
    }
    try {
      return JSON.parse(lv_raw);
    } catch (lv_err) {
      console.error("[lv_api] localStorage JSON 解析失败：", lv_err);
      return null;
    }
  }

  function lv_get_token() {
    return lv_window.localStorage.getItem(lv_token_key) || "";
  }

  function lv_set_token(lv_value) {
    if (lv_value) {
      lv_window.localStorage.setItem(lv_token_key, String(lv_value));
    } else {
      lv_window.localStorage.removeItem(lv_token_key);
    }
  }

  function lv_get_user() {
    return lv_safe_parse(lv_window.localStorage.getItem(lv_user_key));
  }

  function lv_set_user(lv_obj) {
    if (lv_obj) {
      lv_window.localStorage.setItem(lv_user_key, JSON.stringify(lv_obj));
    } else {
      lv_window.localStorage.removeItem(lv_user_key);
    }
  }

  function lv_clear_auth() {
    lv_window.localStorage.removeItem(lv_token_key);
    lv_window.localStorage.removeItem(lv_user_key);
  }

  function lv_current_file() {
    return decodeURIComponent(lv_window.location.pathname.split("/").pop() || "index.html");
  }

  /* 401 时按页面类型跳转 */
  function lv_redirect_login() {
    const lv_file = lv_current_file();
    if (lv_file === "login.html" || lv_file === "register.html") {
      return;
    }
    if (lv_file === "admin-login.html") {
      return;
    }
    if (lv_file.indexOf("admin-") === 0) {
      lv_window.location.href = "./admin-login.html";
      return;
    }
    const lv_back = encodeURIComponent(
      lv_window.location.pathname + lv_window.location.search + lv_window.location.hash
    );
    lv_window.location.href = "./login.html?redirect=" + lv_back;
  }

  function lv_build_query(lv_params) {
    if (!lv_params) {
      return "";
    }
    const lv_parts = [];
    Object.keys(lv_params).forEach(function (lv_key) {
      const lv_val = lv_params[lv_key];
      if (lv_val === undefined || lv_val === null || lv_val === "") {
        return;
      }
      lv_parts.push(encodeURIComponent(lv_key) + "=" + encodeURIComponent(lv_val));
    });
    return lv_parts.length ? "?" + lv_parts.join("&") : "";
  }

  async function lv_request(lv_path, lv_options) {
    const lv_opts = Object.assign({}, lv_options || {});
    const lv_method = (lv_opts.method || "GET").toUpperCase();
    let lv_body = lv_opts.body;

    if (lv_body !== undefined && lv_body !== null && typeof lv_body !== "string") {
      lv_opts.body = JSON.stringify(lv_body);
    }
    if (lv_opts.body) {
      lv_body = lv_opts.body;
    }

    const lv_headers = {
      "Content-Type": "application/json"
    };
    const lv_token = lv_get_token();
    if (lv_token) {
      lv_headers.Authorization = "Bearer " + lv_token;
    }
    lv_opts.headers = Object.assign(lv_headers, lv_opts.headers || {});
    lv_opts.method = lv_method;

    console.log("[lv_api]", lv_method, lv_path, lv_body);

    let lv_resp;
    try {
      lv_resp = await fetch(lv_path, lv_opts);
    } catch (lv_err) {
      console.error("[lv_api] 网络请求失败：", lv_err);
      throw new Error("网络请求失败，请检查后端服务是否启动");
    }

    let lv_data = null;
    try {
      lv_data = await lv_resp.json();
    } catch (lv_err) {
      console.error("[lv_api] 响应解析失败：", lv_err);
      lv_data = null;
    }

    if (lv_resp.status === 401 || (lv_data && lv_data.code === 401)) {
      lv_clear_auth();
      lv_redirect_login();
      throw new Error((lv_data && lv_data.msg) || "登录已失效，请重新登录");
    }

    if (!lv_data) {
      console.error("[lv_api] 响应不是合法 JSON，HTTP 状态：", lv_resp.status);
      throw new Error("服务响应异常，请稍后重试");
    }

    console.log("[lv_api] 响应：", lv_data);
    return lv_data;
  }

  /* 流式请求：服务端以 SSE 逐段返回 { delta } 文本，onDelta 收到累计全文，onRefs 收到知识库引用 */
  async function lv_stream_request(lv_path, lv_body, lv_on_delta, lv_on_refs) {
    const lv_controller = new AbortController();
    const lv_timer = setTimeout(function () {
      lv_controller.abort();
    }, 150000);

    console.log("[lv_api] STREAM", lv_path, lv_body);

    let lv_resp = null;
    try {
      lv_resp = await fetch(lv_path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(lv_body || {}),
        signal: lv_controller.signal
      });
    } catch (lv_err) {
      clearTimeout(lv_timer);
      console.error("[lv_api] 流式连接失败：", lv_err);
      throw new Error("网络请求失败，请检查后端服务是否启动");
    }

    if (!lv_resp.ok || !lv_resp.body) {
      clearTimeout(lv_timer);
      console.error("[lv_api] 流式响应异常，HTTP 状态：", lv_resp.status);
      throw new Error("服务响应异常，请稍后重试");
    }

    const lv_reader = lv_resp.body.getReader();
    const lv_decoder = new TextDecoder();
    let lv_buffer = "";
    let lv_text = "";
    let lv_error = "";

    try {
      while (true) {
        const lv_chunk = await lv_reader.read();
        if (lv_chunk.done) {
          break;
        }
        lv_buffer += lv_decoder.decode(lv_chunk.value, { stream: true });

        let lv_line_end = lv_buffer.indexOf("\n");
        while (lv_line_end > -1) {
          const lv_line = lv_buffer.slice(0, lv_line_end).trim();
          lv_buffer = lv_buffer.slice(lv_line_end + 1);
          lv_line_end = lv_buffer.indexOf("\n");

          if (!lv_line || lv_line.indexOf("data:") !== 0) {
            continue;
          }
          const lv_raw = lv_line.slice(5).trim();
          if (!lv_raw) {
            continue;
          }

          let lv_obj = null;
          try {
            lv_obj = JSON.parse(lv_raw);
          } catch (lv_parse_err) {
            console.error("[lv_api] 流数据解析失败：", lv_raw);
            continue;
          }
          if (lv_obj.error) {
            lv_error = String(lv_obj.error);
            continue;
          }
          if (Array.isArray(lv_obj.refs) && typeof lv_on_refs === "function") {
            lv_on_refs(lv_obj.refs);
            continue;
          }
          if (typeof lv_obj.delta === "string" && lv_obj.delta) {
            lv_text += lv_obj.delta;
            if (typeof lv_on_delta === "function") {
              lv_on_delta(lv_text, lv_obj.delta);
            }
          }
        }
      }
    } finally {
      clearTimeout(lv_timer);
    }

    console.log("[lv_api] 流式结束，字符数：", lv_text.length, lv_error ? "错误：" + lv_error : "");

    if (!lv_text.trim()) {
      throw new Error(lv_error || "AI 服务暂时不可用，请稍后尝试");
    }
    if (lv_error) {
      console.error("[lv_api] 流式返回中断：", lv_error);
    }
    return lv_text;
  }

  const lv_api = {
    tokenKey: lv_token_key,
    userKey: lv_user_key,
    getToken: lv_get_token,
    setToken: lv_set_token,
    getUser: lv_get_user,
    setUser: lv_set_user,
    clearAuth: lv_clear_auth,
    request: lv_request,
    get: function (lv_path, lv_params) {
      return lv_request(lv_path + lv_build_query(lv_params), { method: "GET" });
    },
    post: function (lv_path, lv_body) {
      return lv_request(lv_path, { method: "POST", body: lv_body });
    },
    put: function (lv_path, lv_body) {
      return lv_request(lv_path, { method: "PUT", body: lv_body });
    },
    del: function (lv_path) {
      return lv_request(lv_path, { method: "DELETE" });
    },
    stream: lv_stream_request
  };

  lv_window.lv_api = lv_api;
})(window);
