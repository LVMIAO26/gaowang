/*
  姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  文件说明：统一响应工具（{code,msg,data}）
*/

/**
 * 成功响应
 * @param {Object} res Express 响应对象
 * @param {*} data 返回数据
 * @param {string} msg 提示信息
 */
function lv_ok(res, data, msg) {
  return res.json({
    code: 0,
    msg: msg || "操作成功",
    data: data === undefined ? null : data
  });
}

/**
 * 失败响应
 * @param {Object} res Express 响应对象
 * @param {number} code 业务状态码（1 业务失败 / 2 参数错误）
 * @param {string} msg 提示信息
 * @param {*} data 附加数据
 */
function lv_fail(res, code, msg, data) {
  return res.json({
    code: code,
    msg: msg || "操作失败",
    data: data === undefined ? null : data
  });
}

module.exports = {
  lv_ok: lv_ok,
  lv_fail: lv_fail
};
