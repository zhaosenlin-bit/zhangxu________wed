import * as THREE from 'three';
import { Pipeline } from './engine/pipeline.js';
import { PERF } from './engine/perf_flags.js';
import { Input } from './engine/input.js';
import { TouchControls, isTouchDevice } from './engine/touch.js';
import { TexGen } from './gfx/texgen.js';
import { Materials } from './gfx/materials.js';
import { Sky } from './gfx/sky.js';
import { buildLevel } from './world/level.js';
import { Game } from './game/game.js';
import { Settings } from './game/settings.js';
import { Hud } from './ui/hud.js';
import { AudioEngine } from './audio/audio.js';
import { Profile } from './meta/save.js';
import { MetaUI } from './meta/meta_ui.js';
import { missionById, MISSION_ORDER } from './meta/missions.js';
import { Lan } from './net/lan.js';
import { NetSession } from './net/session.js';
import { loadHeli } from './game/plane_model.js';

const canvas = document.getElementById('view');
const pipeline = new Pipeline(canvas);
const renderer = pipeline.renderer;
// 生产构建不查着色器日志：three 取 getProgramInfoLog 会把驱动按在同步链接上等结果，
// 几十个程序只能一条条编，启动要多花二十多秒。开发构建保留，编不过时看得到原因
renderer.debug.checkShaderErrors = import.meta.env.DEV;
const scene = new THREE.Scene();
const fxScene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, 1, 0.03, 1500);
camera.layers.enable(1);
scene.fog = new THREE.FogExp2(0x0c1a2e, 0.0045);
scene.environmentIntensity = 1.5;

const hud = new Hud(document.getElementById('hud'));
// 手机/平板：没有指针锁定，改用摇杆和按键（engine/touch.js）。这一档也按省内存档起步：手机跑不动完整画质
// 面板要等 game 建好才挂得上，但这个标记现在就打：加载页的键位说明在触屏上要立刻收起来
const touch = isTouchDevice();
hud.layer.toggleAttribute('data-touch', touch);
// 省内存档：开发服务器上后台打开的标签页（agent 开的验收页）或地址带 ?lite 时启用。
// 贴图和阴影图边长减半，画质从「低」起步（不下雨、不画海面和倒影）。地址带 ?full 强制关掉
const query = new URLSearchParams(location.search);
// 网络很差时也自动进这一档：省流量模式，或 2G/3G 档。照片贴图会改走 512 缩档，
// 下载量从 1.3 MB 降到 0.16 MB，不用在弱网下等满整批超时。Safari 没有 connection 对象，按正常处理
const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection || {};
const weakNet = conn.saveData === true || /^(slow-2g|2g|3g)$/.test(conn.effectiveType || '');
// 验收用的 5184 端口一律按省内存档开（面板里的后台标签页不一定报 hidden）；要看完整画面加 ?full
const lite = !query.has('full') && (query.has('lite') || touch || weakNet || (import.meta.env.DEV && (document.visibilityState === 'hidden' || location.port === '5184')));
const settings = new Settings();
hud.bindSettings?.(settings);
// 玩家档案（金币、解锁、装备）和这次要打哪一场行动。地址带 ?mission= 就按它来，否则从第一个没通关的行动起
const profile = new Profile();
const firstOpen = MISSION_ORDER.find((id) => profile.isUnlocked(id) && !profile.best[id]);
const mission = missionById(query.get('mission') || firstOpen || MISSION_ORDER[MISSION_ORDER.length - 1]);
// 行动的时段是定好的（夜袭、暴雨），盖住设置里的时段；玩家在设置里改还是能改，只是重开行动会回到行动的时段
settings.force('timeOfDay', mission.tod);
const dbg = (window.__dbg = { pipeline, scene, fxScene, camera, hud, perf: PERF, fps: 0, ready: false, error: null });
// 让出一帧给浏览器画进度条；标签页在后台时 rAF 不触发，用定时器兜底
const nextFrame = () => new Promise((r) => {
  const id = setTimeout(r, 60);
  requestAnimationFrame(() => { clearTimeout(id); r(); });
});

async function boot() {
  const t0 = performance.now();
  // 并行编译整场的着色器。不支持 KHR_parallel_shader_compile 的浏览器直接跳过，代价是第一帧现场编译
  const compileAll = async () => {
    if (typeof renderer.compileAsync !== 'function') return;
    try {
      // 先编渲到屏幕的那套（驱动那边并行编，主线程只是等）
      await renderer.compileAsync(scene, camera);
      // 反射探针是渲到立方体贴图里的：输出色彩空间不一样，着色器是另一套程序。
      // 不在这里先编掉的话，拍探针那一下要串行编三十多个，实测三十九秒
      const rt = new THREE.WebGLCubeRenderTarget(64, { type: THREE.HalfFloatType });
      renderer.setRenderTarget(rt);
      try {
        await renderer.compileAsync(scene, camera);
      } finally {
        renderer.setRenderTarget(null);
        rt.dispose();
      }
    } catch (e) {
      console.warn('[boot] 着色器并行编译没走通，改由第一帧现场编译', e);
      renderer.setRenderTarget(null);
    }
  };
  hud.showMenu({ mode: 'loading', progress: 0, note: '准备中…' });
  await nextFrame();
  // 撤离用的直升机（2 MB 的 GLB，meshopt 压过）现在就开始下，和贴图生成并行：
  // 原来放在 80% 那儿串行等，慢网下这一份模型就能把加载页按上好几分钟。
  // 读不到就返回 null，进局后不带撤离演出（见 startExtraction）
  // 弱网直接不加载：1.9 MB 在 50 KB/s 下要 38 秒，还会挤占贴图和脚本的带宽。
  // 撤离演出缺席不影响闯关本身；要完整画面就用 ?full 覆盖
  const heliPromise = weakNet && !query.has('full') ? Promise.resolve(null) : loadHeli().catch((e) => {
    console.warn('[boot] 直升机没加载起来，这次不带撤离演出', e);
    return null;
  });
  const texgen = new TexGen(renderer);
  texgen.scale = lite ? 0.5 : 1;
  const mats = new Materials(texgen, pipeline);
  await mats.build((p, name) => hud.showMenu({
    mode: 'loading', progress: p * 0.7,
    note: name === 'photo' ? '对齐照片贴图…' : `生成贴图 · ${name}`,
  }));
  const sky = new Sky();
  scene.add(sky.mesh);
  sky.bakeEnvironment(renderer, scene);
  hud.showMenu({ mode: 'loading', progress: 0.72, note: '布置关卡…' });
  const level = await buildLevel({ scene, mats, sky, lite, layout: mission.layout });
  // 时段模块单独加载：加载失败只是切不了时段，不拖垮启动
  try {
    const m = await import('./world/timeofday.js');
    const tod = new m.TimeOfDay({ renderer, scene, camera, sky, level, pipeline, mats });
    level.tod = tod;
    level.setTime = (name) => tod.set(name);
    dbg.tod = tod;
  } catch (e) { console.warn('[boot] 时段模块没加载起来', e); }
  pipeline.fogLights = level.lighting.fogLights;
  pipeline.final.tDirt.value = mats.tex.lensDirt;
  pipeline.final.uDirt.value = 0.035;
  pipeline.mat.fog.uniforms.uDensity.value = 0.008;
  hud.showMenu({ mode: 'loading', progress: 0.8, note: '载入撤离直升机…' });
  await nextFrame();

  // 最多再等 6 秒：模型到点还没下完就先进局，下完了再挂上去（撤离是打完才用得到）
  const heli = await Promise.race([heliPromise, new Promise((r) => setTimeout(r, 6000))]);

  const input = new Input(canvas);
  // 触屏：request() 不必等指针锁定（手机上根本没有），直接进局
  input.touch = touch;
  const audio = new AudioEngine();
  const resize = () => {
    const w = window.innerWidth, h = window.innerHeight;
    pipeline.resize(w, h);
    level.ground.resize(pipeline.size.x, pipeline.size.y);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', resize);
  resize();
  const game = new Game({ pipeline, scene, fxScene, camera, mats, sky, level, input, hud, audio, resize, settings, profile, mission, heli });
  // 上面等到超时的，模型在后台继续下；到了就挂进 game，撤离时（startExtraction 里懒建）照样用得上
  if (!heli) heliPromise.then((h) => { if (h) game.heli = h; });
  // 触屏面板挂在 HUD 层里：菜单打开时跟着 HUD 一起收起，也不会在暂停菜单上接手指
  if (touch) {
    const pad = new TouchControls(input, { player: () => game.player, onPause: () => game.pause() });
    hud.layer.append(pad.el);
    dbg.touch = pad;
  }

  // 所有灯和材质都到位后再拍反射探针（金属和积水才映得出灯）。拍之前先把整场的着色器编译掉：
  // compileAsync 走 KHR_parallel_shader_compile，驱动那边并行编译、主线程让得出来，加载条不会僵住。
  // 不先编的话，第一次渲染要在主线程上一条条串行编，这台机器上实测四十秒，看着就像卡死了
  renderer.setRenderTarget(null);
  // 省内存档随后会切到低画质（不下雨）：拍探针前先按那个状态算夜空，第一帧就不用再重烤一遍
  if (lite) level.ground.enabled = false;
  hud.showMenu({ mode: 'loading', progress: 0.85, note: '编译着色器…（第一次进图要慢一点）' });
  await nextFrame();
  // 编译期间主线程是空的（等待都在驱动那边），每半秒把秒数写回加载页：卡住的时候玩家能看出还在走
  const compileAt = performance.now();
  const ticker = setInterval(() => {
    const s = Math.round((performance.now() - compileAt) / 1000);
    hud.showMenu({ mode: 'loading', note: `编译着色器… 已 ${s} 秒（第一次进图要慢一点，之后就快了）` });
  }, 500);
  // 撤离演出和登机坪平时是隐藏的，compileAsync 会跳过隐藏对象：先亮出来一起编，编完再收起来。
  // 不先编的话，撤离那一刻直升机第一次出现，主线程要串行编几十个程序，画面会僵住不动
  game.warmExtraction(true);
  await compileAll();
  game.warmExtraction(false);
  clearInterval(ticker);
  hud.showMenu({ mode: 'loading', progress: 0.9, note: '拍反射探针…' });
  await nextFrame();
  sky.bakeProbe(renderer, scene, new THREE.Vector3(0, 2.4, 3));
  hud.showMenu({ mode: 'loading', progress: 0.95, note: '收尾…' });
  await nextFrame();

  if (lite) {
    game.setQuality('low');
  }
  Object.assign(dbg, { mats, sky, level, input, audio, game, settings, lite, player: game.player });
  let last = performance.now(), time = 0, fpsAt = 0;
  // 调试和自动化验收用：不需要指针锁定就能开局、摆机位、模拟按键
  dbg.play = (mode) => { input.fake = true; game.request('start', mode); };
  dbg.view = (x, z, yawDeg = 0, pitchDeg = 0, y = 0) => {
    game.player.position.set(x, y, z);
    game.player.velocity.set(0, 0, 0);
    game.player.yaw = THREE.MathUtils.degToRad(yawDeg);
    game.player.pitch = THREE.MathUtils.degToRad(pitchDeg);
  };
  dbg.god = (on = true) => { game.player.invulnerable = on; };
  // 冻结游戏时间，方便给动画逐帧截图：dbg.freeze(true) 后用 dbg.step(秒) 推进
  dbg.freeze = (on = true) => { game.frozen = on; };
  dbg.step = (t) => { for (let left = t; left > 1e-6; left -= 1 / 120) { game.update(Math.min(1 / 120, left), true); input.endFrame(); } };
  dbg.tap = (code, ms = 60) => { input.press(code); setTimeout(() => input.release(code), ms); };
  // 标签页在后台时 rAF 不跑：手动推进 n 帧（更新 + 渲染），之后截图就是最新画面
  dbg.frame = (n = 1, dt = 1 / 60) => {
    for (let i = 0; i < n; i++) {
      time += dt;
      game.update(dt);
      pipeline.render({ scene, fxScene, camera, dt, beforeMain: (r) => level.ground.update(r, scene, camera, time, pipeline.frame) });
      input.endFrame();
    }
    return { state: game.state, pos: game.player.position.toArray().map((v) => +v.toFixed(2)), hp: Math.round(game.player.health) };
  };
  // 自动走到某点（对准目标按住 W）：验收门洞、楼梯走不走得通。返回 { reached, t, pos }
  dbg.walkTo = (x, z, seconds = 12) => {
    const p = game.player;
    let t = 0, reached = false;
    input.press('KeyW');
    for (; t < seconds; t += 1 / 60) {
      const dx = x - p.position.x, dz = z - p.position.z;
      if (Math.hypot(dx, dz) < 0.35) { reached = true; break; }
      p.yaw = Math.atan2(-dx, -dz);
      p.pitch = 0;
      game.update(1 / 60, true);
      input.endFrame();
    }
    input.release('KeyW');
    return { reached, t: +t.toFixed(2), pos: p.position.toArray().map((v) => +v.toFixed(2)) };
  };
  // 连跑 n 帧并等 GPU 画完，返回每帧毫秒数和这一帧的 draw call、三角形数
  dbg.bench = (n = 60) => {
    const gl = renderer.getContext(), px = new Uint8Array(4), t0 = performance.now();
    dbg.frame(n);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const ms = (performance.now() - t0) / n;
    return { ms: +ms.toFixed(2), calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
  };

  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    // 读数按时间平滑（时间常数约三分之一秒），高刷新率下不会跳得更快
    dbg.fps += (1 / Math.max(dt, 1e-3) - dbg.fps) * (1 - Math.exp(-dt / 0.325));
    if (now - fpsAt > 250) { fpsAt = now; hud.setFps(Math.round(dbg.fps)); }
    game.update(dt);
    dbg.touch?.sync();
    pipeline.render({
      scene, fxScene, camera, dt,
      beforeMain: (r) => level.ground.update(r, scene, camera, time, pipeline.frame),
    });
    input.endFrame();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  // 联机：房间、替身、伤害结算。房间里没人时这些对象都空转，不影响单机
  const lan = new Lan();
  const session = new NetSession({ game, lan });
  game.netSession = session;
  game.net = lan;
  lan.on(() => { if (meta?.visible) meta.refresh(); });

  // 界面：行动地图 / 军械库 / 联机。设置和排行榜还是用原来的 HUD 菜单（那边已经绑好排行榜后端）
  const clock = (sec) => `${Math.floor(Math.max(0, sec) / 60)}:${String(Math.floor(Math.max(0, sec)) % 60).padStart(2, '0')}`;
  const meta = new MetaUI({
    profile, net: lan,
    onStart: (id) => {
      if (lan.state.room && !lan.state.host) return meta.toast('等房主开始');
      meta.clearResult();
      meta.hide();
      if (lan.state.room && lan.state.host) lan.start(id); // 房主开局：房间里的其他人跟着进
      game.startMission(id);
    },
    onSettings: () => { meta.hide(); hud.showMenu({ mode: 'start' }); },
  });
  // 房间里的消息：房主开局 → 所有人进同一场行动；换了地图（码头 ↔ 迷阵）就跟住房主的图重载
  lan.onGame((m) => {
    if (m.t === 'start') {
      meta.clearResult();
      meta.hide();
      game.startMission(m.mission || lan.state.mission);
    }
    if (m.t === 'room' && m.mission) {
      const want = missionById(m.mission);
      if (want.layout !== mission.layout) {
        const q = new URLSearchParams(location.search);
        q.set('mission', want.id);
        location.search = q.toString();
      }
    }
  });
  // 带 ?room=XXXX 进来：自动加入那个房间（房主把链接发出去就能开黑）
  const roomCode = query.get('room');
  if (roomCode) lan.join({ name: settings.get('name') || '指挥官', code: roomCode.trim().toUpperCase() });
  game.onMissionEnd = ({ ok, mission: m, coins, unlocked, stats }) => {
    const acc = stats.shots ? `${Math.round((Math.min(stats.hits, stats.shots) / stats.shots) * 100)}%` : '—';
    meta.result({
      title: ok ? '撤离成功' : '行动失败',
      sub: `${m.code} · ${m.name}${ok ? '' : ' · 小队未能撤离'}`,
      rows: [['肃清区域', `${stats.zones ?? 0} / ${game.missionWaves}`], ['击倒', stats.kills ?? 0], ['命中率', acc], ['用时', clock(stats.time || 0)], ['结算金币', `+${coins}`, true]],
      coins,
      unlocked,
      onAgain: () => { meta.clearResult(); meta.hide(); game.startMission(m.id); },
      onBack: () => { meta.clearResult(); meta.show('missions'); },
    });
  };
  meta.open();
  Object.assign(dbg, { meta, profile, mission, lan, session });
  dbg.ready = true;
  console.info(`[boot] 就绪，用时 ${((performance.now() - t0) / 1000).toFixed(1)} 秒，着色器程序 ${renderer.info.programs.length} 个`);
}

boot().catch((e) => {
  dbg.error = String(e?.stack || e);
  console.error(e);
  // 别让人卡在加载页：游戏本体已经起来了就直接放「开始实战」，没起来就在进度条下面写清楚是哪一步炸的
  if (dbg.game) {
    dbg.ready = true;
    hud.showMenu({ mode: 'start' });
    hud.notice?.('界面没加载起来，可以直接开打（按 F12 看报错）', 6000);
    return;
  }
  hud.showMenu({ mode: 'loading', note: `加载失败：${e?.message || e}` });
});
