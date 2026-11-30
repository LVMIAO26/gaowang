@echo off
REM 姓名：【吕淼】 | 学号：【24001010930】 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
REM 作用：启动本地静态服务并打开项目首页（默认端口 9930）
chcp 65001 >nul
setlocal
title 传统非遗文化 - 本地运行
cd /d "%~dp0"

set "PORT=9930"
set "URL=http://localhost:%PORT%/index.html"

echo ==================================================
echo   传统非遗文化  ·  吕淼  ·  24001010930
echo   正在启动本地服务：%URL%
echo   关闭本窗口即停止服务
echo ==================================================
echo.

where python >nul 2>nul
if %errorlevel% equ 0 (
  echo [信息] 使用 Python 静态服务器启动...
  start "" cmd /c "timeout /t 2 >nul & start %URL%"
  python -m http.server %PORT% --directory frontend
  goto lv_end
)

where node >nul 2>nul
if %errorlevel% equ 0 (
  echo [信息] 未找到 Python，改用 Node.js 静态服务器启动...
  start "" cmd /c "timeout /t 2 >nul & start %URL%"
  node -e "const http=require('http'),fs=require('fs'),path=require('path');const root=path.join(process.cwd(),'frontend');const types={'.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.js':'application/javascript;charset=utf-8','.json':'application/json;charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.svg':'image/svg+xml','.ico':'image/x-icon','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf'};http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(root,p);fs.readFile(f,(e,d)=>{if(e){res.writeHead(404,{'Content-Type':'text/plain;charset=utf-8'});res.end('404 Not Found');return}res.writeHead(200,{'Content-Type':types[path.extname(f).toLowerCase()]||'application/octet-stream'});res.end(d)})}).listen(%PORT%,()=>console.log('服务已启动：http://localhost:%PORT%/index.html'))"
  goto lv_end
)

echo [错误] 未检测到 Python 或 Node.js，请先安装其中之一后重试。
pause

:lv_end
endlocal
