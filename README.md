# 酒局小游戏

手机优先的同桌小游戏。一桌一个**房间暗号**（4 位易读码），分享链接、房间二维码、口头暗号都能进同一房间。无需账号。

房间同步走 **HTTP 轮询 + Postgres**，不需要 WebSocket。宝塔反代普通网站即可。

## 本地开发

```bash
npm install
npm test
npm run dev
```

浏览器打开 http://127.0.0.1:3000 。没配 `DATABASE_URL` 时用本机 PGlite。

生产构建（必须先有 Postgres）：`npm run build && npm start`。

## 宝塔面板部署（自己的服务器）

下面按宝塔 7.x / 9.x 常见界面写。域名填你自己的，不要用示例地址当真。

### 0. 这套怎么跑

| 项 | 值 |
| --- | --- |
| 运行时 | Node.js **20** 或 **22** |
| 进程 | `server.mjs` → `next start`，监听 **127.0.0.1 不要对公网开放**，端口 **3000**（可用 `PORT` 改） |
| 对外 | Nginx 反代 80/443 → `http://127.0.0.1:3000` |
| 数据库 | **PostgreSQL**（宝塔软件商店可装）。房间状态存在这里，进程重启桌子还在 |
| 同步 | 手机每约 0.7 秒 `POST /api/rooms/暗号/sync`，**不用开 WebSocket 反代** |
| 构建 | `npm ci` → 写 `.env` → `npm run build`（会跑迁移） |

一台机只跑 **1 个 Node 进程**（`instances: 1`）。不要用 PM2 cluster 开多个实例，除非你清楚 Postgres 乐观锁。

### 1. 宝塔里先装软件

登录宝塔 → **软件商店**：

1. **Nginx**（已有就跳过）
2. **Node.js 版本管理器**，安装 **20.x 或 22.x**，并设为默认
3. **PM2 管理器**（没有「Node 项目」菜单时用这个守护进程）
4. **PostgreSQL**（15 或 16 都行）

终端确认：

```bash
node -v    # 要 v20 或 v22
npm -v
psql --version
```

安全：防火墙 / 安全组只放行 **22、80、443**。不要把 3000、5432 暴露到公网。

### 2. 建 Postgres 库

宝塔左侧 **数据库** → 选 **PostgreSQL**（没有就到 Postgres 插件里进）→ **添加数据库**：

- 数据库名：`beer_games`
- 用户名：`beer_games`
- 密码：自己设一串强密码（先复制到记事本）

记下连接串（密码里如果有 `@` `#` `:` `/` `%`，先做 [URL 编码](https://www.urlencoder.org/) 再放进 URL）：

```text
postgres://beer_games:这里填密码@127.0.0.1:5432/beer_games
```

本机可先测：

```bash
psql "postgres://beer_games:这里填密码@127.0.0.1:5432/beer_games" -c 'select 1'
```

### 3. 把代码放到服务器

SSH 或宝塔终端，目录按你习惯，示例用 `/www/wwwroot/beer-games`：

```bash
cd /www/wwwroot
git clone https://github.com/tianmaocc-cpu/beer-games.git beer-games
cd beer-games
# 若要用已适配托管的分支（含 Next.js + 轮询）：
# git fetch origin && git checkout cursor/publish-app-0235
```

也可以在宝塔「文件」里上传 zip 再解压到同一目录。不要把本机 `node_modules`、`.next`、`.env` 一同上传。

### 4. 环境变量

```bash
cd /www/wwwroot/beer-games
cp .env.example .env
nano .env
```

最少这三行：

```bash
NODE_ENV=production
PORT=3000
DATABASE_URL=postgres://beer_games:这里填密码@127.0.0.1:5432/beer_games
```

保存。`.env` 不要提交、不要用宝塔文件管理把权限开成别人可读。

### 5. 安装依赖并构建

```bash
cd /www/wwwroot/beer-games
npm ci
npm run build
```

`build` 成功时末尾应出现 `migrate: applied 001_rooms.sql`（第一次）或 `migrate: nothing to do`（库已迁过）。

若提示 `DATABASE_URL is not set` 或 migrate 一闪而过但库是空的：回头检查 `.env` 是否在项目根目录、密码是否要 URL 编码，然后：

```bash
npm run migrate
```

### 6. 进程守护（二选一）

Node 必须常驻。酒局房间靠这个进程访问 Postgres，倒了桌子就暂时进不去。

**方式 A：宝塔 → 网站 → Node 项目 → 添加 Node 项目**

| 项 | 填 |
| --- | --- |
| 项目名称 | beer-games |
| 项目路径 | `/www/wwwroot/beer-games` |
| 启动文件 | `server.mjs` |
| 运行端口 | `3000` |
| Node 版本 | 20 或 22 |
| 启动方式 | `node` / 自定义，工作目录为项目路径 |

环境变量在项目设置里再写一遍 `NODE_ENV`、`PORT`、`DATABASE_URL`（有的宝塔不会自动读 `.env`）。保存后点 **启动**。

**方式 B：PM2**

```bash
cd /www/wwwroot/beer-games
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```

宝塔「PM2 管理器」里应看到 `beer-games` 为 online。

本机探活（在服务器上执行）：

```bash
curl -sS http://127.0.0.1:3000/api/health
# 期望：{"ok":true}

curl -sS -X POST http://127.0.0.1:3000/api/rooms \
  -H 'content-type: application/json' \
  -d '{"nickname":"房主"}'
# 期望：含 "ok":true 和 4 位 code
```

`health` 不通：看 PM2 / Node 项目日志，多半是没 `npm run build`、端口被占、或 `DATABASE_URL` 连不上。

### 7. 反向代理（对外域名）

1. 宝塔 **网站** → **添加站点**
   - 域名：填你已经解析到这台机的域名
   - 根目录：随意（反代不会用静态目录）
   - PHP：纯静态 / 无
2. 站点设置 → **反向代理** → **添加反代**
   - 代理名称：`beer-games`
   - 目标 URL：`http://127.0.0.1:3000`
   - 发送域名：`$host`
   - **不必**勾选 WebSocket（轮询是普通 HTTP POST）
3. 站点设置 → **SSL** → Let's Encrypt 申请，打开「强制 HTTPS」
4. 配置里确认有（宝塔一般会带）：

```nginx
proxy_set_header Host $host;
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Proto $scheme;
proxy_http_version 1.1;
```

分享链接用手机浏览器地址栏的域名，不读服务器内网 Host，所以配好 HTTPS 域名即可。

### 8. 更新代码

```bash
cd /www/wwwroot/beer-games
git pull
npm ci
npm run build
pm2 restart beer-games
# 若用 Node 项目：在面板里点重启
```

### 9. 桌上怎么开

1. 用手机打开你的网站（HTTPS 域名）
2. 填昵称 → **创建房间**
3. 大厅用 **复制链接 / 二维码 / 喊 4 位暗号** 拉人
4. 其他人打开链接或扫码，或在首页输入暗号 + 昵称坐下
5. 房主选游戏 → 开始

暗号约 45 分钟没人动会过期。换浏览器或清站点数据会丢座位，同一部手机刷新可认回原座。
