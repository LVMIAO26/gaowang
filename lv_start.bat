@echo off
REM 姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
REM 作用：启动后端服务（Express + MySQL，端口 9930，同时托管前端）并打开首页
chcp 65001 >nul
setlocal
title 传统非遗文化 - 本地运行
cd /d "%~dp0"

set "PORT=9930"
set "URL=http://localhost:%PORT%/index.html"

echo ==================================================
echo   传统非遗文化  ·  吕淼  ·  24001010930
echo   正在启动服务：%URL%
echo   关闭本窗口即停止服务
echo ==================================================
echo.

if exist "backend\node_modules" (
  echo [信息] 启动后端服务 node backend/server.js ...
  start "" cmd /c "timeout /t 2 >nul & start %URL%"
  node backend\server.js
  goto lv_end
)

echo [警告] 未检测到后端依赖，请先在 backend 目录执行：cnpm i（或 npm i）
echo [信息] 本次仅以纯静态方式预览前端（数据库测试接口不可用）...
where python >nul 2>nul
if %errorlevel% equ 0 (
  start "" cmd /c "timeout /t 2 >nul & start %URL%"
  python -m http.server %PORT% --directory frontend
  goto lv_end
)

echo [错误] 未检测到 Python 或 Node.js，请先安装其中之一后重试。
pause

:lv_end
endlocal
