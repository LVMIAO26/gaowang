/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
  文件说明：服务入口（Express，端口 9930，托管 frontend 静态资源，开放跨域）
*/

const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const lv_db_routes = require("./routes/lv_db_routes");
const lv_api_routes = require("./routes/lv_api_routes");

const lv_app = express();
const lv_port = Number(process.env.SERVER_PORT) || 9930;
const lv_frontend_dir = path.join(__dirname, "..", "frontend");

/* 允许所有跨域请求 */
lv_app.use(cors());
lv_app.use(express.json());
lv_app.use(express.urlencoded({ extended: true }));

/* 静态托管前端页面 */
lv_app.use(express.static(lv_frontend_dir));

/* 接口统一前缀 /api */
lv_app.use("/api", lv_db_routes);
lv_app.use("/api", lv_api_routes);

/* 未匹配到的接口 */
lv_app.use("/api", function (req, res) {
  res.status(404).json({ code: 404, msg: "接口不存在：" + req.method + " " + req.originalUrl, data: null });
});

/* 统一错误处理 */
lv_app.use(function (lv_err, req, res, next) {
  console.error("[lv_server] 未捕获错误：", lv_err.message);
  res.status(500).json({ code: 500, msg: "服务器内部错误：" + lv_err.message, data: null });
});

lv_app.listen(lv_port, function () {
  const lv_url = "http://localhost:" + lv_port + "/index.html";
  console.log("==============================================");
  console.log(" 传统非遗文化 · 吕淼 · 24001010930");
  console.log(" 服务已启动：" + lv_url);
  console.log(" 静态目录：" + lv_frontend_dir);
  console.log(" 接口前缀：/api");
  console.log("==============================================");

  /* 服务就绪后自动打开浏览器（仅 Windows） */
  if (process.platform === "win32") {
    const { exec } = require("child_process");
    exec('start "" "' + lv_url + '"', function (lv_err) {
      if (lv_err) {
        console.error("[lv_server] 自动打开浏览器失败，请手动访问：" + lv_url);
      }
    });
    console.log(" 已尝试自动打开浏览器，若未弹出请手动访问上面的地址");
  }
});
