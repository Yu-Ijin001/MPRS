@echo off
title Stop MPRBMS Microservices
powershell -ExecutionPolicy Bypass -File "%~dp0stop-microservices.ps1"
pause
