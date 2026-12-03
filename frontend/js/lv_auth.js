/*
  姓名：【吕淼】 | 学号：【24001010930】 |
  时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：登录 / 注册页逻辑（前端校验、MD5 加密提交、token 写入、redirect 回跳、注册后自动登录）
*/

(function () {
  "use strict";

  const lv_page = document.body.getAttribute("data-page");
  const lv_username_reg = /^[\u4e00-\u9fa5A-Za-z0-9_]{3,20}$/;
  const lv_email_reg = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  let lv_busy = false;

  console.log("[lv_auth] 当前认证页面：", lv_page);

  /* 已登录用户不再停留在登录 / 注册页 */
  if (lv_api.getToken() && lv_api.getUser()) {
    lv_toast("您已登录，正在返回首页");
    window.setTimeout(function () {
      window.location.href = "./index.html";
    }, 1200);
    return;
  }

  function lv_set_error(lv_id, lv_msg) {
    const lv_box = document.getElementById(lv_id);
    if (!lv_box) {
      return;
    }
    lv_box.textContent = lv_msg || "";
    lv_box.classList.toggle("lv_auth__error--show", Boolean(lv_msg));
  }

  function lv_clear_errors(lv_ids) {
    lv_ids.forEach(function (lv_id) {
      lv_set_error(lv_id, "");
    });
  }

  function lv_set_busy(lv_button, lv_flag, lv_text) {
    if (!lv_button) {
      return;
    }
    lv_button.disabled = lv_flag;
    lv_button.textContent = lv_flag ? lv_text : lv_button.getAttribute("data-lv_label");
  }

  /* 读取并校验 redirect，只允许站内相对地址 */
  function lv_safe_redirect(lv_fallback) {
    let lv_raw = lv_query("redirect");
    if (!lv_raw) {
      return lv_fallback;
    }
    try {
      lv_raw = decodeURIComponent(lv_raw);
    } catch (lv_err) {
      console.error("[lv_auth] redirect 解码失败：", lv_err);
    }
    if (/^(https?:)?\/\//i.test(lv_raw) || lv_raw.indexOf(":") > -1) {
      return lv_fallback;
    }
    return lv_raw;
  }

  function lv_save_login(lv_data) {
    lv_api.setToken(lv_data.token);
    lv_api.setUser(lv_data.user);
    console.log("[lv_auth] 登录成功，已写入本地登录态：", lv_data.user);
  }

  /* ---------- 登录 ---------- */
  function lv_init_login() {
    const lv_form = document.getElementById("lv_login_form");
    if (!lv_form) {
      return;
    }
    const lv_username = document.getElementById("lv_login_username");
    const lv_password = document.getElementById("lv_login_password");
    const lv_submit = document.getElementById("lv_login_submit");
    lv_submit.setAttribute("data-lv_label", lv_submit.textContent);

    lv_username.addEventListener("input", function () {
      lv_set_error("lv_login_username_err", "");
    });
    lv_password.addEventListener("input", function () {
      lv_set_error("lv_login_password_err", "");
    });

    lv_form.addEventListener("submit", async function (lv_event) {
      lv_event.preventDefault();
      if (lv_busy) {
        return;
      }
      lv_clear_errors(["lv_login_username_err", "lv_login_password_err"]);

      const lv_name = lv_username.value.trim();
      const lv_pwd = lv_password.value;
      let lv_valid = true;
      if (!lv_username_reg.test(lv_name)) {
        lv_set_error("lv_login_username_err", "用户名需为 3-20 位中文、字母、数字或下划线");
        lv_valid = false;
      }
      if (lv_pwd.length < 6 || lv_pwd.length > 20) {
        lv_set_error("lv_login_password_err", "密码长度需为 6-20 位");
        lv_valid = false;
      }
      if (!lv_valid) {
        return;
      }

      lv_busy = true;
      let lv_finished = false;
      lv_set_busy(lv_submit, true, "登录中…");
      try {
        const lv_res = await lv_api.post("/api/lv_user/login", {
          username: lv_name,
          password: lv_md5(lv_pwd)
        });
        console.log("[lv_auth] 登录接口返回：", lv_res);
        if (lv_res && lv_res.code === 0 && lv_res.data) {
          lv_save_login(lv_res.data);
          lv_toast("登录成功");
          lv_finished = true;
          const lv_target = lv_safe_redirect("./index.html");
          window.setTimeout(function () {
            window.location.href = lv_target;
          }, 600);
          return;
        }
        lv_toast((lv_res && lv_res.msg) || "登录失败", "error");
        lv_set_error("lv_login_password_err", (lv_res && lv_res.msg) || "登录失败，请重试");
      } catch (lv_err) {
        console.error("[lv_auth] 登录请求异常：", lv_err);
        lv_toast(lv_err.message || "登录失败，请稍后重试", "error");
      } finally {
        if (!lv_finished) {
          lv_busy = false;
          lv_set_busy(lv_submit, false, "");
        }
      }
    });
  }

  /* ---------- 注册 ---------- */
  function lv_init_register() {
    const lv_form = document.getElementById("lv_register_form");
    if (!lv_form) {
      return;
    }
    const lv_username = document.getElementById("lv_reg_username");
    const lv_email = document.getElementById("lv_reg_email");
    const lv_password = document.getElementById("lv_reg_password");
    const lv_confirm = document.getElementById("lv_reg_confirm");
    const lv_submit = document.getElementById("lv_reg_submit");
    lv_submit.setAttribute("data-lv_label", lv_submit.textContent);

    [lv_username, lv_email, lv_password, lv_confirm].forEach(function (lv_input) {
      lv_input.addEventListener("input", function () {
        lv_set_error("lv_reg_" + (lv_input.id === "lv_reg_confirm" ? "confirm" : lv_input.id.replace("lv_reg_", "")) + "_err", "");
        if (lv_input === lv_confirm) {
          if (lv_confirm.value && lv_confirm.value !== lv_password.value) {
            lv_set_error("lv_reg_confirm_err", "两次输入的密码不一致");
          }
        }
      });
    });

    lv_form.addEventListener("submit", async function (lv_event) {
      lv_event.preventDefault();
      if (lv_busy) {
        return;
      }
      lv_clear_errors(["lv_reg_username_err", "lv_reg_email_err", "lv_reg_password_err", "lv_reg_confirm_err"]);

      const lv_name = lv_username.value.trim();
      const lv_mail = lv_email.value.trim();
      const lv_pwd = lv_password.value;
      let lv_valid = true;

      if (!lv_username_reg.test(lv_name)) {
        lv_set_error("lv_reg_username_err", "用户名需为 3-20 位中文、字母、数字或下划线");
        lv_valid = false;
      }
      if (!lv_mail) {
        lv_set_error("lv_reg_email_err", "请输入邮箱地址");
        lv_valid = false;
      } else if (!lv_email_reg.test(lv_mail)) {
        lv_set_error("lv_reg_email_err", "邮箱格式不正确");
        lv_valid = false;
      }
      if (lv_pwd.length < 6 || lv_pwd.length > 20) {
        lv_set_error("lv_reg_password_err", "密码长度需为 6-20 位");
        lv_valid = false;
      }
      if (!lv_confirm.value) {
        lv_set_error("lv_reg_confirm_err", "请再次输入密码");
        lv_valid = false;
      } else if (lv_confirm.value !== lv_pwd) {
        lv_set_error("lv_reg_confirm_err", "两次输入的密码不一致");
        lv_valid = false;
      }
      if (!lv_valid) {
        return;
      }

      const lv_md5_pwd = lv_md5(lv_pwd);
      lv_busy = true;
      let lv_finished = false;
      lv_set_busy(lv_submit, true, "注册中…");
      try {
        const lv_res = await lv_api.post("/api/lv_user/register", {
          username: lv_name,
          password: lv_md5_pwd,
          email: lv_mail
        });
        console.log("[lv_auth] 注册接口返回：", lv_res);
        if (!lv_res || lv_res.code !== 0) {
          const lv_msg = (lv_res && lv_res.msg) || "注册失败";
          lv_toast(lv_msg, "error");
          if (lv_msg.indexOf("用户名") > -1) {
            lv_set_error("lv_reg_username_err", lv_msg);
          } else if (lv_msg.indexOf("邮箱") > -1) {
            lv_set_error("lv_reg_email_err", lv_msg);
          }
          return;
        }

        lv_submit.textContent = "正在登录…";
        const lv_login_res = await lv_api.post("/api/lv_user/login", {
          username: lv_name,
          password: lv_md5_pwd
        });
        console.log("[lv_auth] 注册后自动登录返回：", lv_login_res);
        if (lv_login_res && lv_login_res.code === 0 && lv_login_res.data) {
          lv_save_login(lv_login_res.data);
          lv_toast("注册成功");
          lv_finished = true;
          window.setTimeout(function () {
            window.location.href = "./profile.html";
          }, 700);
        } else {
          lv_toast("注册成功，请手动登录", "error");
          lv_finished = true;
          window.setTimeout(function () {
            window.location.href = "./login.html";
          }, 900);
        }
      } catch (lv_err) {
        console.error("[lv_auth] 注册请求异常：", lv_err);
        lv_toast(lv_err.message || "注册失败，请稍后重试", "error");
      } finally {
        if (!lv_finished) {
          lv_busy = false;
          lv_set_busy(lv_submit, false, "");
        }
      }
    });
  }

  if (lv_page === "login") {
    lv_init_login();
  } else if (lv_page === "register") {
    lv_init_register();
  } else {
    console.error("[lv_auth] 未识别的页面类型：", lv_page);
  }
})();
