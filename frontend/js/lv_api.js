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
    }
  };

  lv_window.lv_api = lv_api;
})(window);
