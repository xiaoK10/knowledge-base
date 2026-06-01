@echo off
chcp 65001 >nul
title 企业知识库 - 前端服务

cd /d "%~dp0..\frontend"

echo ========================================
echo   企业知识库 - 前端应用
echo ========================================
echo.
echo 正在启动 React 开发服务器...
echo.

call npm run dev

pause
