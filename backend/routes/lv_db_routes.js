/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
  文件说明：数据库相关路由
*/

const express = require("express");
const { lv_test_connection } = require("../controllers/lv_db_controller");

const lv_router = express.Router();

/* 测试数据库连接 */
lv_router.post("/lv_db_test", lv_test_connection);

module.exports = lv_router;
