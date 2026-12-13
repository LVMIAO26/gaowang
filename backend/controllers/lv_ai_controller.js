/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  文件说明：AI 非遗解读控制器（硅基流动大模型，支持流式输出、空转超时重试与解读结果缓存）
*/

const { lv_get_pool } = require("../config/lv_db_config");
const { lv_ok, lv_fail } = require("../utils/lv_response");

const lv_ai_url = "https://api.siliconflow.cn/v1/chat/completions";
const lv_ai_timeout = 60000;
const lv_stream_idle_timeout = 25000;
const lv_stream_total_timeout = 120000;
const lv_cache_ttl = 30 * 60 * 1000;

/* 解读结果内存缓存：key 为 项目 id + 维度，重复点击直接返回 */
const lv_explain_cache = new Map();

/* type 与解读维度映射 */
const lv_type_map = {
  history: "历史溯源",
  craft: "工艺拆解",
  value: "现代价值"
};

/* 不同维度的写作要求 */
const lv_type_tip = {
  history: "请重点讲述该项目的起源年代、历史演变、流传地域与相关典故，不要展开工艺流程和现代价值。",
  craft: "请重点拆解该项目的选材、工具、关键工序与技术难点，不要展开历史考证和现代价值。",
  value: "请重点阐述该项目在当代的文化价值、社会价值、经济价值与传承意义，不要展开历史考证和工艺流程。"
};

function lv_parse_int(lv_val) {
  const lv_str = lv_val === undefined || lv_val === null ? "" : String(lv_val).trim();
  if (!/^\d+$/.test(lv_str)) {
    return null;
  }
  const lv_num = Number(lv_str);
  return lv_num > 0 ? lv_num : null;
}

function lv_get_model() {
  return process.env.SILICONFLOW_MODEL || "deepseek-ai/DeepSeek-V4.1-Flash";
}

function lv_cache_get(lv_key) {
  const lv_hit = lv_explain_cache.get(lv_key);
  if (!lv_hit) {
    return null;
  }
  if (Date.now() - lv_hit.ts > lv_cache_ttl) {
    lv_explain_cache.delete(lv_key);
    return null;
  }
  return lv_hit;
}

function lv_cache_set(lv_key, lv_value) {
  if (lv_explain_cache.size >= 200) {
    lv_explain_cache.clear();
  }
  lv_explain_cache.set(lv_key, { title: lv_value.title, content: lv_value.content, ts: Date.now() });
}

/* 非流式调用大模型，失败时抛出带 lv_retryable 标记的错误 */
async function lv_call_model(lv_messages, lv_max_tokens) {
  const lv_api_key = process.env.SILICONFLOW_API_KEY || "";
  if (!lv_api_key) {
    console.error("[lv_ai] 缺少 SILICONFLOW_API_KEY，无法调用 AI 服务");
    const lv_key_err = new Error("missing_api_key");
    lv_key_err.lv_fatal = true;
    throw lv_key_err;
  }

  const lv_controller = new AbortController();
  const lv_timer = setTimeout(function () {
    lv_controller.abort();
  }, lv_ai_timeout);

  try {
    const lv_response = await fetch(lv_ai_url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + lv_api_key
      },
      body: JSON.stringify({
        model: lv_get_model(),
        messages: lv_messages,
        max_tokens: lv_max_tokens,
        temperature: 0.7
      }),
      signal: lv_controller.signal
    });

    if (!lv_response.ok) {
      let lv_body_text = "";
      try {
        lv_body_text = await lv_response.text();
      } catch (lv_read_err) {
        lv_body_text = "(响应读取失败)";
      }
      console.error("[lv_ai] 服务返回异常：HTTP " + lv_response.status + " " + String(lv_body_text).slice(0, 500));
      const lv_http_err = new Error("HTTP " + lv_response.status);
      lv_http_err.lv_retryable = [429, 500, 502, 503, 504].indexOf(lv_response.status) > -1;
      throw lv_http_err;
    }

    const lv_json = await lv_response.json();
    const lv_content =
      lv_json && lv_json.choices && lv_json.choices[0] && lv_json.choices[0].message
        ? lv_json.choices[0].message.content
        : "";
    if (!lv_content || !String(lv_content).trim()) {
      console.error("[lv_ai] 返回内容为空");
      throw new Error("empty_content");
    }
    return String(lv_content).trim();
  } finally {
    clearTimeout(lv_timer);
  }
}

/* 失败自动重试一次（仅限限流 / 网关类错误） */
async function lv_call_model_with_retry(lv_messages, lv_max_tokens) {
  let lv_last_err = null;
  for (let lv_attempt = 1; lv_attempt <= 2; lv_attempt += 1) {
    try {
      return await lv_call_model(lv_messages, lv_max_tokens);
    } catch (lv_err) {
      lv_last_err = lv_err;
      console.error("[lv_ai] 第 " + lv_attempt + " 次调用失败：", lv_err && lv_err.name, lv_err && lv_err.message);
      if (lv_err && (lv_err.lv_fatal || !lv_err.lv_retryable)) {
        break;
      }
    }
  }
  throw lv_last_err || new Error("AI 调用失败");
}

/* ---------- 流式（SSE）公共实现 ---------- */

function lv_sse_write(lv_res, lv_obj) {
  if (lv_res.writableEnded) {
    return;
  }
  lv_res.write("data: " + JSON.stringify(lv_obj) + "\n\n");
}

/**
 * 以 SSE 形式把大模型的增量内容推给前端。
 * 协议：data: {"delta":"文本"} … data: {"refs":[...]} … data: {"done":true} 或 data: {"error":"提示"}
 * lv_on_full：流式结束后回调，可返回要追加下发的附加数据（如知识库引用）
 */
async function lv_stream_model(lv_req, lv_res, lv_messages, lv_max_tokens, lv_on_full) {
  lv_res.status(200);
  lv_res.set({
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no"
  });
  if (typeof lv_res.flushHeaders === "function") {
    lv_res.flushHeaders();
  }

  const lv_api_key = process.env.SILICONFLOW_API_KEY || "";
  if (!lv_api_key) {
    console.error("[lv_ai] 缺少 SILICONFLOW_API_KEY，无法调用 AI 服务");
    lv_sse_write(lv_res, { error: "AI 服务暂时不可用，请稍后尝试" });
    lv_res.end();
    return "";
  }

  let lv_full = "";
  let lv_last_error = "AI 服务暂时不可用，请稍后尝试";

  for (let lv_attempt = 1; lv_attempt <= 2; lv_attempt += 1) {
    const lv_controller = new AbortController();
    let lv_idle_timer = null;
    let lv_total_timer = null;

    const lv_on_client_close = function () {
      if (!lv_res.writableEnded) {
        lv_controller.abort();
      }
    };
    const lv_reset_idle = function () {
      clearTimeout(lv_idle_timer);
      lv_idle_timer = setTimeout(function () {
        lv_controller.abort();
      }, lv_stream_idle_timeout);
    };

    lv_res.on("close", lv_on_client_close);
    lv_reset_idle();
    lv_total_timer = setTimeout(function () {
      lv_controller.abort();
    }, lv_stream_total_timeout);

    try {
      const lv_upstream = await fetch(lv_ai_url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + lv_api_key
        },
        body: JSON.stringify({
          model: lv_get_model(),
          messages: lv_messages,
          max_tokens: lv_max_tokens,
          temperature: 0.7,
          stream: true
        }),
        signal: lv_controller.signal
      });

      if (!lv_upstream.ok) {
        let lv_body_text = "";
        try {
          lv_body_text = await lv_upstream.text();
        } catch (lv_read_err) {
          lv_body_text = "(响应读取失败)";
        }
        console.error("[lv_ai] 流式请求异常：HTTP " + lv_upstream.status + " " + String(lv_body_text).slice(0, 500));
        lv_last_error = lv_upstream.status === 429
          ? "AI 请求过于频繁，请稍后再试"
          : "AI 服务暂时不可用，请稍后尝试";
        const lv_can_retry = [429, 500, 502, 503, 504].indexOf(lv_upstream.status) > -1;
        if (lv_can_retry && lv_attempt < 2 && !lv_full) {
          continue;
        }
        break;
      }

      const lv_reader = lv_upstream.body.getReader();
      const lv_decoder = new TextDecoder();
      let lv_buffer = "";

      while (true) {
        const lv_chunk = await lv_reader.read();
        if (lv_chunk.done) {
          break;
        }
        lv_reset_idle();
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
          if (!lv_raw || lv_raw === "[DONE]") {
            continue;
          }

          let lv_json = null;
          try {
            lv_json = JSON.parse(lv_raw);
          } catch (lv_parse_err) {
            console.error("[lv_ai] 流式数据解析失败：", lv_raw.slice(0, 200));
            continue;
          }
          if (lv_json && lv_json.error) {
            lv_last_error = "AI 服务暂时不可用，请稍后尝试";
            continue;
          }
          const lv_delta =
            lv_json && lv_json.choices && lv_json.choices[0] && lv_json.choices[0].delta
              ? lv_json.choices[0].delta.content
              : "";
          if (typeof lv_delta === "string" && lv_delta) {
            lv_full += lv_delta;
            lv_sse_write(lv_res, { delta: lv_delta });
          }
        }
      }

      if (!lv_full.trim()) {
        lv_last_error = "AI 返回内容为空，请稍后重试";
        console.error("[lv_ai] 流式返回内容为空");
        if (lv_attempt < 2) {
          continue;
        }
        break;
      }

      if (typeof lv_on_full === "function") {
        try {
          const lv_extra = lv_on_full(lv_full);
          if (lv_extra) {
            lv_sse_write(lv_res, lv_extra);
          }
        } catch (lv_extra_err) {
          console.error("[lv_ai] 附加数据下发失败：", lv_extra_err && lv_extra_err.message);
        }
      }

      lv_sse_write(lv_res, { done: true });
      lv_res.end();
      return lv_full;
    } catch (lv_err) {
      console.error(
        "[lv_ai] 流式请求失败：",
        lv_err && lv_err.name,
        lv_err && lv_err.message,
        "| 已输出字数：" + lv_full.length
      );
      lv_last_error = lv_err && lv_err.name === "AbortError"
        ? "AI 响应超时，请再试一次"
        : "AI 服务暂时不可用，请稍后尝试";
      /* 已经输出过内容就不再重试，避免重复 */
      if (lv_full || lv_attempt >= 2) {
        break;
      }
    } finally {
      clearTimeout(lv_idle_timer);
      clearTimeout(lv_total_timer);
      lv_res.removeListener("close", lv_on_client_close);
    }
  }

  lv_sse_write(lv_res, { error: lv_last_error });
  lv_res.end();
  return lv_full;
}

/* 查询单个非遗项目（含分类名） */
async function lv_find_heritage(lv_id) {
  const [lv_rows] = await lv_get_pool().query(
    "SELECT h.id, h.title, h.intro, h.content, h.area, h.level, c.cate_name " +
      "FROM lv_heritage h LEFT JOIN lv_category c ON c.id = h.cate_id WHERE h.id = ? LIMIT 1",
    [lv_id]
  );
  return lv_rows.length ? lv_rows[0] : null;
}

/* 组装解读提示词 */
function lv_build_explain_messages(lv_item, lv_type) {
  const lv_dimension = lv_type_map[lv_type];
  const lv_user_prompt =
    "【项目名称】" + lv_item.title + "\n" +
    "【所属类别】" + (lv_item.cate_name || "") + "\n" +
    "【流传地区】" + (lv_item.area || "") + "\n" +
    "【项目级别】" + (lv_item.level || "") + "\n" +
    "【项目简介】" + (lv_item.intro || "") + "\n" +
    "【详细资料】" + (lv_item.content || "") + "\n" +
    "请只围绕「" + lv_dimension + "」这一维度进行解读，约 400 字，分 3 至 4 个自然段，" +
    "语言准确、通俗，不使用 Markdown 标题符号。\n" + lv_type_tip[lv_type];

  return [
    {
      role: "system",
      content: "你是一位中国传统非物质文化遗产研究专家，回答使用简体中文，内容严谨、条理清晰。"
    },
    { role: "user", content: lv_user_prompt }
  ];
}

/**
 * POST /api/lv_ai/explain
 * body: { heritage_id, type }
 */
async function lv_ai_explain(req, res, next) {
  const lv_body = req.body || {};
  try {
    const lv_heritage_id = lv_parse_int(lv_body.heritage_id);
    if (!lv_heritage_id) {
      return lv_fail(res, 2, "参数不合法");
    }

    const lv_type = lv_body.type === undefined || lv_body.type === null || String(lv_body.type).trim() === ""
      ? "history"
      : String(lv_body.type).trim();
    if (!lv_type_map[lv_type]) {
      return lv_fail(res, 2, "参数不合法");
    }

    const lv_item = await lv_find_heritage(lv_heritage_id);
    if (!lv_item) {
      return lv_fail(res, 1, "非遗项目不存在");
    }

    /* 命中缓存直接返回，避免重复等待 */
    const lv_cache_key = lv_heritage_id + "_" + lv_type;
    const lv_cached = lv_cache_get(lv_cache_key);
    if (lv_cached) {
      console.log("[lv_ai] 解读命中缓存：", lv_cache_key);
      return lv_ok(res, { type: lv_type, title: lv_cached.title, content: lv_cached.content, cached: true }, "AI 解读成功");
    }

    const lv_content = await lv_call_model_with_retry(lv_build_explain_messages(lv_item, lv_type), 800);
    lv_cache_set(lv_cache_key, { title: lv_item.title, content: lv_content });
    return lv_ok(res, { type: lv_type, title: lv_item.title, content: lv_content }, "AI 解读成功");
  } catch (lv_err) {
    console.error("[lv_ai] 解读失败：", lv_err && lv_err.message);
    return lv_fail(res, 1, "AI 服务暂时不可用，请稍后尝试");
  }
}

/**
 * POST /api/lv_ai/explain/stream
 * body: { heritage_id, type }
 */
async function lv_ai_explain_stream(req, res, next) {
  const lv_body = req.body || {};
  const lv_heritage_id = lv_parse_int(lv_body.heritage_id);
  if (!lv_heritage_id) {
    return lv_fail(res, 2, "参数不合法");
  }
  const lv_type = lv_body.type === undefined || lv_body.type === null || String(lv_body.type).trim() === ""
    ? "history"
    : String(lv_body.type).trim();
  if (!lv_type_map[lv_type]) {
    return lv_fail(res, 2, "参数不合法");
  }

  try {
    const lv_item = await lv_find_heritage(lv_heritage_id);
    if (!lv_item) {
      return lv_fail(res, 1, "非遗项目不存在");
    }

    const lv_cache_key = lv_heritage_id + "_" + lv_type;
    const lv_cached = lv_cache_get(lv_cache_key);
    if (lv_cached) {
      console.log("[lv_ai] 流式解读命中缓存：", lv_cache_key);
      res.status(200);
      res.set({
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive"
      });
      lv_sse_write(res, { delta: lv_cached.content });
      lv_sse_write(res, { done: true, cached: true });
      res.end();
      return;
    }

    const lv_content = await lv_stream_model(req, res, lv_build_explain_messages(lv_item, lv_type), 800);
    if (lv_content && lv_content.trim()) {
      lv_cache_set(lv_cache_key, { title: lv_item.title, content: lv_content.trim() });
    }
  } catch (lv_err) {
    console.error("[lv_ai] 流式解读失败：", lv_err && lv_err.message);
    if (!res.headersSent) {
      return lv_fail(res, 1, "AI 服务暂时不可用，请稍后尝试");
    }
    lv_sse_write(res, { error: "AI 服务暂时不可用，请稍后尝试" });
    res.end();
  }
}

/* craft_step 兼容字符串/数组，转为可读文本 */
function lv_craft_step_text(lv_val) {
  let lv_step_list = [];
  if (Array.isArray(lv_val)) {
    lv_step_list = lv_val;
  } else if (typeof lv_val === "string" && lv_val.trim()) {
    try {
      const lv_parsed = JSON.parse(lv_val);
      if (Array.isArray(lv_parsed)) {
        lv_step_list = lv_parsed;
      }
    } catch (lv_err) {
      lv_step_list = [];
    }
  }
  if (!lv_step_list.length) {
    return "（暂无）";
  }
  return lv_step_list.map(function (lv_step, lv_index) {
    const lv_no = lv_step && lv_step.step ? lv_step.step : lv_index + 1;
    return lv_no + ". " + (lv_step && lv_step.title ? lv_step.title : "") + "：" +
      (lv_step && lv_step.desc ? lv_step.desc : "");
  }).join("\n");
}

/* 从回答中提取所引用的本站知识库条目，供前端在回答下方展示来源 */
function lv_match_refs(lv_reply, lv_rows, lv_limit) {
  const lv_text = String(lv_reply || "");
  const lv_refs = [];
  const lv_core_title = function (lv_title) {
    return String(lv_title || "").replace(/(制作技艺|髹饰技艺|织造技艺|手工制瓷技艺|技艺|文化|艺术)$/, "");
  };

  for (let lv_i = 0; lv_i < lv_rows.length && lv_refs.length < lv_limit; lv_i += 1) {
    const lv_row = lv_rows[lv_i];
    const lv_title = lv_row.title || "";
    if (!lv_title) {
      continue;
    }
    const lv_full_hit = lv_text.indexOf(lv_title) > -1;
    const lv_short = lv_core_title(lv_title);
    const lv_short_hit = lv_short.length >= 2 && lv_short !== lv_title && lv_text.indexOf(lv_short) > -1;
    if (!lv_full_hit && !lv_short_hit) {
      continue;
    }
    lv_refs.push({
      id: lv_row.id,
      title: lv_title,
      level: lv_row.level || "",
      area: lv_row.area || ""
    });
  }
  return lv_refs;
}

/* 组装对话消息：系统提示 + 本站资料目录 + 可选当前项目 + 对话历史 */
async function lv_build_chat_messages(lv_heritage_id, lv_messages) {
  const [lv_catalog_rows] = await lv_get_pool().query(
    "SELECT id, title, area, level, intro FROM lv_heritage ORDER BY id ASC"
  );
  const lv_catalog = lv_catalog_rows.map(function (lv_row, lv_index) {
    return (lv_index + 1) + ". " + lv_row.title + "｜" + (lv_row.area || "") + "｜" +
      (lv_row.level || "") + "｜" + (lv_row.intro || "");
  }).join("\n");

  let lv_system =
    "你是「传统非遗文化」网站的 AI 助手，面向大众普及中国传统非物质文化遗产知识。" +
    "回答要语言通俗、分点清晰，控制在 300 字以内；不得编造不存在的史实、传承人、奖项与数据，" +
    "不确定时要明确说明，并以官方信息为准。\n\n" +
    "【本站非遗资料目录】\n" + lv_catalog;

  if (lv_heritage_id) {
    const [lv_rows] = await lv_get_pool().query(
      "SELECT id, title, area, level, intro, content, craft_step FROM lv_heritage WHERE id = ? LIMIT 1",
      [lv_heritage_id]
    );
    if (!lv_rows.length) {
      return null;
    }
    const lv_item = lv_rows[0];
    lv_system +=
      "\n\n【当前用户正在浏览的项目】\n" +
      "【项目名称】" + lv_item.title + "\n" +
      "【流传地区】" + (lv_item.area || "") + "\n" +
      "【项目级别】" + (lv_item.level || "") + "\n" +
      "【一句话简介】" + (lv_item.intro || "") + "\n" +
      "【详细介绍】" + (lv_item.content || "") + "\n" +
      "【制作步骤】\n" + lv_craft_step_text(lv_item.craft_step);
  }

  return {
    messages: [{ role: "system", content: lv_system }].concat(lv_messages),
    catalog: lv_catalog_rows
  };
}

/* 校验并裁剪对话历史 */
function lv_parse_chat_messages(lv_raw) {
  if (!Array.isArray(lv_raw)) {
    return { error: "参数不合法" };
  }
  const lv_chat_list = [];
  for (let lv_i = 0; lv_i < lv_raw.length; lv_i += 1) {
    const lv_item = lv_raw[lv_i];
    if (!lv_item || typeof lv_item !== "object") {
      continue;
    }
    const lv_role = lv_item.role === undefined || lv_item.role === null ? "" : String(lv_item.role).trim();
    if (lv_role !== "user" && lv_role !== "assistant") {
      continue;
    }
    const lv_content = lv_item.content === undefined || lv_item.content === null ? "" : String(lv_item.content).trim();
    const lv_content_len = Array.from(lv_content).length;
    if (lv_content_len < 1 || lv_content_len > 1000) {
      return { error: "参数不合法" };
    }
    lv_chat_list.push({ role: lv_role, content: lv_content });
  }
  if (!lv_chat_list.length) {
    return { error: "参数不合法" };
  }
  const lv_messages = lv_chat_list.slice(-8);
  if (lv_messages[lv_messages.length - 1].role !== "user") {
    return { error: "参数不合法" };
  }
  return { messages: lv_messages };
}

/**
 * POST /api/lv_ai/chat
 * body: { heritage_id?, messages: [{ role, content }] }
 */
async function lv_ai_chat(req, res, next) {
  const lv_body = req.body || {};
  try {
    let lv_heritage_id = null;
    if (lv_body.heritage_id !== undefined && lv_body.heritage_id !== null && String(lv_body.heritage_id).trim() !== "") {
      lv_heritage_id = lv_parse_int(lv_body.heritage_id);
      if (!lv_heritage_id) {
        return lv_fail(res, 2, "参数不合法");
      }
    }

    const lv_parsed = lv_parse_chat_messages(lv_body.messages);
    if (lv_parsed.error) {
      return lv_fail(res, 2, lv_parsed.error);
    }

    const lv_built = await lv_build_chat_messages(lv_heritage_id, lv_parsed.messages);
    if (!lv_built) {
      return lv_fail(res, 1, "非遗项目不存在");
    }

    const lv_reply = await lv_call_model_with_retry(lv_built.messages, 700);
    const lv_refs = lv_match_refs(lv_reply, lv_built.catalog, 3);
    return lv_ok(res, { reply: lv_reply, refs: lv_refs }, "AI 回复成功");
  } catch (lv_err) {
    console.error("[lv_ai] 对话失败：", lv_err && lv_err.message);
    return lv_fail(res, 1, "AI 服务暂时不可用，请稍后尝试");
  }
}

/**
 * POST /api/lv_ai/chat/stream
 * body: { heritage_id?, messages: [{ role, content }] }
 */
async function lv_ai_chat_stream(req, res, next) {
  const lv_body = req.body || {};
  try {
    let lv_heritage_id = null;
    if (lv_body.heritage_id !== undefined && lv_body.heritage_id !== null && String(lv_body.heritage_id).trim() !== "") {
      lv_heritage_id = lv_parse_int(lv_body.heritage_id);
      if (!lv_heritage_id) {
        return lv_fail(res, 2, "参数不合法");
      }
    }

    const lv_parsed = lv_parse_chat_messages(lv_body.messages);
    if (lv_parsed.error) {
      return lv_fail(res, 2, lv_parsed.error);
    }

    const lv_built = await lv_build_chat_messages(lv_heritage_id, lv_parsed.messages);
    if (!lv_built) {
      return lv_fail(res, 1, "非遗项目不存在");
    }

    await lv_stream_model(req, res, lv_built.messages, 700, function (lv_full) {
      const lv_refs = lv_match_refs(lv_full, lv_built.catalog, 3);
      return lv_refs.length ? { refs: lv_refs } : null;
    });
  } catch (lv_err) {
    console.error("[lv_ai] 流式对话失败：", lv_err && lv_err.message);
    if (!res.headersSent) {
      return lv_fail(res, 1, "AI 服务暂时不可用，请稍后尝试");
    }
    lv_sse_write(res, { error: "AI 服务暂时不可用，请稍后尝试" });
    res.end();
  }
}

module.exports = {
  lv_ai_explain: lv_ai_explain,
  lv_ai_explain_stream: lv_ai_explain_stream,
  lv_ai_chat: lv_ai_chat,
  lv_ai_chat_stream: lv_ai_chat_stream
};
