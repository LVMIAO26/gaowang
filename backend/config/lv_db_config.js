/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  文件说明：数据库连接配置（mysql2 连接池 + 一次性连接工厂，默认值来自 .env）
*/

const path = require("path");
const mysql = require("mysql2/promise");

require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const lv_db_default = {
  lv_user: process.env.DB_USER || "",
  lv_password: process.env.DB_PASSWORD || "",
  lv_host: process.env.DB_HOST || "127.0.0.1",
  lv_port: Number(process.env.DB_PORT) || 3306,
  lv_database: process.env.DB_NAME || ""
};

let lv_pool = null;

/**
 * 获取全局连接池（懒加载，全项目复用）
 */
function lv_get_pool() {
  if (!lv_pool) {
    lv_pool = mysql.createPool({
      host: lv_db_default.lv_host,
      port: Number(lv_db_default.lv_port) || 3306,
      user: lv_db_default.lv_user,
      password: String(lv_db_default.lv_password),
      database: lv_db_default.lv_database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      dateStrings: true,
      charset: "utf8mb4",
      allowPublicKeyRetrieval: true
    });
    console.log("[lv_db] 连接池已创建：", lv_db_default.lv_host + ":" + lv_db_default.lv_port + "/" + lv_db_default.lv_database);
  }
  return lv_pool;
}

/**
 * 创建一次性数据库连接（调用方负责 close）
 * @param {Object} lv_options 可覆盖默认值：lv_user / lv_password / lv_host / lv_port / lv_database
 */
async function lv_create_connection(lv_options) {
  const lv_opt = Object.assign({}, lv_db_default);
  const lv_input = lv_options || {};

  Object.keys(lv_input).forEach(function (lv_key) {
    if (lv_input[lv_key] !== undefined && lv_input[lv_key] !== null && lv_input[lv_key] !== "") {
      lv_opt[lv_key] = lv_input[lv_key];
    }
  });

  const lv_config = {
    host: lv_opt.lv_host,
    port: Number(lv_opt.lv_port) || 3306,
    user: lv_opt.lv_user,
    password: String(lv_opt.lv_password),
    connectTimeout: 6000,
    // MySQL 8 默认 caching_sha2_password，本地直连需要允许获取公钥
    allowPublicKeyRetrieval: true,
    multipleStatements: false
  };

  if (lv_opt.lv_database) {
    lv_config.database = lv_opt.lv_database;
  }

  return mysql.createConnection(lv_config);
}

module.exports = {
  lv_db_default: lv_db_default,
  lv_get_pool: lv_get_pool,
  lv_create_connection: lv_create_connection
};
