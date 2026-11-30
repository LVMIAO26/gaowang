@echo off
REM 姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
REM 作用：启动后端服务（Express + MySQL，端口 9930，同时托管前端），服务就绪后自动打开首页
chcp 65001 >nul
setlocal
title 传统非遗文化 - 本地运行
cd /d "%~dp0"

set "PORT=9930"

echo ==================================================
echo   传统非遗文化  ·  吕淼  ·  24001010930
echo   服务地址：http://localhost:%PORT%/index.html
echo   启动成功后会自动打开浏览器；关闭本窗口即停止服务
echo ==================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [错误] 未检测到 Node.js，请先安装 Node.js 后再运行。
  echo        下载地址：https://nodejs.org/zh-cn
  echo.
  pause
  exit /b 1
)

if not exist "backend\node_modules" (
  echo [信息] 首次运行，正在安装后端依赖，请稍候...
  pushd backend
  call cnpm i
  if errorlevel 1 (
    echo [信息] cnpm 安装失败，改用 npm 安装...
    call npm i
  )
  popd
  echo.
)

node backend\server.js

echo.
echo [提示] 服务已停止。若上方有报错信息，请截图反馈。
pause
endlocal
