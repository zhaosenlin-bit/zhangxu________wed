<div align="center">

# 零号码头 DOCK ZERO

浏览器里的第一人称射击学习项目：一张码头地图、三个时段、五个区块的肃清循环，外加局域网联机与排行榜。
技术栈只有 three.js 与 Vite，几何体、材质、特效和音效基本都在代码里生成。

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

<img src="docs/images/hero-night.jpg" width="900" alt="雨后的夜晚，集装箱堆场，仓库屋顶亮着 DOCK 0 的灯牌">

</div>

---

## 在线预览

站点由本仓库的 GitHub Pages 工作流自动构建发布，**以下地址均已实测可访问**：

| 内容 | 地址 |
|---|---|
| 战区地图（总入口） | https://zhaosenlin-bit.github.io/zhangxu________wed/ |
| 零号码头（主游戏） | https://zhaosenlin-bit.github.io/zhangxu________wed/fps/ |
| 作战人员库（20 个人物档案） | https://zhaosenlin-bit.github.io/zhangxu________wed/ops/chars.html |
| 角色皮肤（10 套配色） | https://zhaosenlin-bit.github.io/zhangxu________wed/ops/skins.html |
| 港口猎犬（机器狗作战） | https://zhaosenlin-bit.github.io/zhangxu________wed/ops/hound.html |

> **务必带上 `/zhangxu________wed/` 前缀。** 这是 GitHub Pages 的项目站点，省略仓库名会落到域名根目录并返回 404。

从总入口进入即可：选中行动卡后按「部署」按钮（或双击卡片）跳转。

**首次打开需要等待**：主游戏首次进入要下载 32 个文件、约 **5.2 MB**（本机实测口径）。其中撤离直升机模型 1.9 MB（meshopt 压缩后）、照片贴图 1.3 MB 的 WebP、脚本与几何 1.6 MB。作战人员库每个角色 0.4–2.8 MB，按需加载。

网络差的时候不需要手动处理：浏览器上报 2G/3G 或开启省流量模式时，游戏会自动进入精简档——照片贴图改走 512 缩档（1.3 MB → 0.16 MB），撤离直升机不预载（进关后若已下完会自动补上），合计传输降到约 **1.8 MB**。要强制完整画质，地址后加 `?full`。

> 实测对照（本机 400 kbps 限速、12 个贴图文件）：默认档 5.19 MB / 4 张贴图因超过 20 秒整批超时被判失败；精简档 1.81 MB / 零失败。线上 GitHub Pages 会对脚本做 gzip，实际传输比本机口径再少约 1 MB。

在约 190 KB/s 的链路上，主游戏从打开到可操作约需 1.5–4 分钟（同一浏览器二次进入有缓存，明显加快）。页面会显示「布置关卡 / 载入撤离直升机 / 编译着色器」的进度，**请勿在加载中关闭**。

> **只想跳过照片贴图**：`?nophoto` 会让材质完全回退为程序化贴图，省下贴图下载，画质更朴素但启动更快。与自动精简档的区别是它连 512 缩档也不加载。

> **线上线路不稳定时，改用本地演示。** `github.io` 在国内的吞吐波动很大，实测同一地址在不同时段介于 190 KB/s 与 3 KB/s 之间。现场答辩、评审这类不能出错的场合，建议用仓库根目录的 `start-demo.bat` 在本地启动（见第三节「Windows 一键启动」），完全不依赖公网，页面加载从分钟级降到秒级。

> **联机说明**：多人玩法依赖 `server/lan.js` 的 WebSocket 中继。GitHub Pages 只托管静态文件，因此线上站点仅支持单人模式；需联机时按第四节的「局域网服务」在本机或服务器启动。

---

## 一、这个仓库是什么

这是一个**完整可交付的 Web 项目**：克隆下来装依赖就能跑，构建出静态产物就能部署。仓库内包含：

| 组成 | 说明 |
|---|---|
| 页面与源码 | `index.html` + `src/`，单一入口，Vite 打包，无框架 |
| 静态资源 | `public/`：人形与武器模型（GLB）、照片级 PBR 贴图、行动地图页、运维页 |
| 构建链 | `package.json` + `vite.nohmr.config.js` + `tools/ops_entry.mjs`（构建收尾：首页换成行动地图，游戏本体移到 `/fps/`） |
| 联机服务 | `server/lan.js`：零 npm 依赖，同一端口提供静态站点与 WebSocket 房间中继 |
| 部署配置 | `.github/workflows/pages.yml`（GitHub Pages 自动构建发布） |
| 文档 | 本文件（运行/部署）、`PROJECT-NOTES.md`（原项目设计笔记）、`AGENTS.md`、`PRODUCT.md`、`public/assets/README.md`（素材来源与许可）、`THIRD_PARTY_NOTICES.md`（第三方代码许可） |

**未纳入版本库的内容**：`node_modules/`（依赖，用 `npm ci` 还原）、`dist/`（构建产物，用 `npm run build` 生成）。这两项都是可再生的，因此不入库，避免仓库里存 57 MB 的重复文件。

---

## 二、环境要求

| 项 | 要求 |
|---|---|
| Node.js | `^20.19.0` 或 `>=22.12.0`（见 `package.json` 的 `engines`） |
| 浏览器 | 桌面版 Chrome 或 Edge（需 WebGL2） |
| 显卡 | 独立显卡体验最佳；集成显卡可以运行，但**首次进图需要 30–60 秒**编译着色器 |
| 网络 | 首次 `npm ci` 需要访问 npm registry |

---

## 三、本地运行

```bash
git clone https://github.com/zhaosenlin-bit/zhangxu________wed.git
cd zhangxu________wed
npm ci          # 或 npm install
npm run dev     # 默认 http://localhost:5173
```

打开终端给出的地址，点击「开始实战」逐个区块肃清，或进入「练习场」打靶。开始时默认全屏，`F11` 切换。

- 低配机器：地址后加 `?lite`，例如 `http://localhost:5173/?lite`，用最省的画质配置启动。
- 画质档位：菜单 → 设置 → 低 / 中 / 高 / 超高（默认高）。

### 生产构建与预览

```bash
npm run build     # 产物输出到 dist/
npm run preview   # 在本机预览 dist/
```

`npm run build` 实际执行两步：`vite build` 打包（`build`），完成后自动触发 `postbuild` → `node tools/ops_entry.mjs` 调整产物结构——把行动地图页放到 `dist/index.html`，游戏本体放到 `dist/fps/index.html`。两步分开是为了让 `--base` 参数只作用于 `vite build`。

**部署到子路径时**（例如 `https://example.com/zhangxu________wed/`）必须显式指定 base，否则 `dist/fps/` 里的模块会请求到域名根目录并 404：

```bash
npm run build -- --base=/zhangxu________wed/
```

> Windows 用 Git Bash 执行上面这条命令时，Git Bash 会把 `/zhangxu________wed/` 当成本机路径转换（变成 `D:/.../zhangxu________wed/`）。加 `MSYS_NO_PATHCONV=1` 前缀即可：`MSYS_NO_PATHCONV=1 npm run build -- --base=/zhangxu________wed/`。PowerShell 与 CMD 无此问题。

### Windows 一键启动（演示用）

仓库根目录的 `start-demo.bat` 面向「现场演示」场景：双击即可启动，不依赖公网，也不需要再敲命令。

前置条件只有两个：已安装 Node.js 20+，且已经执行过 `npm run build`（`dist/` 存在）。

脚本会依次检查 Node、`dist/`、8300 端口占用，任一不满足就打印具体原因并停下，不会出现一闪而过的黑窗。检查通过后启动服务，并在 3 秒后自动用默认浏览器打开 `http://localhost:8300/`。演示期间**保持窗口不要关闭**，关窗即停服。

局域网内其他设备（教室里的另一台电脑、平板）可直接访问窗口里打印的 `局域网地址`，同一网络即可使用，无需联网。

---

## 四、局域网联机服务

`server/lan.js` 是零依赖 Node 服务，在**同一端口**上做两件事：发 `dist/` 静态站点，并接受 WebSocket 连接做房间中继。这是获得多人玩法的唯一方式（纯静态托管只有单人）。

```bash
npm run build          # 先有 dist/，服务默认发 dist 目录
node server/lan.js     # 默认 0.0.0.0:8300
```

Windows 也可以直接双击 `start-lan.bat`（会先检查 `dist/index.html` 是否存在）。

启动后终端会打印本机与局域网地址：

```
零号码头 · 局域网服务已启动
  本机打开   http://localhost:8300
  局域网地址 http://192.168.x.x:8300
  静态目录   .../dist
```

同一局域网内的其他机器用「局域网地址」访问即可加入房间。

**环境变量**

| 变量 | 默认值 | 作用 |
|---|---|---|
| `PORT` | `8300` | 监听端口 |
| `HOST` | `0.0.0.0` | 监听地址 |
| `LAN_ROOT` | `dist` | 静态根目录 |
| `LAN_MAX` | `8` | 单房间人数上限 |

**健康检查**：`GET /health` 返回 `{"ok":true}`，可直接用于 Nginx / 负载均衡探活。

> 端口被占用时会报 `EADDRINUSE`，换端口即可：`PORT=8311 node server/lan.js`。

---

## 五、页面与路由

| 路径 | 内容 |
|---|---|
| `/` | **行动地图**：选择行动、军械库、角色、联机、设置。默认入口 |
| `/fps/` | **零号码头本体**：游戏主场景 |
| `/ops/hound.html` | 港口猎犬（另一个行动） |
| `/ops/chars.html` | 作战人员库（角色档案） |
| `/ops/skins.html` | 皮肤预览 |
| `/health` | 服务健康检查（仅 `server/lan.js` 提供） |

前端按地址渲染，`server/lan.js` 对未知路径回落到 `index.html`，因此直接访问子路径不会 404。

---

## 六、部署

### 方案 A：静态托管（Cloudflare Pages / Netlify / Vercel / 对象存储）

| 配置项 | 值 |
|---|---|
| 构建命令 | `npm run build` |
| 输出目录 | `dist` |
| Node 版本 | 20.19+ 或 22.12+ |

站点部署在根路径时无需额外参数；部署在子路径时，构建命令改为 `npm run build -- --base=/<子路径>/`。

> 静态托管**只能单人游玩**。多人联机依赖 `server/lan.js` 的 WebSocket 中继，纯静态平台无法提供。

### 方案 B：GitHub Pages（仓库已内置工作流）

1. 仓库 → Settings → Pages → **Source 选择 GitHub Actions**。
2. 向 `main` 推送提交（或在 Actions 页手动触发 `Pages` 工作流）。
3. 工作流会 `npm ci` → `npm run build -- --base="$BASE_PATH/"` → 发布 `dist`，站点点位为 `https://<用户名>.github.io/<仓库名>/`。

`base` 取自 Pages 提供的路径，仓库改名或被 fork 都不用改配置。

> **访问地址必须带仓库名**。GitHub Pages 的项目站点挂在 `/<仓库名>/` 下，`https://<用户名>.github.io/` 本身不属于本仓库，直接访问 `https://<用户名>.github.io/fps/`、`/ops/chars.html` 等都会得到 GitHub 的 404 页。正确写法是把仓库名作为前缀：
>
> - `https://<用户名>.github.io/<仓库名>/` 战区地图（入口）
> - `https://<用户名>.github.io/<仓库名>/fps/` 零号码头本体
> - `https://<用户名>.github.io/<仓库名>/ops/hound.html` 港口猎犬
> - `https://<用户名>.github.io/<仓库名>/ops/chars.html` 作战人员库
>
> 站内跳转（入口页的行动卡、游戏内「战区地图」、各页「返回战区地图」）已按站点根拼接，无需手动改地址。

### 方案 C：自有服务器 / 宝塔 Nginx

推荐做法：**整站反代到 Node 服务**。`server/lan.js` 同端口发静态站点与 WebSocket，页面与中继天然同源，无需改前端代码。

```bash
# 服务器上：装 Node 20.19+ / 22.12+，拉代码，构建，用进程守护启动
npm ci && npm run build
node server/lan.js            # 监听 0.0.0.0:8300
```

```nginx
server {
    listen 80;
    server_name example.com;

    location / {
        proxy_pass http://127.0.0.1:8300;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;      # WebSocket 升级
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_read_timeout 300s;                     # 长连接不要 60 秒断
    }
}
```

若坚持让 Nginx 直接发 `dist/`（性能更好），联机仍然可用，但必须暴露中继端口，并让页面显式指向它：

```nginx
server {
    listen 80;
    server_name example.com;
    root /www/wwwroot/dock-zero/dist;
    index index.html;
    location / { try_files $uri $uri/ /index.html; }
}

# 与主站同域名、不同端口，需在防火墙放行 8300
server {
    listen 8300;
    server_name example.com;
    location / {
        proxy_pass http://127.0.0.1:8300;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 300s;
    }
}
```

此时访问地址需带联机参数：`http://example.com/?lan=ws://example.com:8300`。

**联机地址的推导规则**（`src/net/lan.js`）：地址栏有 `?lan=...` 时直接用；页面端口是 `8300` 时用同源；其余情况连「当前主机名 + 8300 端口」，HTTPS 页面自动用 `wss:`。因此 HTTPS 站点必须为 8300 端口配置 TLS（且最好同域），否则浏览器会拦截混合内容。

---

## 七、目录结构

```
.
├── index.html                 # Vite 入口（开发时直接用 /src/main.js）
├── package.json               # 依赖与脚本：dev / build / preview
├── vite.nohmr.config.js       # 验收用配置：关闭热更新
├── start-lan.bat              # Windows 一键启动局域网服务
├── src/
│   ├── main.js                # 启动流程：贴图 → 几何 → GLB → 着色器编译 → 反射探针
│   ├── engine/                # 渲染管线：后处理、TAA、雾、色调映射、GLSL 片段
│   ├── gfx/                   # 程序化贴图、材质、天空、照片贴图接入
│   ├── world/                 # 关卡几何与分区（zones/：堆场、仓库、办公楼、楼顶、街道）
│   ├── game/                  # 游戏逻辑：回合、目标、计分
│   ├── enemies/               # 敌人 AI 与骨架
│   ├── weapons/               # 步枪、爪刀、烟雾弹
│   ├── fx/                    # 雨、火花、烟雾等特效
│   ├── audio/                 # 程序化音效
│   ├── net/                   # 联机客户端与头像
│   ├── meta/                  # 菜单、设置、军械库界面
│   └── ui/                    # tokens.css / hud.css / page.css / meta.css
├── public/
│   ├── assets/                # 动作 GLB、PBR 贴图（清单见 assets/README.md）
│   ├── models/                # 人形、武器、直升机模型
│   └── ops/                   # 行动地图页、角色页、皮肤页、模型查看器
├── server/lan.js              # 静态站点 + WebSocket 房间中继（零依赖）
├── tools/                     # 构建收尾（ops_entry.mjs）与验收脚本（截图、启动耗时、联机）
├── dev/                       # 开发期校准页（材质、HUD、音频、特效单页调试）
└── docs/images/               # 文档配图
```

---

## 八、联机信令协议

`server/lan.js` 只做文本帧中继，不解析玩法。客户端上行消息：

| 类型 | 字段 | 说明 |
|---|---|---|
| `create` | `name`, `mode`(coop/pvp), `mission` | 建房，返回 `room`（含 5 位房间码） |
| `join` | `name`, `code` | 加入房间，超员返回 `err` |
| `p` | 位置数据 | 位置同步，原样转发给同房其他人 |
| `ev` | 事件数据 | 玩法事件，原样转发 |
| `kills` | `n` | 击杀数，广播给全房 |
| `ready` | `on` | 准备状态 |
| `mode` | `mode` | 仅房主可改 |
| `start` | `mission` | 仅房主可开 |
| `leave` | — | 离开；房主离开时自动移交给下一位 |

下行消息：`welcome`（连接成功，带 id）、`room`（名册）、`start`、`kills`、`gone`、`host`、`err`。房间码字符集去掉了 `0O1IBZ2S58` 等易混字符。

---

## 九、常见问题

**进图很慢？** 正常。进图前要生成 19 套程序化贴图、建关卡几何、读 GLB、编译一百多个着色器。加载页进度条会写明当前步骤（`生成贴图 · wood`、`编译着色器… 已 12 秒`）。集成显卡常见 30–60 秒，独立显卡明显更快。

**画面卡？** 菜单 → 设置里降到「低」，或用 `?lite` 启动。`?lite` 会把贴图与阴影图边长减半、照片贴图改走 512 缩档，并关掉雨、水面与倒影。

**页面空白 / 只有黑屏？** 确认浏览器支持 WebGL2（Chrome / Edge 桌面版），并在设置里开启硬件加速。

**访问 `/fps/` 404？** 没有构建产物。先 `npm run build`，再启动服务；`server/lan.js` 在 `dist` 缺失时会直接提示「还没打包」。

**联机连不上？** 多人玩法需要 `server/lan.js` 在运行；静态托管的环境没有中继服务，只能单人。

**改了代码不生效？** 开发态 `npm run dev` 有热更新；生产态需要重新 `npm run build`。浏览器对该项目的 HTML 走 `no-cache`，静态资源走 1 小时缓存，换端口或硬刷新（`Ctrl+Shift+R`）可立即生效。

---

## 十、素材与许可

- 本项目代码采用 **MIT** 许可，见 [LICENSE](LICENSE)。
- 外部素材仅采用 **CC0**：人形动作来自 Mesh2Motion（CC0），5 套 PBR 贴图来自 Poly Haven（CC0）。完整清单、下载日期与核对记录见 [public/assets/README.md](public/assets/README.md)。
- 少数着色器写法来自公开实现（TAA 的 Catmull-Rom 采样、Minimal AgX、Hash without Sine 等），作者与许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
- 运行时依赖 three.js（MIT）与 Vite（MIT）通过 npm 安装，不入库。

本项目为个人学习案例，非商业用途，不复刻任何现成游戏的地图、角色与美术。

---

## 十一、交付说明

- 上游项目：`cyancity/yolo-mini-fps`（MIT）。
- 本仓库为**完整镜像打包版本**：页面结构、路由（`/`、`/fps/`、`/ops/*`）、玩法功能、联机服务与构建链均保留。改动集中在部署兼容与加载性能两类，见下方条目。
- 已在本机完成全链路验收：`npm ci` → `npm run build` → `node server/lan.js` → 浏览器打开 `/`、`/fps/?lite`、`/ops/index.html`，控制台零错误、无 4xx/5xx 请求，游戏 `__dbg.ready` 为真，WebSocket 建房/加入/名册同步正常。
- 已针对**子路径部署**单独验收：按 `--base=/zhangxu________wed/` 构建后模拟 `/zhangxu________wed/` 路径访问，入口页与游戏页均零错误、资源无 404。
- 已针对**线上部署**做过浏览器级点击链路验收：从总入口依次选中「港口猎犬／零号码头／作战人员库」三张卡并点「部署」，分别落到 `/ops/hound.html`、`/fps/`、`/ops/chars.html`，标题正确、控制台零报错、无 4xx/5xx；游戏 `__dbg.ready` 为真，游戏内「战区地图」按钮正确回到 `/ops/index.html`；档案页、皮肤页的「返回战区地图」可点且跳转正确。
- 为使子路径部署真正可用，修复了三类原有缺陷：`npm run build -- --base=...` 的参数此前被追加到脚本链末端（未传给 `vite build`），改为 `postbuild` 钩子分离执行；`src/game/plane_model.js` 的模型地址由硬编码 `/models/plane.glb` 改为 `import.meta.env.BASE_URL` 前缀；入口页行动卡、游戏内「战区地图」「选择其他游戏玩」、各页「返回战区地图」共 8 处根绝对链接改为按站点根拼接。根路径部署行为不变，已两套部署分别验收。
- 首屏加载过重（线上实测 3~4 分钟，卡在 80%「载入撤离直升机…」）：照片贴图 7.6 MB 与直升机 5.8 MB 串行下载，慢网下后者直接卡死。已把 4 套照片贴图转 WebP（7.6 MB → 1.27 MB）、`plane.glb` 改走 `EXT_meshopt_compression`（5.8 MB → 1.9 MB，顶点与三角形数不变，解码器用 three 自带模块），并把模型下载挪到 boot 开始处与贴图生成并行、80% 阶段最多等 6 秒，没下完先开局、下完再挂上；模型始终读不到时跳过撤离演出直接结算，不再把整页卡在加载条上。
- 弱网适配（本轮新增）：`src/gfx/photo_tex.js` 现在按解码边长选贴图规格，每张图在仓库里同时保留 `_1k` 与 `_512` 两份；`src/main.js` 读取 `navigator.connection`，在省流量模式或 2G/3G 档自动进精简档，并跳过撤离直升机预载（`?full` 可强制完整）。本机 400 kbps 限速实测：传输量 5.19 MB → 1.81 MB，原先 4 张贴图因 20 秒整批超时被判失败的问题消失；精简档下进关正常、画面完整、零脚本错误。
- 原项目的设计笔记与技术细节（画面实现、性能取舍、写作过程）保留在 [PROJECT-NOTES.md](PROJECT-NOTES.md)。
