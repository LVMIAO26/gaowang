/*
  姓名：【吕淼】 | 学号：【24001010930】 |
  时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
  脚本说明：轻量 MD5 实现（无第三方依赖），全局函数 lv_md5(str) 返回 32 位小写十六进制
*/

(function (lv_window) {
  "use strict";

  const lv_md5_shift = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
  ];

  /* T 表常量：floor(abs(sin(i + 1)) * 2^32) */
  const lv_md5_k = [];
  for (let lv_i = 0; lv_i < 64; lv_i++) {
    lv_md5_k[lv_i] = Math.floor(Math.abs(Math.sin(lv_i + 1)) * 4294967296) | 0;
  }

  function lv_md5_utf8(lv_str) {
    const lv_bytes = [];
    for (let lv_i = 0; lv_i < lv_str.length; lv_i++) {
      let lv_c = lv_str.charCodeAt(lv_i);
      if (lv_c < 0x80) {
        lv_bytes.push(lv_c);
      } else if (lv_c < 0x800) {
        lv_bytes.push(0xc0 | (lv_c >> 6), 0x80 | (lv_c & 0x3f));
      } else if (lv_c >= 0xd800 && lv_c <= 0xdbff && lv_i + 1 < lv_str.length) {
        const lv_c2 = lv_str.charCodeAt(++lv_i);
        const lv_cp = 0x10000 + ((lv_c - 0xd800) << 10) + (lv_c2 - 0xdc00);
        lv_bytes.push(
          0xf0 | (lv_cp >> 18),
          0x80 | ((lv_cp >> 12) & 0x3f),
          0x80 | ((lv_cp >> 6) & 0x3f),
          0x80 | (lv_cp & 0x3f)
        );
      } else {
        lv_bytes.push(0xe0 | (lv_c >> 12), 0x80 | ((lv_c >> 6) & 0x3f), 0x80 | (lv_c & 0x3f));
      }
    }
    return lv_bytes;
  }

  function lv_md5_rol(lv_num, lv_cnt) {
    return (lv_num << lv_cnt) | (lv_num >>> (32 - lv_cnt));
  }

  function lv_md5_word(lv_bytes, lv_offset) {
    return (
      lv_bytes[lv_offset] |
      (lv_bytes[lv_offset + 1] << 8) |
      (lv_bytes[lv_offset + 2] << 16) |
      (lv_bytes[lv_offset + 3] << 24)
    );
  }

  function lv_md5_hex(lv_num) {
    let lv_out = "";
    for (let lv_i = 0; lv_i < 4; lv_i++) {
      lv_out += ((lv_num >>> (lv_i * 8)) & 0xff).toString(16).padStart(2, "0");
    }
    return lv_out;
  }

  function lv_md5(input) {
    const lv_str = typeof input === "string" ? input : String(input == null ? "" : input);
    const lv_bytes = lv_md5_utf8(lv_str);
    const lv_bit_len = lv_bytes.length * 8;

    lv_bytes.push(0x80);
    while (lv_bytes.length % 64 !== 56) {
      lv_bytes.push(0);
    }
    /* 64 位长度（小端），低 32 位足够常规文本 */
    const lv_len_lo = lv_bit_len >>> 0;
    lv_bytes.push(
      lv_len_lo & 0xff,
      (lv_len_lo >>> 8) & 0xff,
      (lv_len_lo >>> 16) & 0xff,
      (lv_len_lo >>> 24) & 0xff,
      0, 0, 0, 0
    );

    const lv_state = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476];

    for (let lv_off = 0; lv_off < lv_bytes.length; lv_off += 64) {
      const lv_m = [];
      for (let lv_j = 0; lv_j < 16; lv_j++) {
        lv_m[lv_j] = lv_md5_word(lv_bytes, lv_off + lv_j * 4);
      }

      let lv_a = lv_state[0];
      let lv_b = lv_state[1];
      let lv_c = lv_state[2];
      let lv_d = lv_state[3];

      for (let lv_i = 0; lv_i < 64; lv_i++) {
        let lv_f;
        let lv_g;
        if (lv_i < 16) {
          lv_f = (lv_b & lv_c) | (~lv_b & lv_d);
          lv_g = lv_i;
        } else if (lv_i < 32) {
          lv_f = (lv_d & lv_b) | (~lv_d & lv_c);
          lv_g = (5 * lv_i + 1) % 16;
        } else if (lv_i < 48) {
          lv_f = lv_b ^ lv_c ^ lv_d;
          lv_g = (3 * lv_i + 5) % 16;
        } else {
          lv_f = lv_c ^ (lv_b | ~lv_d);
          lv_g = (7 * lv_i) % 16;
        }

        const lv_tmp = lv_d;
        lv_d = lv_c;
        lv_c = lv_b;
        const lv_sum = (lv_a + lv_f + lv_md5_k[lv_i] + lv_m[lv_g]) | 0;
        lv_b = (lv_b + lv_md5_rol(lv_sum, lv_md5_shift[lv_i])) | 0;
        lv_a = lv_tmp;
      }

      lv_state[0] = (lv_state[0] + lv_a) | 0;
      lv_state[1] = (lv_state[1] + lv_b) | 0;
      lv_state[2] = (lv_state[2] + lv_c) | 0;
      lv_state[3] = (lv_state[3] + lv_d) | 0;
    }

    return (
      lv_md5_hex(lv_state[0]) +
      lv_md5_hex(lv_state[1]) +
      lv_md5_hex(lv_state[2]) +
      lv_md5_hex(lv_state[3])
    );
  }

  lv_window.lv_md5 = lv_md5;
})(window);
