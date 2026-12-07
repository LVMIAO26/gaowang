/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  文件说明：AI 非遗解读控制器（硅基流动大模型）
*/

const { lv_get_pool } = require("../config/lv_db_config");
const { lv_ok, lv_fail } = require("../utils/lv_response");

const lv_ai_url = "https://api.siliconflow.cn/v1/chat/completions";
const lv_ai_timeout = 30000;
const lv_chat_timeout = 40000;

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

    const [lv_rows] = await lv_get_pool().query(
      "SELECT h.id, h.title, h.intro, h.content, h.area, h.level, c.cate_name " +
        "FROM lv_heritage h LEFT JOIN lv_category c ON c.id = h.cate_id WHERE h.id = ? LIMIT 1",
      [lv_heritage_id]
    );
    if (!lv_rows.length) {
      return lv_fail(res, 1, "非遗项目不存在");
    }

    const lv_item = lv_rows[0];
    const lv_api_key = process.env.SILICONFLOW_API_KEY || "";
    const lv_model = process.env.SILICONFLOW_MODEL || "deepseek-ai/DeepSeek-V4-Flash";
    if (!lv_api_key) {
      console.error("[lv_ai] 缺少 SILICONFLOW_API_KEY，无法调用 AI 服务");
      return lv_fail(res, 1, "AI 服务暂时不可用，请稍后尝试");
    }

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

    const lv_controller = new AbortController();
    const lv_timer = setTimeout(function () {
      lv_controller.abort();
    }, lv_ai_timeout);

    let lv_response = null;
    try {
      lv_response = await fetch(lv_ai_url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + lv_api_key
        },
        body: JSON.stringify({
          model: lv_model,
          messages: [
            {
              role: "system",
              content: "你是一位中国传统非物质文化遗产研究专家，回答使用简体中文，内容严谨、条理清晰。"
            },
            { role: "user", content: lv_user_prompt }
          ],
          max_tokens: 800,
          temperature: 0.7
        }),
        signal: lv_controller.signal
      });
    } catch (lv_fetch_err) {
      console.error("[lv_ai] 请求失败：", lv_fetch_err && lv_fetch_err.name, lv_fetch_err && lv_fetch_err.message);
      return lv_fail(res, 1, "AI 服务暂时不可用，请稍后尝试");
    } finally {
      clearTimeout(lv_timer);
    }

    if (!lv_response.ok) {
      let lv_body_text = "";
      try {
        lv_body_text = await lv_response.text();
      } catch (lv_read_err) {
        lv_body_text = "(响应读取失败)";
      }
      console.error("[lv_ai] 服务返回异常：HTTP " + lv_response.status + " " + String(lv_body_text).slice(0, 500));
      return lv_fail(res, 1, "AI 服务暂时不可用，请稍后尝试");
    }

    let lv_json = null;
    try {
      lv_json = await lv_response.json();
    } catch (lv_json_err) {
      console.error("[lv_ai] 响应解析失败：", lv_json_err.message);
      return lv_fail(res, 1, "AI 服务暂时不可用，请稍后尝试");
    }

    const lv_content =
      lv_json && lv_json.choices && lv_json.choices[0] && lv_json.choices[0].message
        ? lv_json.choices[0].message.content
        : "";
    if (!lv_content || !String(lv_content).trim()) {
      console.error("[lv_ai] 返回内容为空");
      return lv_fail(res, 1, "AI 服务暂时不可用，请稍后尝试");
    }

    return lv_ok(
      res,
      { type: lv_type, title: lv_item.title, content: String(lv_content).trim() },
      "AI 解读成功"
    );
  } catch (lv_err) {
    next(lv_err);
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

/**
 * POST /api/lv_ai/chat
 * body: { heritage_id?, messages: [{ role, content }] }
 */
async function lv_ai_chat(req, res, next) {
  const lv_body = req.body || {};
  try {
    /* heritage_id 可选 */
    let lv_heritage_id = null;
    if (lv_body.heritage_id !== undefined && lv_body.heritage_id !== null && String(lv_body.heritage_id).trim() !== "") {
      lv_heritage_id = lv_parse_int(lv_body.heritage_id);
      if (!lv_heritage_id) {
        return lv_fail(res, 2, "参数不合法");
      }
    }

    /* messages 必填，只保留 user/assistant，最多最后 8 条 */
    if (!Array.isArray(lv_body.messages)) {
      return lv_fail(res, 2, "参数不合法");
    }
    const lv_chat_list = [];
    for (let lv_i = 0; lv_i < lv_body.messages.length; lv_i += 1) {
      const lv_item = lv_body.messages[lv_i];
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
        return lv_fail(res, 2, "参数不合法");
      }
      lv_chat_list.push({ role: lv_role, content: lv_content });
    }
    if (!lv_chat_list.length) {
      return lv_fail(res, 2, "参数不合法");
    }
    const lv_messages = lv_chat_list.slice(-8);
    if (lv_messages[lv_messages.length - 1].role !== "user") {
      return lv_fail(res, 2, "参数不合法");
    }

    const lv_api_key = process.env.SILICONFLOW_API_KEY || "";
    const lv_model = process.env.SILICONFLOW_MODEL || "deepseek-ai/DeepSeek-V4-Flash";
    if (!lv_api_key) {
      console.error("[lv_ai] 缺少 SILICONFLOW_API_KEY，无法调用 AI 服务");
      return lv_fail(res, 1, "AI 服务暂时不可用，请稍后尝试");
    }

    /* 本站全部项目目录，作为 grounding */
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

    /* 可选：附上当前浏览项目的完整资料 */
    if (lv_heritage_id) {
      const [lv_rows] = await lv_get_pool().query(
        "SELECT id, title, area, level, intro, content, craft_step FROM lv_heritage WHERE id = ? LIMIT 1",
        [lv_heritage_id]
      );
      if (!lv_rows.length) {
        return lv_fail(res, 1, "非遗项目不存在");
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

    const lv_controller = new AbortController();
    const lv_timer = setTimeout(function () {
      lv_controller.abort();
    }, lv_chat_timeout);

    let lv_response = null;
    try {
      lv_response = await fetch(lv_ai_url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + lv_api_key
        },
        body: JSON.stringify({
          model: lv_model,
          messages: [{ role: "system", content: lv_system }].concat(lv_messages),
          max_tokens: 900,
          temperature: 0.7
        }),
        signal: lv_controller.signal
      });
    } catch (lv_fetch_err) {
      console.error("[lv_ai] 对话请求失败：", lv_fetch_err && lv_fetch_err.name, lv_fetch_err && lv_fetch_err.message);
      return lv_fail(res, 1, "AI 服务暂时不可用，请稍后尝试");
    } finally {
      clearTimeout(lv_timer);
    }

    if (!lv_response.ok) {
      let lv_body_text = "";
      try {
        lv_body_text = await lv_response.text();
      } catch (lv_read_err) {
        lv_body_text = "(响应读取失败)";
      }
      console.error("[lv_ai] 对话服务返回异常：HTTP " + lv_response.status + " " + String(lv_body_text).slice(0, 500));
      return lv_fail(res, 1, "AI 服务暂时不可用，请稍后尝试");
    }

    let lv_json = null;
    try {
      lv_json = await lv_response.json();
    } catch (lv_json_err) {
      console.error("[lv_ai] 对话响应解析失败：", lv_json_err.message);
      return lv_fail(res, 1, "AI 服务暂时不可用，请稍后尝试");
    }

    const lv_reply =
      lv_json && lv_json.choices && lv_json.choices[0] && lv_json.choices[0].message
        ? lv_json.choices[0].message.content
        : "";
    if (!lv_reply || !String(lv_reply).trim()) {
      console.error("[lv_ai] 对话返回内容为空");
      return lv_fail(res, 1, "AI 服务暂时不可用，请稍后尝试");
    }

    return lv_ok(res, { reply: String(lv_reply).trim() }, "AI 回复成功");
  } catch (lv_err) {
    next(lv_err);
  }
}

module.exports = {
  lv_ai_explain: lv_ai_explain,
  lv_ai_chat: lv_ai_chat
};
