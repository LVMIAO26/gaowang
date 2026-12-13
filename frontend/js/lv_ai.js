/*
  姓名：【吕淼】 | 学号：【24001010930】 |
  时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：AI 非遗助手页面脚本（项目下拉、快捷提问、多轮对话、思考动画、会话恢复）
*/

(function (lv_window, lv_document) {
  "use strict";

  const lv_storage_key = "lv_ai_session";
  const lv_max_len = 500;
  const lv_history_limit = 8;
  const lv_default_error = "AI 服务暂时不可用，请稍后尝试";

  const lv_quick_questions = [
    "推荐三个适合入门的非遗项目",
    "蔚县剪纸有什么特色？",
    "苏绣的针法有哪些？",
    "为我设计一条非遗体验路线"
  ];

  const lv_welcome =
    "你好，我是「传统非遗文化」的 AI 助手，熟悉本站收录的 20 个非遗项目。" +
    "我可以为你介绍项目特色、工艺流程与传承故事，也能帮你规划非遗体验路线。\n\n" +
    "你可以这样问我：\n" +
    lv_quick_questions
      .map(function (lv_q, lv_index) {
        return lv_index + 1 + ". " + lv_q;
      })
      .join("\n") +
    "\n\n回答基于本站非遗资料生成，回答下方会标注引用的知识库条目，点击可查看项目详情。";

  const lv_el = {
    heritage: lv_document.getElementById("lv_ai_heritage"),
    quick: lv_document.getElementById("lv_ai_quick"),
    clear: lv_document.getElementById("lv_ai_clear"),
    messages: lv_document.getElementById("lv_ai_messages"),
    input: lv_document.getElementById("lv_ai_input"),
    count: lv_document.getElementById("lv_ai_count"),
    send: lv_document.getElementById("lv_ai_send")
  };

  const lv_state = {
    messages: [],
    heritage_id: "",
    sending: false
  };

  if (!lv_el.messages || !lv_el.input || !lv_el.send) {
    console.error("[lv_ai] 页面缺少对话必要节点，脚本未启动");
    return;
  }

  function lv_escape(lv_str) {
    if (lv_window.lv_util && lv_window.lv_util.lv_escape_html) {
      return lv_window.lv_util.lv_escape_html(lv_str);
    }
    return String(lv_str == null ? "" : lv_str);
  }

  function lv_toast(lv_msg, lv_type) {
    if (lv_window.lv_util && lv_window.lv_util.lv_toast) {
      lv_window.lv_util.lv_toast(lv_msg, lv_type);
    } else {
      console.log("[lv_ai]", lv_msg);
    }
  }

  /* ---------- 会话持久化 ---------- */
  function lv_save_session() {
    try {
      lv_window.sessionStorage.setItem(
        lv_storage_key,
        JSON.stringify({ messages: lv_state.messages, heritage_id: lv_state.heritage_id })
      );
    } catch (lv_err) {
      console.error("[lv_ai] 会话保存失败：", lv_err);
    }
  }

  function lv_clear_session() {
    try {
      lv_window.sessionStorage.removeItem(lv_storage_key);
    } catch (lv_err) {
      console.error("[lv_ai] 会话清除失败：", lv_err);
    }
  }

  function lv_restore_session() {
    let lv_raw = "";
    try {
      lv_raw = lv_window.sessionStorage.getItem(lv_storage_key) || "";
    } catch (lv_err) {
      console.error("[lv_ai] 会话读取失败：", lv_err);
      return;
    }
    if (!lv_raw) {
      return;
    }
    try {
      const lv_parsed = JSON.parse(lv_raw);
      if (lv_parsed && Array.isArray(lv_parsed.messages)) {
        lv_state.messages = lv_parsed.messages
          .filter(function (lv_msg) {
            return (
              lv_msg &&
              (lv_msg.role === "user" || lv_msg.role === "assistant") &&
              typeof lv_msg.content === "string" &&
              lv_msg.content
            );
          })
          .map(function (lv_msg) {
            const lv_refs = Array.isArray(lv_msg.refs)
              ? lv_msg.refs
                  .filter(function (lv_ref) {
                    return lv_ref && lv_ref.id && lv_ref.title;
                  })
                  .map(function (lv_ref) {
                    return { id: lv_ref.id, title: lv_ref.title };
                  })
              : [];
            return {
              role: lv_msg.role,
              content: lv_msg.content,
              error: Boolean(lv_msg.error),
              refs: lv_refs
            };
          });
      }
      if (lv_parsed && lv_parsed.heritage_id) {
        lv_state.heritage_id = String(lv_parsed.heritage_id);
      }
      console.log("[lv_ai] 已恢复会话，消息数：", lv_state.messages.length);
    } catch (lv_err) {
      console.error("[lv_ai] 会话解析失败：", lv_err);
      lv_clear_session();
    }
  }

  /* ---------- 渲染 ---------- */
  function lv_avatar_html(lv_role) {
    const lv_is_user = lv_role === "user";
    return (
      '<span class="lv_ai_avatar ' + (lv_is_user ? "lv_ai_avatar--user" : "lv_ai_avatar--bot") + '">' +
      (lv_is_user ? "我" : "AI") +
      "</span>"
    );
  }

  function lv_refs_html(lv_msg) {
    if (lv_msg.role !== "assistant" || !Array.isArray(lv_msg.refs) || !lv_msg.refs.length) {
      return "";
    }
    const lv_links = lv_msg.refs
      .map(function (lv_ref) {
        return (
          '<a class="lv_ai_refs__item" href="./detail.html?id=' +
          encodeURIComponent(lv_ref.id) +
          '">' + lv_escape(lv_ref.title) + "</a>"
        );
      })
      .join("");
    return '<div class="lv_ai_refs"><span class="lv_ai_refs__label">知识库来源</span>' + lv_links + "</div>";
  }

  function lv_message_html(lv_msg) {
    const lv_is_user = lv_msg.role === "user";
    const lv_class =
      "lv_ai_msg " +
      (lv_is_user ? "lv_ai_msg--user" : "lv_ai_msg--bot") +
      (lv_msg.error ? " lv_ai_msg--error" : "") +
      (lv_msg.streaming ? " lv_ai_msg--streaming" : "");
    return (
      '<div class="' + lv_class + '">' +
      lv_avatar_html(lv_msg.role) +
      '<div class="lv_ai_body">' +
        '<div class="lv_ai_bubble">' + lv_escape(lv_msg.content) + "</div>" +
        lv_refs_html(lv_msg) +
      "</div>" +
      "</div>"
    );
  }

  function lv_typing_html() {
    return (
      '<div class="lv_ai_msg lv_ai_msg--bot lv_ai_msg--typing" aria-label="AI 正在思考">' +
      lv_avatar_html("assistant") +
      '<div class="lv_ai_body"><div class="lv_ai_bubble lv_ai_bubble--typing"><span></span><span></span><span></span></div></div>' +
      "</div>"
    );
  }

  function lv_scroll_bottom() {
    lv_window.requestAnimationFrame(function () {
      lv_el.messages.scrollTop = lv_el.messages.scrollHeight;
    });
  }

  function lv_render() {
    const lv_has_streaming = lv_state.messages.some(function (lv_msg) {
      return lv_msg.streaming;
    });
    lv_el.messages.innerHTML =
      lv_state.messages.map(lv_message_html).join("") +
      (lv_state.sending && !lv_has_streaming ? lv_typing_html() : "");
    lv_scroll_bottom();
  }

  function lv_render_quick() {
    if (!lv_el.quick) {
      return;
    }
    lv_el.quick.innerHTML = lv_quick_questions
      .map(function (lv_q) {
        return (
          '<button class="lv_ai_quick__btn" type="button" data-lv_q="' +
          lv_escape(lv_q) +
          '">' + lv_escape(lv_q) + "</button>"
        );
      })
      .join("");
  }

  /* ---------- 输入与发送状态 ---------- */
  function lv_update_count() {
    if (!lv_el.count) {
      return;
    }
    const lv_len = Array.from(lv_el.input.value).length;
    lv_el.count.textContent = lv_len + " / " + lv_max_len;
    lv_el.count.classList.toggle("lv_ai_composer__count--warn", lv_len >= lv_max_len);
  }

  function lv_set_sending(lv_bool) {
    lv_state.sending = lv_bool;
    lv_el.send.disabled = lv_bool;
    lv_el.send.classList.toggle("lv_ai_send--busy", lv_bool);
    lv_el.send.textContent = lv_bool ? "AI 正在思考…" : "发送";
    if (lv_el.quick) {
      const lv_btns = lv_el.quick.querySelectorAll("button");
      for (let lv_i = 0; lv_i < lv_btns.length; lv_i += 1) {
        lv_btns[lv_i].disabled = lv_bool;
      }
    }
  }

  /* ---------- 发送消息 ---------- */
  async function lv_send_message(lv_text) {
    if (lv_state.sending) {
      return;
    }

    let lv_content = String(lv_text == null ? "" : lv_text).trim();
    if (!lv_content) {
      lv_toast("请输入你想问的问题", "error");
      return;
    }
    if (Array.from(lv_content).length > lv_max_len) {
      lv_content = Array.from(lv_content).slice(0, lv_max_len).join("");
      lv_toast("内容超过 500 字，已自动截断", "error");
    }

    lv_state.messages.push({ role: "user", content: lv_content });
    lv_el.input.value = "";
    lv_update_count();

    const lv_payload = {
      messages: lv_state.messages
        .filter(function (lv_msg) {
          return !lv_msg.error;
        })
        .slice(-lv_history_limit)
        .map(function (lv_msg) {
          return { role: lv_msg.role, content: lv_msg.content };
        })
    };
    if (lv_state.heritage_id) {
      lv_payload.heritage_id = Number(lv_state.heritage_id);
    }

    /* 先插入一条空的 AI 消息，边接收边填充，首字出现即可读 */
    const lv_reply_msg = { role: "assistant", content: "", streaming: true };
    lv_state.messages.push(lv_reply_msg);
    lv_set_sending(true);
    lv_render();
    lv_save_session();

    let lv_raf_pending = false;
    function lv_apply_delta(lv_all) {
      lv_reply_msg.content = lv_all;
      if (lv_raf_pending) {
        return;
      }
      lv_raf_pending = true;
      lv_window.requestAnimationFrame(function () {
        lv_raf_pending = false;
        lv_render();
      });
    }

    try {
      const lv_reply = await lv_window.lv_api.stream(
        "/api/lv_ai/chat/stream",
        lv_payload,
        lv_apply_delta,
        function (lv_refs) {
          lv_reply_msg.refs = lv_refs;
          lv_render();
        }
      );
      lv_reply_msg.content = lv_reply;
    } catch (lv_err) {
      console.error("[lv_ai] 对话请求异常：", lv_err);
      if (lv_reply_msg.content && lv_reply_msg.content.trim()) {
        lv_toast("回答中断，可重新发送该问题", "error");
      } else {
        lv_reply_msg.content = (lv_err && lv_err.message) || lv_default_error;
        lv_reply_msg.error = true;
      }
    } finally {
      delete lv_reply_msg.streaming;
      lv_set_sending(false);
      lv_render();
      lv_save_session();
    }
  }

  /* ---------- 项目下拉 ---------- */
  async function lv_load_heritage() {
    if (!lv_el.heritage) {
      return;
    }
    try {
      const lv_res = await lv_window.lv_api.get("/api/lv_heritage/list", { page: 1, size: 50 });
      console.log("[lv_ai] 项目列表：", lv_res);
      if (!lv_res || lv_res.code !== 0 || !lv_res.data || !Array.isArray(lv_res.data.list)) {
        console.error("[lv_ai] 项目列表加载失败：", lv_res);
        return;
      }
      const lv_options = lv_res.data.list
        .map(function (lv_item) {
          return '<option value="' + lv_escape(lv_item.id) + '">' + lv_escape(lv_item.title) + "</option>";
        })
        .join("");
      lv_el.heritage.innerHTML = '<option value="">全部非遗项目</option>' + lv_options;
      if (lv_state.heritage_id) {
        lv_el.heritage.value = lv_state.heritage_id;
      }
    } catch (lv_err) {
      console.error("[lv_ai] 项目列表请求异常：", lv_err);
    }
  }

  /* ---------- 事件绑定 ---------- */
  if (lv_el.quick) {
    lv_el.quick.addEventListener("click", function (lv_event) {
      const lv_btn = lv_event.target.closest ? lv_event.target.closest("[data-lv_q]") : null;
      if (!lv_btn || lv_btn.disabled) {
        return;
      }
      lv_send_message(lv_btn.getAttribute("data-lv_q"));
    });
  }

  if (lv_el.heritage) {
    lv_el.heritage.addEventListener("change", function () {
      lv_state.heritage_id = lv_el.heritage.value || "";
      console.log("[lv_ai] 当前聚焦项目：", lv_state.heritage_id || "全部非遗项目");
      lv_save_session();
    });
  }

  if (lv_el.clear) {
    lv_el.clear.addEventListener("click", function () {
      if (lv_state.sending) {
        lv_toast("AI 正在回复，请稍后再清空", "error");
        return;
      }
      lv_state.messages = [{ role: "assistant", content: lv_welcome }];
      lv_clear_session();
      lv_render();
      lv_toast("对话已清空");
    });
  }

  lv_el.input.addEventListener("input", lv_update_count);

  lv_el.input.addEventListener("keydown", function (lv_event) {
    if (lv_event.key === "Enter" && !lv_event.shiftKey && !lv_event.isComposing) {
      lv_event.preventDefault();
      lv_send_message(lv_el.input.value);
    }
  });

  lv_el.send.addEventListener("click", function () {
    lv_send_message(lv_el.input.value);
  });

  /* ---------- 初始化 ---------- */
  if (lv_window.lv_util && lv_window.lv_util.lv_set_page_title) {
    lv_window.lv_util.lv_set_page_title("AI 非遗助手");
  }
  lv_restore_session();
  if (!lv_state.messages.length) {
    lv_state.messages = [{ role: "assistant", content: lv_welcome }];
  }
  lv_render_quick();
  lv_render();
  lv_update_count();
  lv_load_heritage();
  lv_save_session();

  console.log("[lv_ai] AI 助手已就绪");
})(window, document);
