# 酒局小游戏

手机优先的同桌小游戏。一桌一个**房间暗号**（4 位易读码），分享链接、房间二维码、口头暗号都能进同一房间。无需账号。

## 本地开发

```bash
npm install
npm test
npm run dev
```

浏览器打开 http://127.0.0.1:5173 。前端走 Vite，房间服务在 `8787`（WebSocket + 内存房间）。

生产构建：`npm run build && npm start`（同一端口同时提供静态页和实时服务）。
