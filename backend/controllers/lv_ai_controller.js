/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  文件说明：AI 非遗解读控制器（硅基流动大模型）
*/

const { lv_get_pool } = require("../config/lv_db_config");
const { lv_ok, lv_fail } = require("../utils/lv_response");

const lv_ai_url = "https://api.siliconflow.cn/v1/chat/completions";
const lv_ai_timeout = 30000;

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

module.exports = {
  lv_ai_explain: lv_ai_explain
};
