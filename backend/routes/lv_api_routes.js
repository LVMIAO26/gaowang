/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  文件说明：业务接口汇总路由（分类 / 项目 / 传承人 / 留言 / 用户 / 收藏 / AI / 后台）
*/

const express = require("express");
const { lv_require_user, lv_require_admin } = require("../middleware/lv_auth");

const lv_category_controller = require("../controllers/lv_category_controller");
const lv_heritage_controller = require("../controllers/lv_heritage_controller");
const lv_master_controller = require("../controllers/lv_master_controller");
const lv_message_controller = require("../controllers/lv_message_controller");
const lv_user_controller = require("../controllers/lv_user_controller");
const lv_collect_controller = require("../controllers/lv_collect_controller");
const lv_ai_controller = require("../controllers/lv_ai_controller");
const lv_admin_controller = require("../controllers/lv_admin_controller");

const lv_router = express.Router();

/* ---------- 前台：分类 ---------- */
lv_router.get("/lv_category/list", lv_category_controller.lv_category_list);

/* ---------- 前台：非遗项目 ---------- */
lv_router.get("/lv_heritage/list", lv_heritage_controller.lv_heritage_list);
lv_router.get("/lv_heritage/detail", lv_heritage_controller.lv_heritage_detail);
lv_router.get("/lv_heritage/search", lv_heritage_controller.lv_heritage_search);

/* ---------- 前台：传承人 ---------- */
lv_router.get("/lv_master/list", lv_master_controller.lv_master_list);
lv_router.get("/lv_master/detail", lv_master_controller.lv_master_detail);

/* ---------- 前台：互动留言 ---------- */
lv_router.get("/lv_message/list", lv_message_controller.lv_message_list);
lv_router.post("/lv_message/add", lv_require_user, lv_message_controller.lv_message_add);

/* ---------- 前台：用户 ---------- */
lv_router.post("/lv_user/register", lv_user_controller.lv_user_register);
lv_router.post("/lv_user/login", lv_user_controller.lv_user_login);
lv_router.get("/lv_user/profile", lv_require_user, lv_user_controller.lv_user_profile);
lv_router.put("/lv_user/profile", lv_require_user, lv_user_controller.lv_user_update_profile);

/* ---------- 前台：收藏 ---------- */
lv_router.post("/lv_collect/toggle", lv_require_user, lv_collect_controller.lv_collect_toggle);
lv_router.get("/lv_collect/list", lv_require_user, lv_collect_controller.lv_collect_list);

/* ---------- 前台：AI 解读 ---------- */
lv_router.post("/lv_ai/explain", lv_ai_controller.lv_ai_explain);
lv_router.post("/lv_ai/explain/stream", lv_ai_controller.lv_ai_explain_stream);
lv_router.post("/lv_ai/chat", lv_ai_controller.lv_ai_chat);
lv_router.post("/lv_ai/chat/stream", lv_ai_controller.lv_ai_chat_stream);

/* ---------- 后台：分类管理 ---------- */
lv_router.get("/lv_admin/category", lv_require_admin, lv_admin_controller.lv_admin_category_list);
lv_router.post("/lv_admin/category", lv_require_admin, lv_admin_controller.lv_admin_category_create);
lv_router.put("/lv_admin/category/:id", lv_require_admin, lv_admin_controller.lv_admin_category_update);
lv_router.delete("/lv_admin/category/:id", lv_require_admin, lv_admin_controller.lv_admin_category_delete);

/* ---------- 后台：项目管理 ---------- */
lv_router.get("/lv_admin/heritage", lv_require_admin, lv_admin_controller.lv_admin_heritage_list);
lv_router.post("/lv_admin/heritage", lv_require_admin, lv_admin_controller.lv_admin_heritage_create);
lv_router.put("/lv_admin/heritage/:id", lv_require_admin, lv_admin_controller.lv_admin_heritage_update);
lv_router.delete("/lv_admin/heritage/:id", lv_require_admin, lv_admin_controller.lv_admin_heritage_delete);

/* ---------- 后台：传承人管理 ---------- */
lv_router.get("/lv_admin/master", lv_require_admin, lv_admin_controller.lv_admin_master_list);
lv_router.post("/lv_admin/master", lv_require_admin, lv_admin_controller.lv_admin_master_create);
lv_router.put("/lv_admin/master/:id", lv_require_admin, lv_admin_controller.lv_admin_master_update);
lv_router.delete("/lv_admin/master/:id", lv_require_admin, lv_admin_controller.lv_admin_master_delete);

/* ---------- 后台：数据统计 ---------- */
lv_router.get("/lv_admin/stat", lv_require_admin, lv_admin_controller.lv_admin_stat);

module.exports = lv_router;
