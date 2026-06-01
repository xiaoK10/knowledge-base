@echo off
chcp 65001 >nul
title 企业知识库 - 后端服务

cd /d "%~dp0backend-node"

echo ========================================
echo   企业知识库 - 后端 API 服务
echo ========================================
echo.
echo 正在启动 Node.js 后端服务...
echo API 地址: http://localhost:8000
echo.

node server.js

pause
