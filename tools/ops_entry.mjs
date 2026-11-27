// 构建收尾：把 dist 的入口换成「行动地图」，零号码头本体挪到 /fps/。
// dist 布局：/ = 行动入口页 · /fps/ = 零号码头 · /ops/hound.html = 港口猎犬
import { copyFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const HUB = 'public/ops/index.html';
for (const f of ['dist/index.html', HUB]) {
  if (!existsSync(f)) {
    console.error(`[ops] 缺少 ${f}，先跑 vite build`);
    process.exit(1);
  }
}

await mkdir('dist/fps', { recursive: true });
await copyFile('dist/index.html', 'dist/fps/index.html');
await copyFile(HUB, 'dist/index.html');

// 皮肤页要用游戏本体同一份人形与皮肤表，直接复制源码，避免维护第二份
for (const [src, dst] of [['src/net/avatar.js', 'dist/ops/avatar.js'], ['src/meta/characters.js', 'dist/ops/characters.js']]) {
  if (existsSync(src)) await copyFile(src, dst);
}
console.log('[ops] 入口页已就位：/ → 行动地图，/fps/ → 零号码头');
