/*
  姓名：【吕淼】 | 学号：【24001010930】 |
  时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  文件说明：数据库初始化脚本——解析项目根目录 lv_database.md 中的 SQL 代码块，
            按执行顺序逐条重建 lv_feiyi 数据库，最后打印各表行数。
  运行方式：node backend/scripts/lv_init_db.js（工作目录为项目根目录）
*/

const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");

require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const lv_root_dir = path.join(__dirname, "..", "..");
const lv_sql_md_path = path.join(lv_root_dir, "lv_database.md");
const lv_db_name = process.env.DB_NAME || "lv_feiyi";
const lv_table_list = ["lv_category", "lv_heritage", "lv_master", "lv_user", "lv_collect", "lv_view_log", "lv_message"];

/**
 * 从 Markdown 文本中按出现顺序提取所有 ```sql 代码块
 */
function lv_extract_sql_blocks(lv_md_text) {
  const lv_block_list = [];
  const lv_reg = /```sql[ \t]*\r?\n([\s\S]*?)```/gi;
  let lv_match = lv_reg.exec(lv_md_text);

  while (lv_match) {
    lv_block_list.push(lv_match[1]);
    lv_match = lv_reg.exec(lv_md_text);
  }

  return lv_block_list;
}

/**
 * 把代码块拆分为单条 SQL 语句（识别引号与注释，避免按字符串内分号误切）
 */
function lv_split_sql(lv_sql_text) {
  const lv_statement_list = [];
  let lv_buffer = "";
  let lv_quote = "";
  let lv_in_line_comment = false;
  let lv_in_block_comment = false;

  for (let lv_i = 0; lv_i < lv_sql_text.length; lv_i += 1) {
    const lv_ch = lv_sql_text[lv_i];
    const lv_next = lv_sql_text[lv_i + 1];

    if (lv_in_line_comment) {
      if (lv_ch === "\n") {
        lv_in_line_comment = false;
        lv_buffer += lv_ch;
      }
      continue;
    }

    if (lv_in_block_comment) {
      if (lv_ch === "*" && lv_next === "/") {
        lv_in_block_comment = false;
        lv_i += 1;
      }
      continue;
    }

    if (lv_quote) {
      lv_buffer += lv_ch;
      if (lv_ch === "\\") {
        lv_buffer += lv_next || "";
        lv_i += 1;
      } else if (lv_ch === lv_quote) {
        lv_quote = "";
      }
      continue;
    }

    if (lv_ch === "-" && lv_next === "-") {
      lv_in_line_comment = true;
      lv_i += 1;
      continue;
    }

    if (lv_ch === "#") {
      lv_in_line_comment = true;
      continue;
    }

    if (lv_ch === "/" && lv_next === "*") {
      lv_in_block_comment = true;
      lv_i += 1;
      continue;
    }

    if (lv_ch === "'" || lv_ch === '"' || lv_ch === "`") {
      lv_quote = lv_ch;
      lv_buffer += lv_ch;
      continue;
    }

    if (lv_ch === ";") {
      const lv_trimmed = lv_buffer.trim();
      if (lv_trimmed) {
        lv_statement_list.push(lv_trimmed);
      }
      lv_buffer = "";
      continue;
    }

    lv_buffer += lv_ch;
  }

  const lv_tail = lv_buffer.trim();
  if (lv_tail) {
    lv_statement_list.push(lv_tail);
  }

  return lv_statement_list;
}

/**
 * 主流程：读取 Markdown → 提取 SQL → 逐条执行 → 打印行数
 */
async function lv_run() {
  if (!fs.existsSync(lv_sql_md_path)) {
    throw new Error("未找到 SQL 记录文件：" + lv_sql_md_path);
  }

  const lv_md_text = fs.readFileSync(lv_sql_md_path, "utf8");
  const lv_block_list = lv_extract_sql_blocks(lv_md_text);
  const lv_statement_list = [];

  lv_block_list.forEach(function (lv_block) {
    lv_split_sql(lv_block).forEach(function (lv_statement) {
      lv_statement_list.push(lv_statement);
    });
  });

  if (lv_statement_list.length === 0) {
    throw new Error("lv_database.md 中没有解析到任何 SQL 语句");
  }

  console.log("解析到 SQL 代码块 " + lv_block_list.length + " 个，语句 " + lv_statement_list.length + " 条");

  const lv_conn = await mysql.createConnection({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: String(process.env.DB_PASSWORD || ""),
    charset: "utf8mb4",
    multipleStatements: false,
    allowPublicKeyRetrieval: true,
    connectTimeout: 8000
  });

  const lv_start_time = Date.now();

  try {
    for (let lv_i = 0; lv_i < lv_statement_list.length; lv_i += 1) {
      const lv_statement = lv_statement_list[lv_i];
      await lv_conn.query(lv_statement);
      const lv_preview = lv_statement.replace(/\s+/g, " ").slice(0, 60);
      console.log("[" + (lv_i + 1) + "/" + lv_statement_list.length + "] OK  " + lv_preview);
    }

    await lv_conn.query("USE `" + lv_db_name + "`");

    console.log("");
    console.log("数据库：" + lv_db_name);
    console.log("--------------------------------");
    console.log("表名".padEnd(16) + "行数");

    for (let lv_j = 0; lv_j < lv_table_list.length; lv_j += 1) {
      const lv_table = lv_table_list[lv_j];
      const lv_result = await lv_conn.query("SELECT COUNT(*) AS lv_total FROM `" + lv_table + "`");
      const lv_total = lv_result[0][0].lv_total;
      console.log(lv_table.padEnd(16) + lv_total);
    }

    console.log("--------------------------------");
    console.log("耗时 " + (Date.now() - lv_start_time) + " ms，全部执行完成");
  } finally {
    await lv_conn.end();
  }
}

lv_run().catch(function (lv_err) {
  console.error("数据库初始化失败：" + lv_err.message);
  process.exitCode = 1;
});
