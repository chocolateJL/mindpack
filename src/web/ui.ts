export function renderWebUiHtml(): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="/favicon.ico" type="image/x-icon">
<title>MindPack · 个人 AI 经验资产库</title>
<style>
:root{
  --ink:#191a30;--dim:#666d83;--sub:#787e94;--line:#e6e7f0;
  --p:#6750dd;--p2:#5642c5;--tint:#f0edff;--side:234px;
  --shadow:0 2px 5px rgba(32,30,70,.035);
  font:14px/1.55 "Inter","Segoe UI","PingFang SC","Microsoft YaHei",Arial,sans-serif;
  color:var(--ink);background:#fff;
}
*{box-sizing:border-box}
*::-webkit-scrollbar{width:6px;height:6px}
*::-webkit-scrollbar-track{background:transparent}
*::-webkit-scrollbar-thumb{background:#d7d9e8;border-radius:999px}
*::-webkit-scrollbar-thumb:hover{background:#b8bcd4}
body,h1,h2,h3,p{margin:0}
body{min-width:320px;background:#fff;color:var(--ink)}
body:has(dialog[open]){overflow:hidden}
button,select,input,textarea{font:inherit;color:inherit}
button{background:none;border:none;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:0;transition:background .14s,color .14s,border-color .14s}
button:focus-visible,select:focus-visible,input:focus-visible,textarea:focus-visible,summary:focus-visible{outline:3px solid #9585ff;outline-offset:2px}
button:disabled{opacity:.48;cursor:not-allowed}
button svg{pointer-events:none}
.ic{vertical-align:middle;flex:none}
[hidden]{display:none!important}
small,.small{color:var(--sub);font-size:12px}
strong,b{font-weight:600}
h1{font-size:25px;line-height:1.4;letter-spacing:-.4px}
h2{font-size:18px;letter-spacing:-.2px}
h3{font-size:15px;font-weight:600}
.clip{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.mono{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12px}

.btn{font-size:13.5px;font-weight:500;line-height:20px;min-height:36px;white-space:nowrap;border-radius:9px;padding:7px 14px;border:1px solid transparent}
.btn.sm{min-height:30px;padding:4px 10px;font-size:12.5px;border-radius:8px}
.primary{color:#fff;background:var(--p);box-shadow:0 2px 4px #42319818,inset 0 1px 0 #ffffff24}
.primary:hover:not(:disabled){background:var(--p2)}
.secondary,.quiet{background:#fff;border-color:#dedfe9;color:#393d54;box-shadow:var(--shadow)}
.secondary:hover:not(:disabled),.quiet:hover:not(:disabled),.card:hover .quiet{color:var(--p);border-color:#c9c0ff;background:#faf9ff}
.chosen{color:var(--p)!important;background:var(--tint);border-color:#ddd6ff}
.textbtn,.mini{color:var(--dim)}
.textbtn:hover,.mini:hover{background:#f5f5fb;color:var(--ink)}
.mini{border-radius:7px;min-width:30px;height:30px;flex:none}
.danger{background:#fcecef;color:#b12642;border-color:#f8d4dc}
.danger:hover:not(:disabled){background:#f9dce2}

/* SIDEBAR */
aside{width:var(--side);position:fixed;top:0;left:0;bottom:0;background:#f8f9fc;border-right:1px solid var(--line);display:flex;flex-direction:column;z-index:4;padding:0 14px;overflow-y:auto}
.brand{font-size:22px;font-weight:700;letter-spacing:-1px;display:flex;gap:9px;align-items:center;padding:0 8px;min-height:76px;flex:none}
.brand .closeNav,.scrim{display:none}
nav,.projects,.sidebar-end{display:flex;flex-direction:column;gap:4px}
aside button:not(.mini){justify-content:start;text-align:left;color:#51596e;gap:12px;min-height:42px;font-size:14px;font-weight:500;border-radius:9px;padding:0 13px}
aside button:not(.mini):hover{background:#f0f1f8}
nav button.current,nav button.current:hover{background:#ebe8ff;color:#5e44d9;font-weight:600}
nav button b,.tabs b{font-size:12px;font-variant-numeric:tabular-nums;border-radius:7px;min-width:22px;line-height:20px;text-align:center;padding:0 5px}
nav button b{margin-left:auto;color:var(--p);background:#efecff}
nav button.current b{background:#dcd6ff}
.projects{border-top:1px solid var(--line);margin:18px 4px;padding-top:12px;gap:2px}
.tinyhead{display:flex;align-items:center;justify-content:space-between;font-size:12px;line-height:28px;font-weight:500;color:var(--sub);margin:0 0 4px 8px}
.projects button:not(.mini){min-height:36px;padding:0 8px;font-size:13px;gap:10px}
.folder{display:inline-flex}
.folder svg{fill:currentColor;fill-opacity:.22;stroke-width:1.7}
.c0{color:#8070e5}.c1{color:#288acb}.c2{color:#189d87}.c3{color:#c98337}.c4{color:#a05485}.c5{color:#6b70a7}
.sidebar-end{margin-top:auto;padding-bottom:14px}
.sidebar-end .identity{margin-top:8px;border-top:1px solid var(--line);padding:14px 6px 4px!important;border-radius:0!important;gap:10px!important;color:var(--ink)!important;min-height:56px}
.identity small{display:block;font-weight:400;max-width:136px}
.identity>.ic{margin-left:auto;color:var(--sub)}
.avatar{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:#ebe8fd;color:#6a54d9;flex:none}

/* STAGE & HEADER */
.stage{margin-left:var(--side);min-height:100vh}
header{position:sticky;top:0;height:68px;background:#fffffff5;backdrop-filter:blur(10px);display:flex;align-items:center;padding:0 clamp(20px,3vw,52px);gap:13px;border-bottom:1px solid var(--line);z-index:2}
header>.mini{margin-left:-6px}
header strong{font-size:16.5px;white-space:nowrap}
.divider{height:17px;width:1px;background:var(--line);margin-left:-2px}
.crumb{display:flex;align-items:center;gap:6px;min-width:0;color:var(--dim);font-size:13.5px}
.globalSearch,.query{display:flex;gap:9px;align-items:center;justify-content:start;border-radius:9px;color:#81859a;background:#f6f7fa;border:1px solid #edeef4;font-size:13px;height:38px;padding:0 11px}
.globalSearch{margin-left:auto;width:clamp(190px,20vw,280px);flex:none}
.globalSearch:hover{background:#f2f1fa;border-color:#dcd7f8}
kbd{margin-left:auto;background:#fff;border:1px solid #e3e4ec;border-radius:5px;font:11px/18px "Segoe UI",sans-serif;padding:0 5px;color:var(--dim)}

main{max-width:1220px;padding:28px clamp(20px,3vw,52px) 68px;margin:0 auto}

/* HERO */
.hero{position:relative;isolation:isolate;overflow:hidden;background:radial-gradient(ellipse at 80% 62%,#dcd6ff 1%,transparent 48%),linear-gradient(107deg,#f3f1ff 4%,#ece9ff 47%,#e5ebff 100%);border-radius:18px;box-shadow:inset 0 0 0 1px #948ae31a}
.hero-copy{padding:26px 32px 28px;position:relative;z-index:1;max-width:640px}
.art{position:absolute;right:0;top:50%;height:auto;width:50%;transform:translateY(-50%);max-height:114%;pointer-events:none}
.eyebrow{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:500;color:#595574;flex-wrap:wrap}
i.dot{display:inline-block;vertical-align:middle;width:3px;height:3px;border-radius:50%;background:currentColor;opacity:.55}
.hero h1{margin:9px 0 4px;font-size:clamp(24px,2.1vw,30px);font-weight:650;line-height:1.38;letter-spacing:-.5px;color:#242043}
.hero em{font-style:normal;color:var(--p);font-size:1.08em;font-weight:700;margin:0 2px}
.hero p,.intro p{font-size:14px;color:#686883}
.hero-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}

/* TOOLBAR, TABS & CARDS */
.toolbar,.filters,.tabs,.titleline,.headtag,.meta,.meta>span,.sort,.select,.intro,.sourceTitle,.buttonRow,.feedback,.dhead,.dfoot,.note,.row{display:flex;align-items:center}
.row{gap:8px;flex-wrap:wrap}
.toolbar{margin-top:20px;justify-content:space-between;gap:12px;border-bottom:1px solid var(--line);margin-bottom:16px;flex-wrap:wrap}
.tabs{gap:24px;overflow-x:auto;overflow-y:hidden}
.tabs button{height:48px;position:relative;font-size:14.5px;color:var(--dim);gap:7px;white-space:nowrap}
.tabs button.selected{font-weight:600;color:var(--p)}
.tabs button.selected:after{position:absolute;bottom:0;height:3px;content:'';background:var(--p);border-radius:3px;left:0;right:0}
.tabs button:hover,.sort:hover,.select:hover{color:var(--p)}
.tabs b{background:var(--tint);color:var(--p)}
.filters{gap:16px;flex-wrap:wrap}
.select,.sort{font-size:13px;color:#63677e;position:relative;gap:6px;height:34px}
.select select{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;color:var(--ink)}

#items{display:grid;gap:12px}
.card{border-radius:14px;border:1px solid var(--line);display:flex;align-items:center;gap:6px;background:#fff;box-shadow:var(--shadow);transition:border-color .16s,box-shadow .16s}
.card:hover,.sessionrow:hover,.box:focus-within{border-color:#cbc4f7;box-shadow:0 4px 12px #4f43980c}
.cardbody{display:flex;flex:1;min-width:0;align-items:flex-start;justify-content:start;gap:16px;text-align:left;padding:19px 0 18px 20px;border-radius:14px}
.desc{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}
.tile,.file,.sourceLogo{display:grid;place-items:center;width:42px;height:42px;flex:none;border-radius:12px}
.purple{color:#7452d4;background:#f0ebff}.blue{color:#3878d7;background:#eaf3ff}.orange{color:#d67932;background:#fff1e4}.teal{color:#148a76;background:#e4f7f1}.amber{color:#a36d12;background:#fff6d7}.red{color:#b12642;background:#fcecef}
.titleline{gap:9px;flex-wrap:wrap}
.titleline strong{font-size:16px;line-height:1.45;letter-spacing:-.1px;overflow-wrap:anywhere}
.tag{font-size:11.5px;line-height:20px;border-radius:6px;padding:1px 7px;white-space:nowrap;font-weight:500}
.summary{font-size:13.5px;color:#646a7f;line-height:1.65;overflow-wrap:anywhere}
.meta{font-size:12px;color:var(--sub);gap:10px;flex-wrap:wrap;margin-top:3px}
.meta>span{gap:4px;min-width:0}
.cardActions{padding:0 20px 0 14px;display:flex;gap:6px;align-items:center}
.quiet{padding:6px 11px;font-size:13px;gap:4px;min-height:34px;color:#555972;border-radius:8px;box-shadow:none}
.empty{text-align:center;color:var(--sub);padding:64px 12px;background:#fafafd;border:1px dashed var(--line);border-radius:14px}
.empty h3{color:var(--dim);margin:12px 0;font-weight:500}

/* INTRO, BOXES & SESSION ROWS */
.intro{justify-content:space-between;gap:12px;flex-wrap:wrap;margin:2px 0 22px}
.intro p,.box p{margin-top:6px}
.kicker{font-size:12.5px;color:var(--dim);margin-bottom:6px}
.total{font-size:18px;color:var(--p);margin-left:4px}
.query{width:min(380px,100%);background:#fff;border-color:#dfe0eb;color:var(--dim)}
.query input{min-width:0;flex:1;outline:none;background:none;border:0;color:var(--ink)}
.query:focus-within{border-color:#a68ffc;box-shadow:0 0 0 3px var(--tint)}
.box{border:1px solid var(--line);border-radius:14px;padding:22px 24px;margin-bottom:16px;background:#fff;box-shadow:var(--shadow)}
.sourceTitle{gap:15px;flex-wrap:wrap}
.sourceTitle .right{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap}
.sourceTitle p{font-size:13px;margin-top:2px;color:var(--dim)}
.file,.sourceLogo{color:var(--p);background:var(--tint)}
.buttonRow,.feedback{gap:10px;flex-wrap:wrap}
.buttonRow{margin-top:14px}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}

.sessionrow{border:1px solid var(--line);border-radius:12px;padding:14px 18px;gap:12px;display:flex;align-items:center;background:#fff;transition:border-color .15s}
.sessionrow input[type="checkbox"]{width:16px;height:16px;accent-color:var(--p);cursor:pointer;flex:none}

/* PROGRESS BAR */
.progressTrack{height:8px;background:#efeff6;border-radius:999px;overflow:hidden;margin:8px 0}
.progressFill{height:100%;background:linear-gradient(90deg,#7c66f0,var(--p));width:0%;transition:width .25s}

/* SLIDE-OVER SHEET & MODALS */
dialog{padding:0;border:0;color:var(--ink);max-height:100dvh;max-width:100vw;box-shadow:0 20px 60px #1a15332b;background:#fff}
dialog::backdrop{background:#1717354d;backdrop-filter:blur(2px)}
#sheet{width:min(680px,100vw);height:100dvh;inset:0 0 0 auto;margin:0;overflow:hidden}
#sheet[open]{animation:enter .15s ease-out}
@keyframes enter{from{transform:translateX(20px);opacity:.75}}
.sheetframe{height:100%;display:grid;grid-template-rows:auto 1fr auto}
.dhead,.dfoot{padding:15px 24px;gap:10px}
.dhead{border-bottom:1px solid var(--line);font-size:16px}
.dhead .mini:last-child{margin-left:auto}
.dscroll{min-height:0;min-width:0;overflow-y:auto;padding:24px 28px 34px;overflow-wrap:anywhere}
.dscroll h1{margin:10px 0 12px;font-size:21px;line-height:1.45}
.dscroll h3,.modalbody h3{margin:18px 0 8px}
.dscroll h3:first-child,.modalbody h3:first-child{margin-top:0}
.dfoot{justify-content:flex-end;border-top:1px solid var(--line);padding-block:14px;flex-wrap:wrap;background:#fafafd}
.dfoot>.left-slot{margin-right:auto;display:flex;gap:8px;align-items:center}
.wide{border-bottom:1px solid var(--line);margin:12px 0 18px}
.wide button{font-size:13.5px;height:42px}

.headtag{font-size:12.5px;color:var(--dim);gap:9px;flex-wrap:wrap}
.headtag span:not(.tag){display:inline-flex;align-items:center;gap:5px}
.evid{color:#13816a}.caution{color:#a76410}
.insight,.note,.err{background:#f5f3ff;border-radius:11px;line-height:1.72;font-size:13.5px;padding:14px 16px;color:#4a4866}
.insight h3{display:flex;align-items:center;color:var(--p);gap:7px;font-size:14px;margin:0 0 6px}
.note{gap:10px;align-items:flex-start;background:#f6f7fb;margin-top:14px;padding:12px 14px;font-size:13px;color:#4d5268}
.note svg{color:var(--p);margin-top:2px;flex:none}
.note.warn,.err{background:#fff4e8;color:#975318;border:1px solid #f7dec2}
.note.warn svg{color:#c9731c}
.help{font-size:13px;color:var(--dim);line-height:1.7}
.proof{margin-top:12px;border:1px solid var(--line);border-radius:12px;padding:15px 17px;background:#fff}
.redline-card{margin-top:12px;border:1px solid var(--line);border-radius:12px;padding:15px 17px;background:#fafafe;display:flex;flex-direction:column;gap:7px;font-size:13.5px}
.rl-bad{color:#b12642;font-weight:600}.rl-mid{color:#a76410;font-weight:600}.rl-good{color:#13816a;font-weight:600}

pre.codebox{margin:10px 0 0;padding:14px 16px;border-radius:11px;background:#f7f8fc;border:1px solid var(--line);font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12.5px;line-height:1.65;white-space:pre-wrap;word-break:break-word;overflow:auto;color:#262942}
.readbox{padding:16px 18px;border-radius:12px;background:#fafafd;border:1px solid var(--line);white-space:pre-wrap;line-height:1.8;font-size:13.5px;color:#2c3048;overflow-wrap:anywhere}
mark.hl{background:#fff0c2;color:#7a4300;border:1px solid #f2c96b;border-radius:4px;padding:0 4px;font-weight:600}

.field{display:block;font-weight:500;margin:14px 0 8px;font-size:13.5px}
.field input,.field textarea,.field select{display:block;border:1px solid #dcdde7;border-radius:9px;padding:9px 12px;background:#fff;width:100%;margin-top:5px;font-weight:400;resize:vertical}
.field input:focus,.field textarea:focus,.field select:focus{border-color:var(--p);box-shadow:0 0 0 3px var(--tint);outline:none}
.field textarea{line-height:1.65}
.agree{display:flex;gap:8px;padding-top:10px;font-size:13px;align-items:center;cursor:pointer}
.agree input{width:15px;height:15px;accent-color:var(--p)}

#modal{width:min(580px,94vw);border-radius:16px;max-height:90dvh;overflow:hidden}
#modal.wide-modal{width:min(980px,95vw)}
.modalframe{display:grid;grid-template-rows:auto 1fr auto;max-height:90dvh}
.modalbody{padding:20px 24px;overflow-y:auto;overflow-wrap:anywhere}
.choice{display:flex;text-align:left;justify-content:start;gap:12px;width:100%;border-radius:10px;padding:11px 12px;border:1px solid var(--line);margin-top:8px;background:#fff}
.choice:hover{background:#f6f5ff;border-color:#dbd8ff}
.choice span{flex:1;min-width:0}
.choice small{display:block;margin-top:2px}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;background:#f7f8fc;padding:14px;margin:14px 0;border-radius:12px;border:1px solid var(--line);text-align:center}
.stats strong{display:block;font-size:21px;color:var(--p);margin-bottom:2px}
details{margin-top:14px;font-size:13px;color:var(--dim)}
summary{cursor:pointer;font-weight:500}

#notice{position:fixed;bottom:22px;left:50%;transform:translateX(-50%);z-index:99;color:#fff;background:#242342;border-radius:11px;box-shadow:0 6px 24px #1d1a3a30;font-size:13.5px;padding:11px 18px;pointer-events:none;opacity:0;transition:opacity .2s;display:flex;align-items:center;gap:8px;max-width:90%;width:max-content}
#notice.on{opacity:1}

@media(min-width:861px){.folded aside{display:none}.folded .stage{margin-left:0}}
@media(max-width:900px){.grid2,.grid3{grid-template-columns:1fr}}
@media(max-width:860px){
  aside{display:none}.stage{margin-left:0}.open-nav aside{display:flex}
  .brand .closeNav{display:inline-flex;margin-left:auto}
  .open-nav .scrim{display:block;position:fixed;inset:0;background:#18163355;z-index:3}
  header{height:60px}.globalSearch{width:170px}
}
@media(max-width:640px){
  .globalSearch span,kbd,.divider{display:none}.globalSearch{width:36px;justify-content:center;padding:0}
  .art{opacity:.25;width:65%}.cardActions{display:none}
}
</style>
</head>
<body>
<div id="app"></div>
<dialog id="sheet" aria-labelledby="sheetTitle"></dialog>
<dialog id="modal" aria-labelledby="modalTitle"></dialog>
<div id="notice" role="status"></div>

<template id="art"><svg class="art" viewBox="0 0 560 230" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
 <defs>
  <linearGradient id="pl" x1="0%" y1="30%" x2="98%" y2="64%"><stop stop-color="#fbfdff"/><stop offset=".42" stop-color="#d5d4ff"/><stop offset=".68" stop-color="#c4c1ff"/><stop offset="1" stop-color="#efeaff"/></linearGradient>
  <linearGradient id="edge"><stop stop-color="#918deb"/><stop offset=".05" stop-color="#aeacff"/><stop offset=".43" stop-color="#8471f8"/><stop offset=".52" stop-color="#c8c6ff"/><stop offset=".75" stop-color="#9f94ff"/><stop offset="1" stop-color="#7778dc"/></linearGradient>
  <linearGradient id="purple" x1="0%" y1="10%" x2="92%" y2="85%"><stop stop-color="#b9d3ff"/><stop offset=".35" stop-color="#9a92ff"/><stop offset=".72" stop-color="#7964f8"/><stop offset="1" stop-color="#5c44d9"/></linearGradient>
  <linearGradient id="darkedge"><stop stop-color="#5841d9"/><stop offset=".02" stop-color="#6953ee"/><stop offset=".44" stop-color="#4c36ba"/><stop offset=".51" stop-color="#907fff"/><stop offset=".6" stop-color="#6046e1"/><stop offset="1" stop-color="#3d34bd"/></linearGradient>
  <linearGradient id="paper" x1="30%" y1="0%" x2="60%" y2="100%"><stop stop-color="white"/><stop offset="1" stop-color="#e9e9ff"/></linearGradient>
  <linearGradient id="star" x2=".85" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#e9ecff"/></linearGradient>
  <filter id="cast" x="-50%" y="-100%" width="200%" height="310%"><feGaussianBlur stdDeviation="12"/></filter>
  <filter id="blur8" x="-50%" y="-100%" width="200%" height="310%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="papshadow" x="-90%" y="-60%" width="300%" height="290%"><feDropShadow dx="0" dy="8" stdDeviation="7" flood-color="#6855ce" flood-opacity=".19"/></filter>
  <path id="plate" d="M-88-10 -17-44Q0-52 17-44L88-10Q106 0 88 10L17 44Q0 52-17 44L-88 10Q-106 0-88-10Z"/>
  <path id="side" d="M-97 0V10Q-97 16-88 20L-17 54Q0 62 17 54L88 20Q97 16 97 10V0Z"/>
  <g id="base"><use href="#side" fill="url(#edge)" stroke="#f1efff"/><use href="#plate" fill="url(#pl)" stroke="#ffffff" stroke-width="1.6"/><use href="#plate" transform="scale(.88)" stroke="#9e98ed" opacity=".65"/><use href="#plate" transform="translate(0 -4) scale(.86)" fill="#7960eb" opacity=".42" filter="url(#blur8)"/></g>
  <path id="ray" d="M0-10Q1.3-1.1 9 0Q1.3 1.1 0 10Q-1.3 1.1-9 0Q-1.3-1.1 0-10Z"/>
  <pattern id="grid" width="19" height="19" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r=".85" fill="#8880de" opacity=".38"/></pattern>
  <radialGradient id="dotsFade"><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>
  <mask id="gmask"><ellipse cx="315" cy="118" rx="280" ry="160" fill="url(#dotsFade)"/></mask>
 </defs>
 <rect width="560" height="230" fill="url(#grid)" mask="url(#gmask)"/>
 <g transform="rotate(-11 302 121)">
  <ellipse cx="302" cy="121" rx="225" ry="60" stroke="#fff" stroke-width="1.3" opacity=".9"/>
  <ellipse cx="302" cy="121" rx="293" ry="85" stroke="#b4adfe" stroke-dasharray="3,5" opacity=".55"/>
  <ellipse cx="302" cy="121" rx="178" ry="48" stroke="#b4a9ff" stroke-width="1.2" stroke-dasharray="3 5"/>
  <circle cx="77" cy="121" r="4.6" fill="#b4a8ff" stroke="#fff" stroke-width="1.5"/>
  <circle cx="517" cy="103" r="4.6" fill="#8572f5" stroke="#fff" stroke-width="1.5"/>
 </g>
 <path d="M145 120 145 156Q145 161 152 163L240 190M448 121V145Q448 150 442 152L355 182" stroke="#a198f2" stroke-dasharray="3 4"/>
 <g transform="translate(293 146)">
  <ellipse cy="30" rx="86" ry="34" fill="#6c4ce5" opacity=".28" filter="url(#cast)"/>
  <use href="#base"/><use href="#base" y="-33"/>
  <g transform="translate(0 -66)">
   <use href="#side" fill="url(#darkedge)" stroke="#aaa5fa" stroke-width=".7"/>
   <use href="#plate" fill="url(#purple)" stroke="#e8e5ff" stroke-width="1.4"/>
   <use href="#plate" transform="scale(.94)" stroke="white" opacity=".26"/>
   <g transform="translate(-2 0) scale(1.34 .95)" fill="url(#star)">
    <path d="M-3-29Q0-29 1-24C5-8 9-6 22-3Q29 0 22 3C8 6 5 9 1 24Q-1 31-4 24C-8 9-12 6-25 3Q-33 0-25-3C-12-6-8-9-5-24Q-4-29-3-29Z"/>
    <path d="M19-28Q20-31 21-28L23-22 29-20Q32-19 29-18L23-16 21-10Q20-7 19-10L17-16 11-18Q8-19 11-20L17-22Z"/>
   </g>
  </g>
 </g>
 <g transform="translate(112 64) rotate(-12 29 28) skewY(6)" filter="url(#papshadow)">
  <rect x="-3" y="2" width="58" height="52" rx="11" fill="#aea3f8"/><rect width="58" height="52" rx="11" fill="url(#paper)" stroke="#fff" stroke-width="1.6"/>
  <path d="m20 19-8 7 8 7m18-14 8 7-8 7m-12 3 6-20" stroke="#8877ef" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round"/>
 </g>
 <g transform="translate(426 60) rotate(13 25 31) skewY(-6)" filter="url(#papshadow)">
  <path d="M2 10Q2 2 10 2H37L53 18V58Q53 66 45 66H10Q2 66 2 58Z" fill="#b4acf4"/>
  <path d="M0 8Q0 0 8 0H35L51 16V56Q51 64 43 64H8Q0 64 0 56Z" fill="url(#paper)" stroke="#fff" stroke-width="1.5"/>
  <path d="M35 0V10Q35 16 41 16H51" fill="#c3bffa"/>
  <path d="M12 19h11m-11 10h26m-26 9h26m-26 9h14" stroke="#a098fb" stroke-width="3.8" stroke-linecap="round"/>
 </g>
 <use href="#ray" transform="translate(193 46) scale(.9)" fill="#8478ff"/>
 <use href="#ray" transform="translate(405 144) scale(1.33)" fill="#fff"/>
 <use href="#ray" transform="translate(180 145) scale(.66)" fill="#998dfd"/>
 <use href="#ray" transform="translate(389 42) scale(.7)" fill="#fff"/>
</svg></template>

<script>
"use strict";
const ICONS={
  Sparkles:[["path",{d:"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"}],["path",{d:"M20 2v4"}],["path",{d:"M22 4h-4"}],["circle",{cx:"4",cy:"20",r:"2"}]],
  BookOpen:[["path",{d:"M12 7v14"}],["path",{d:"M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"}]],
  MessagesSquare:[["path",{d:"M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"}],["path",{d:"M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1"}]],
  Database:[["ellipse",{cx:"12",cy:"5",rx:"9",ry:"3"}],["path",{d:"M3 5V19A9 3 0 0 0 21 19V5"}],["path",{d:"M3 12A9 3 0 0 0 21 12"}]],
  Settings:[["path",{d:"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"}],["circle",{cx:"12",cy:"12",r:"3"}]],
  Folder:[["path",{d:"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"}]],
  FolderOpen:[["path",{d:"m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"}]],
  PanelLeft:[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2"}],["path",{d:"M9 3v18"}]],
  Search:[["path",{d:"m21 21-4.34-4.34"}],["circle",{cx:"11",cy:"11",r:"8"}]],
  ScanSearch:[["path",{d:"M3 7V5a2 2 0 0 1 2-2h2"}],["path",{d:"M17 3h2a2 2 0 0 1 2 2v2"}],["path",{d:"M21 17v2a2 2 0 0 1-2 2h-2"}],["path",{d:"M7 21H5a2 2 0 0 1-2-2v-2"}],["circle",{cx:"12",cy:"12",r:"3"}],["path",{d:"m16 16-1.9-1.9"}]],
  Upload:[["path",{d:"M12 3v12"}],["path",{d:"m17 8-5-5-5 5"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}]],
  Download:[["path",{d:"M12 15V3"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}],["path",{d:"m7 10 5 5 5-5"}]],
  ArrowRight:[["path",{d:"M5 12h14"}],["path",{d:"m12 5 7 7-7 7"}]],
  ArrowLeft:[["path",{d:"m12 19-7-7 7-7"}],["path",{d:"M19 12H5"}]],
  ArrowUpRight:[["path",{d:"M7 7h10v10"}],["path",{d:"M7 17 17 7"}]],
  ArrowUpDown:[["path",{d:"m21 16-4 4-4-4"}],["path",{d:"M17 20V4"}],["path",{d:"m3 8 4-4 4 4"}],["path",{d:"M7 4v16"}]],
  ChevronRight:[["path",{d:"m9 18 6-6-6-6"}]],
  ChevronDown:[["path",{d:"m6 9 6 6 6-6"}]],
  ChevronsUpDown:[["path",{d:"m7 15 5 5 5-5"}],["path",{d:"m7 9 5-5 5 5"}]],
  ListFilter:[["path",{d:"M2 5h20"}],["path",{d:"M6 12h12"}],["path",{d:"M9 19h6"}]],
  ListChecks:[["path",{d:"M13 5h8"}],["path",{d:"M13 12h8"}],["path",{d:"M13 19h8"}],["path",{d:"m3 17 2 2 4-4"}],["path",{d:"m3 7 2 2 4-4"}]],
  Bug:[["path",{d:"M12 20v-9"}],["path",{d:"M14 7a4 4 0 0 1 4 4v3a6 6 0 0 1-12 0v-3a4 4 0 0 1 4-4z"}],["path",{d:"M14.12 3.88 16 2"}],["path",{d:"M21 21a4 4 0 0 0-3.81-4"}],["path",{d:"M21 5a4 4 0 0 1-3.55 3.97"}],["path",{d:"M22 13h-4"}],["path",{d:"M3 21a4 4 0 0 1 3.81-4"}],["path",{d:"M3 5a4 4 0 0 0 3.55 3.97"}],["path",{d:"M6 13H2"}],["path",{d:"m8 2 1.88 1.88"}],["path",{d:"M9 7.13V6a3 3 0 1 1 6 0v1.13"}]],
  Layers:[["path",{d:"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"}],["path",{d:"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"}],["path",{d:"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"}]],
  ShieldCheck:[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"}],["path",{d:"m9 12 2 2 4-4"}]],
  ShieldAlert:[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"}],["path",{d:"M12 8v4"}],["path",{d:"M12 16h.01"}]],
  CircleCheck:[["circle",{cx:"12",cy:"12",r:"10"}],["path",{d:"m9 12 2 2 4-4"}]],
  Check:[["path",{d:"M20 6 9 17l-5-5"}]],
  X:[["path",{d:"M18 6 6 18"}],["path",{d:"m6 6 12 12"}]],
  Copy:[["rect",{width:"14",height:"14",x:"8",y:"8",rx:"2",ry:"2"}],["path",{d:"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"}]],
  PenLine:[["path",{d:"M13 21h8"}],["path",{d:"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"}]],
  Undo2:[["path",{d:"M9 14 4 9l5-5"}],["path",{d:"M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"}]],
  BookmarkPlus:[["path",{d:"M12 7v6"}],["path",{d:"M15 10H9"}],["path",{d:"M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z"}]],
  Laptop:[["path",{d:"M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z"}],["path",{d:"M20.054 15.987H3.946"}]],
  Inbox:[["polyline",{points:"22 12 16 12 14 15 10 15 8 12 2 12"}],["path",{d:"M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"}]],
  Info:[["circle",{cx:"12",cy:"12",r:"10"}],["path",{d:"M12 16v-4"}],["path",{d:"M12 8h.01"}]],
  Eye:[["path",{d:"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"}],["circle",{cx:"12",cy:"12",r:"3"}]],
  FileCode:[["path",{d:"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"}],["path",{d:"M14 2v5a1 1 0 0 0 1 1h5"}],["path",{d:"M10 12.5 8 15l2 2.5"}],["path",{d:"m14 12.5 2 2.5-2 2.5"}]],
  Package:[["path",{d:"M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"}],["path",{d:"M12 22V12"}],["polyline",{points:"3.29 7 12 12 20.71 7"}]],
  Zap:[["path",{d:"M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"}]],
  RefreshCw:[["path",{d:"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"}],["path",{d:"M21 3v5h-5"}],["path",{d:"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"}],["path",{d:"M8 16H3v5"}]],
  Lock:[["rect",{width:"18",height:"11",x:"3",y:"11",rx:"2",ry:"2"}],["path",{d:"M7 11V7a5 5 0 0 1 10 0v4"}]],
};

const $=s=>document.querySelector(s);
const app=$('#app'), sheet=$('#sheet'), modal=$('#modal');
const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const icon=(k,n=17)=>{
  const spec=ICONS[k]||ICONS.Info;
  return '<svg class="ic" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+spec.map(([t,a])=>'<'+t+' '+Object.entries(a).map(([x,v])=>x+'="'+v+'"').join(' ')+'/>').join('')+'</svg>';
};
const logoSvg='<svg viewBox="0 0 36 36" width="33" height="33" fill="none" aria-hidden="true"><defs><linearGradient id="mp" x2="0.83" y2="1"><stop stop-color="#a498ff"/><stop offset=".55" stop-color="#745af7"/><stop offset="1" stop-color="#4a32c6"/></linearGradient></defs><path d="M1 24 16 16q2-1 4 0l15 8v2L20 34q-2 1-4 0L1 26Z" fill="#5e43da"/><path d="M1 17 16 9q2-1 4 0l15 8v2L20 27q-2 1-4 0L1 19Z" stroke="#fafaff" stroke-width="2.4" fill="#907fff"/><path d="M1 10 16 2q2-1 4 0l15 8v2L20 20q-2 1-4 0L1 12Z" stroke="#fafaff" stroke-width="2" fill="url(#mp)"/><path d="M18 6q.5 4 7 5-6.5.5-7 5-1-4.5-7-5 6-1 7-5Z" fill="white"/></svg>';
const sourceIcon='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#dd734c" stroke-width="2.15" stroke-linecap="round" aria-hidden="true">'+Array.from({length:12},(_,i)=>'<path d="M12 12L12 '+(1+(i%3)*.8)+'" transform="rotate('+(i*30)+' 12 12)"/>').join('')+'</svg>';

const TYPE_META={
  troubleshooting:{label:'排错经验',ic:'Bug',color:'orange'},
  decision:{label:'技术决策',ic:'Layers',color:'blue'},
  playbook:{label:'实战手册',ic:'BookOpen',color:'purple'},
  workflow:{label:'工作流程',ic:'ListChecks',color:'teal'},
};
const NAVS={
  discover:['Sparkles','发现'],
  library:['BookOpen','经验库'],
  sessions:['MessagesSquare','会话与提炼'],
  connect:['Database','连接与外发'],
};

const S={
  page:'discover',
  discoverTab:'pending', // pending | approved | rejected
  libTab:'units',        // units | topics
  tagFilter:'',
  typeFilter:'',
  onlyFlagged:false,
  order:'newest',
  query:'',
  config:null,
  maskedKey:'',
  hasApiKey:false,
  presets:{},
  mcpEntryPath:'',
  discoveredSources:[],
  units:[],
  manifest:null,
  inbox:null,
  topics:{handbooks:[],suggestions:[]},
  mcp:{tools:[],usage:[]},
  scannedItems:[],
  scanPath:'',
  gitRepo:'',
  activeJob:null,
  pollTimer:null,
  sheetUnit:null,
  sheetTab:'detail',     // detail | skill | redlines | files | edit | handoff
  sheetFileName:'experience.md',
  sheetFilesCache:null,
  sheetSharePreview:false,
  checkup:null,
  dirTarget:'settings',
  dirParent:null,
  noticeTimer:null,
};

async function api(url, opts={}){
  const res=await fetch(url,{
    headers:{'Content-Type':'application/json'},
    ...opts,
    body:opts.body?JSON.stringify(opts.body):undefined,
  });
  const data=await res.json();
  if(!res.ok) throw new Error(data.error||('HTTP '+res.status));
  return data;
}

function notify(msg){
  const n=$('#notice');
  (modal.open?modal:sheet.open?sheet:document.body).append(n);
  n.innerHTML=icon('Info',16)+esc(msg);
  n.classList.add('on');
  clearTimeout(S.noticeTimer);
  S.noticeTimer=setTimeout(()=>n.classList.remove('on'),3200);
}
function clearToast(d){const n=$('#notice');if(n&&d.contains(n)){n.classList.remove('on');document.body.append(n);}}
function shortDate(d){return d?d.slice(0,10).replaceAll('-','.'):'';}
function safeFile(s){return String(s||'mindpack').replace(/[\\\\/:*?"<>|\\u0000-\\u001F]/g,'_').slice(0,65);}
function saveText(filename,text){
  const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download=filename;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),3000);
}
function topTags(){
  const freq=new Map();
  for(const u of S.units){
    for(const t of (u.public_preview?.tags||[])){
      const k=String(t).trim();
      if(!k||k==='dry-run'||k==='claude_code')continue;
      freq.set(k,(freq.get(k)||0)+1);
    }
  }
  return [...freq.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k])=>k);
}
function flaggedMap(){
  const m=new Map();
  for(const f of (S.inbox?.flaggedPending||[])) m.set(f.unit.unit_id,f.flags);
  return m;
}
function typeBadge(t){
  const info=TYPE_META[t]||{label:t,ic:'Sparkles',color:'teal'};
  return '<span class="tag '+info.color+'">'+esc(info.label)+'</span>';
}
function typeTile(t){
  const info=TYPE_META[t]||{label:t,ic:'Sparkles',color:'teal'};
  return '<span class="tile '+info.color+'">'+icon(info.ic,21)+'</span>';
}

async function refreshAll(){
  const [cfg, vault, inbox, topics, mcp, disc]=await Promise.all([
    api('/api/config'),
    api('/api/vault'),
    api('/api/inbox'),
    api('/api/topics'),
    api('/api/mcp/tools'),
    api('/api/discover'),
  ]);
  S.config=cfg.config;
  S.maskedKey=cfg.maskedKey||'';
  S.hasApiKey=cfg.hasApiKey;
  S.presets=cfg.presets;
  S.mcpEntryPath=cfg.mcpEntryPath;
  S.units=vault.units||[];
  S.manifest=vault.manifest;
  S.inbox=inbox;
  S.topics=topics;
  S.mcp=mcp;
  S.discoveredSources=disc.sources||[];
  if(!S.scanPath && S.discoveredSources[0]) S.scanPath=S.discoveredSources[0].path;
  if(S.discoverTab==='pending' && S.units.length>0 && !S.units.some(u=>u.review_status==='pending')){
    S.discoverTab='approved';
  }
  render();
}

function sidebarHtml(){
  const pendingCount=S.units.filter(u=>u.review_status==='pending').length;
  const enabledMcp=(S.mcp.tools||[]).filter(t=>t.enabled).length;
  const tags=topTags();
  const vaultName=(S.config?.vaultDir||'').split(/[\\\\/]/).filter(Boolean).pop()||'vault';
  return '<aside>'
    +'<div class="brand">'+logoSvg+'MindPack <button class="mini closeNav" data-a="collapse" aria-label="关闭导航">'+icon('X')+'</button></div>'
    +'<nav>'
      +Object.entries(NAVS).map(([k,[ic,label]])=>{
        let badge='';
        if(k==='discover'&&pendingCount>0) badge='<b>'+pendingCount+'</b>';
        else if(k==='library') badge='<b>'+S.units.length+'</b>';
        else if(k==='connect'&&enabledMcp>0) badge='<b>'+enabledMcp+'</b>';
        return '<button class="'+(S.page===k?'current':'')+'" data-a="go" data-v="'+k+'">'+icon(ic,18)+label+badge+'</button>';
      }).join('')
    +'</nav>'
    +'<div class="projects">'
      +'<div class="tinyhead">常用主题'+(S.tagFilter?'<button class="mini" data-a="clearTag" title="取消筛选">'+icon('X',14)+'</button>':'')+'</div>'
      +(tags.length?tags.map((tg,i)=>'<button class="'+(S.tagFilter===tg?'chosen':'')+'" data-a="tag" data-v="'+esc(tg)+'"><span class="folder c'+(i%6)+'">'+icon('Folder',17)+'</span><span class="clip">'+esc(tg)+'</span></button>').join(''):'<small style="padding:0 8px">提炼后自动归类</small>')
    +'</div>'
    +'<div class="sidebar-end">'
      +'<button data-a="openSettings">'+icon('Settings',18)+'模型与隐私设置</button>'
      +'<button class="identity" data-a="openVaultMgr" title="'+esc(S.config?.vaultDir||'')+'">'
        +'<span class="avatar">'+icon('Laptop',19)+'</span>'
        +'<span class="clip"><strong>'+esc(vaultName)+'</strong><small class="clip">'+esc(S.config?.vaultDir||'')+'</small></span>'
        +icon('ChevronsUpDown',15)
      +'</button>'
    +'</div>'
  +'</aside><button class="scrim" data-a="collapse" aria-label="关闭导航"></button>';
}

function headerHtml(){
  return '<header>'
    +'<button class="mini" data-a="collapse" title="切换导航">'+icon('PanelLeft')+'</button>'
    +'<span class="divider"></span>'
    +'<strong>'+NAVS[S.page][1]+'</strong>'
    +(S.tagFilter?'<div class="crumb">'+icon('ChevronRight',15)+'<span class="clip">'+esc(S.tagFilter)+'</span><button class="mini" data-a="clearTag" title="取消筛选">'+icon('X',14)+'</button></div>':'')
    +'<button class="globalSearch" data-a="search" aria-label="全局搜索">'+icon('Search',16)+'<span>搜索经验、报错、红线…</span><kbd>Ctrl K</kbd></button>'
    +'<button class="btn secondary sm" data-a="openCheckup">'+icon('ScanSearch',15)+'<span>资产体检</span></button>'
    +'<button class="btn primary sm" data-a="go" data-v="sessions">'+icon('Upload',15)+'<span>扫描提炼</span></button>'
  +'</header>';
}

function filteredUnits(statusFilter){
  const fMap=flaggedMap();
  const q=S.query.trim().toLowerCase();
  return S.units
    .filter(u=>{
      if(statusFilter && u.review_status!==statusFilter) return false;
      if(S.tagFilter && !(u.public_preview?.tags||[]).includes(S.tagFilter)) return false;
      if(S.typeFilter && u.type!==S.typeFilter) return false;
      if(S.onlyFlagged && !fMap.has(u.unit_id)) return false;
      if(q){
        const hay=(u.title+' '+(u.public_preview?.summary||'')+' '+(u.public_preview?.tags||[]).join(' ')).toLowerCase();
        if(!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a,b)=>(S.order==='newest'?-1:1)*a.created_at.localeCompare(b.created_at));
}

function renderCard(u){
  const fMap=flaggedMap();
  const flags=fMap.get(u.unit_id)||[];
  const kept=u.review_status==='approved';
  const ignored=u.review_status==='rejected';
  const actionBtn=kept
    ?'<button class="btn secondary sm" data-a="handoff" data-v="'+esc(u.unit_id)+'">'+icon('ArrowUpRight',15)+'带到新任务</button>'
    :ignored
      ?'<button class="btn secondary sm" data-a="restore" data-v="'+esc(u.unit_id)+'">'+icon('Undo2',15)+'恢复</button>'
      :'<button class="btn quiet" data-a="openUnit" data-v="'+esc(u.unit_id)+'">查看'+icon('ChevronRight',14)+'</button>';
  return '<article class="card">'
    +'<button class="cardbody" data-a="openUnit" data-v="'+esc(u.unit_id)+'">'
      +typeTile(u.type)
      +'<span class="desc">'
        +'<span class="titleline"><strong>'+esc(u.title)+'</strong>'+typeBadge(u.type)
          +(flags.length?'<span class="tag amber">需确认隐私 · '+flags.length+'</span>':'')
          +(u.privacy?.level==='private'?'<span class="tag red">仅自用</span>':'')
        +'</span>'
        +'<span class="summary">'+esc(u.public_preview?.summary||'')+'</span>'
        +'<span class="meta">'
          +'<span>'+icon('Folder',13)+' '+esc((u.public_preview?.tags||[]).slice(0,3).join(' · ')||u.source_ref?.tool)+'</span>'
          +'<i class="dot"></i>'
          +'<span>'+icon('ShieldCheck',13)+' 避坑红线 '+(u.public_preview?.correction_pairs_count||0)+' 条</span>'
          +'<i class="dot"></i>'
          +'<span>'+shortDate(u.created_at)+'</span>'
        +'</span>'
      +'</span>'
    +'</button>'
    +'<div class="cardActions">'+actionBtn+'</div>'
  +'</article>';
}

function discoverPageHtml(){
  const pending=S.units.filter(u=>u.review_status==='pending');
  const safeCount=S.inbox?.safePending?.length||0;
  const flagCount=S.inbox?.flaggedPending?.length||0;
  const topicCount=S.topics?.suggestions?.length||0;
  const list=filteredUnits(S.discoverTab);

  const hero='<section class="hero">'
    +$('#art').innerHTML
    +'<div class="hero-copy">'
      +'<div class="eyebrow">'+sourceIcon+' MindPack 本地引擎 <i class="dot"></i> 100% 本机运行 · MIT 开源</div>'
      +'<h1>'+(pending.length?'发现 <em>'+pending.length+'</em> 条待确认经验':'全部经验已回顾完成')+'</h1>'
      +'<p>'+(pending.length
        ?'其中 '+safeCount+' 条已通过隐私检查可一键收录，'+flagCount+' 条含公网 IP 或业务域名待扫一眼确认'+(topicCount?'，并发现 '+topicCount+' 组可合成专题':'')+'。'
        :'共沉淀 '+S.units.length+' 份个人实战经验，可随时带到新任务或通过本地 MCP 供 AI 自动检索。')+'</p>'
      +'<div class="hero-actions">'
        +(pending.length
          ?'<button class="btn primary" data-a="startReview">开始回顾 '+icon('ArrowRight',16)+'</button>'
          :'<button class="btn primary" data-a="go" data-v="library">浏览经验库 '+icon('ArrowRight',16)+'</button>')
        +(safeCount>0?'<button class="btn secondary" data-a="batchApprove">'+icon('CircleCheck',16)+'一键收录 '+safeCount+' 条安全经验</button>':'')
        +(flagCount>0?'<button class="btn secondary" data-a="toggleFlagged">'+(S.onlyFlagged?'显示全部':'只看 '+flagCount+' 条隐私提醒')+'</button>':'')
      +'</div>'
    +'</div>'
  +'</section>';

  const tabsHtml=[
    ['pending','待确认',S.units.filter(u=>u.review_status==='pending').length],
    ['approved','已收录',S.units.filter(u=>u.review_status==='approved').length],
    ['rejected','已忽略',S.units.filter(u=>u.review_status==='rejected').length],
  ].map(([k,l,c])=>'<button class="'+(S.discoverTab===k?'selected':'')+'" data-a="dtab" data-v="'+k+'">'+l+'<b>'+c+'</b></button>').join('');

  const toolbar='<div class="toolbar">'
    +'<div class="tabs">'+tabsHtml+'</div>'
    +'<div class="filters">'
      +'<label class="select">'+icon('ListFilter',15)+'<span>'+(S.typeFilter?TYPE_META[S.typeFilter].label:'全部类型')+'</span>'+icon('ChevronDown',14)
        +'<select id="typeSelect"><option value="">全部类型</option>'
        +Object.entries(TYPE_META).map(([k,v])=>'<option value="'+k+'" '+(S.typeFilter===k?'selected':'')+'>'+v.label+'</option>').join('')
        +'</select></label>'
      +'<button class="sort" data-a="sort">'+icon('ArrowUpDown',15)+(S.order==='newest'?'最新优先':'最早优先')+'</button>'
    +'</div>'
  +'</div>';

  const body=list.length
    ?'<div id="items">'+list.map(renderCard).join('')+'</div>'
    :'<div class="empty">'+icon('Inbox',32)+'<h3>'+(S.discoverTab==='pending'?'当前没有待确认的经验':'这里还没有内容')+'</h3>'
      +'<div class="row" style="justify-content:center;margin-top:12px">'
      +(S.onlyFlagged||S.typeFilter||S.tagFilter?'<button class="btn secondary" data-a="clearFilters">清除筛选</button>':'')
      +'<button class="btn primary" data-a="go" data-v="sessions">'+icon('Upload',15)+'扫描本地会话提炼</button></div></div>';

  return hero+toolbar+body;
}

function libraryPageHtml(){
  const keptUnits=filteredUnits('approved');
  const allUnits=filteredUnits(null);
  const shownUnits=keptUnits.length?keptUnits:allUnits;
  const isFallback=!keptUnits.length&&allUnits.length>0;

  const intro='<div class="intro">'
    +'<div><div class="kicker">本机资产库 · '+esc(S.config?.vaultDir||'')+'</div>'
      +'<h1>我的经验库 <span class="total">'+S.units.length+'</span></h1>'
      +'<p>'+(isFallback?'尚无标为「已收录」的经验，当前展示全部已提炼资产；可在「发现」中一键收录。':'所有经验均以开放 Markdown + JSON 保存在本机，可一键带到新任务或聚合成专题手册。')+'</p>'
    +'</div>'
    +'<div class="buttonRow">'
      +'<button class="btn secondary" data-a="openExport" data-v="pack">'+icon('Download',15)+'打包导出</button>'
      +'<button class="btn primary" data-a="byTask">'+icon('ScanSearch',15)+'按任务查找</button>'
    +'</div>'
  +'</div>';

  const subbar='<div class="toolbar" style="margin-top:0">'
    +'<div class="tabs">'
      +'<button class="'+(S.libTab==='units'?'selected':'')+'" data-a="ltab" data-v="units">单条经验<b>'+shownUnits.length+'</b></button>'
      +'<button class="'+(S.libTab==='topics'?'selected':'')+'" data-a="ltab" data-v="topics">专题手册<b>'+(S.topics.handbooks.length+S.topics.suggestions.length)+'</b></button>'
    +'</div>'
    +(S.libTab==='units'
      ?'<div class="filters">'
        +'<label class="query" style="width:240px">'+icon('Search',15)+'<input id="qInput" type="search" placeholder="筛选经验…" value="'+esc(S.query)+'"></label>'
        +'<button class="sort" data-a="sort">'+icon('ArrowUpDown',15)+(S.order==='newest'?'最新优先':'最早优先')+'</button>'
      +'</div>'
      :'<button class="btn secondary sm" data-a="refreshTopics">'+icon('RefreshCw',14)+'重新聚类</button>')
  +'</div>';

  if(S.libTab==='topics'){
    const sugs=S.topics.suggestions||[];
    const hbs=S.topics.handbooks||[];
    return intro+subbar
      +'<section class="box"><div class="sourceTitle"><span class="sourceLogo">'+icon('Sparkles',21)+'</span><div><h2>AI 发现的可合成专题分组</h2><p>将同一主题的多篇零散经验去重聚合，生成体系化实战手册落盘到 vault/topics/</p></div></div>'
      +(sugs.length
        ?'<div class="grid2" style="margin-top:16px">'+sugs.map((s,idx)=>'<div class="proof" style="margin:0">'
            +'<div class="titleline"><strong>'+esc(s.suggestedTitle)+'</strong><span class="tag purple">'+s.unitIds.length+' 篇</span></div>'
            +'<p class="small" style="margin:8px 0 12px">包含：'+s.unitTitles.slice(0,3).map(esc).join(' · ')+(s.unitTitles.length>3?' 等':'')+'</p>'
            +'<button class="btn primary sm" data-a="synthTopic" data-v="'+idx+'">'+icon('Sparkles',14)+'一键合成为专题手册</button>'
          +'</div>').join('')+'</div>'
        :'<div class="note">'+icon('Info')+'<span>暂无新的多篇聚类分组。随着经验增多会自动聚类。</span></div>')
      +'</section>'
      +'<section class="box"><div class="sourceTitle"><span class="sourceLogo">'+icon('BookOpen',21)+'</span><div><h2>已合成的专题手册（'+hbs.length+'）</h2><p>点击展开阅读完整体系手册</p></div></div>'
      +(hbs.length
        ?hbs.map((h,i)=>'<details class="proof"><summary><strong>'+esc(h.title)+'</strong> <span class="tag teal" style="margin-left:6px">'+h.unit_ids.length+' 篇 · 避坑红线 '+h.correction_pairs_count+' 条</span></summary>'
            +'<div class="readbox" style="margin-top:12px">'+esc(h.handbook_markdown)+'</div>'
            +'<div class="buttonRow"><button class="btn secondary sm" data-a="exportTopic" data-v="'+i+'">'+icon('Download',14)+'导出手册 Markdown</button></div>'
          +'</details>').join('')
        :'<div class="note">'+icon('Info')+'<span>尚未合成专题手册，可点击上方分组的「一键合成为专题手册」。</span></div>')
      +'</section>';
  }

  return intro+subbar+(shownUnits.length
    ?'<div id="items">'+shownUnits.map(renderCard).join('')+'</div>'
    :'<div class="empty">'+icon('BookOpen',32)+'<h3>没有匹配的经验</h3><button class="btn secondary" data-a="clearFilters">清除筛选</button></div>');
}

function sessionsPageHtml(){
  const job=S.activeJob;
  const pct=job&&job.total?Math.round((job.processed/job.total)*100):0;
  return '<div class="intro"><div><div class="kicker">多源本地采集 · 本地前置脱敏 · 费用预估门禁</div>'
    +'<h1>会话扫描与双轨提炼</h1>'
    +'<p>自动解析 Claude Code / Cursor / Codex / Antigravity 本地会话并可关联 Git Commit 验证；发往 LLM 前先在本地剥离密钥、路径和工具报错噪音。</p></div>'
    +'<div class="buttonRow"><button class="btn secondary" data-a="openCheckup">'+icon('ScanSearch',15)+'免 Key 资产体检</button></div></div>'

    +'<section class="box">'
      +'<div class="sourceTitle"><span class="sourceLogo">'+sourceIcon+'</span><div><h2>选择本地数据源</h2><p>一键点选已自动发现的本机目录，或手动指定目录 / JSONL 文件</p></div></div>'
      +'<div class="buttonRow" style="margin-top:12px">'
        +(S.discoveredSources.length
          ?S.discoveredSources.map((s,i)=>'<button class="btn secondary sm '+(S.scanPath===s.path?'chosen':'')+'" data-a="pickSource" data-v="'+i+'">'+icon('Folder',14)+esc(s.tool)+' · '+esc(s.path)+'</button>').join('')
          :'<span class="small">未在默认位置检测到工具日志，请在下方输入路径</span>')
      +'</div>'
      +'<div class="grid2" style="margin-top:8px">'
        +'<label class="field">会话目录或文件路径<input id="scanPathInput" value="'+esc(S.scanPath)+'" placeholder="例如：C:\\\\Users\\\\你的用户名\\\\.claude\\\\projects"></label>'
        +'<label class="field">关联 Git 仓库目录（可选，用于自动匹配 Commit 做闭环验证）<input id="gitRepoInput" value="'+esc(S.gitRepo)+'" placeholder="例如：D:\\\\my-project"></label>'
      +'</div>'
      +'<div class="buttonRow">'
        +'<button class="btn primary" data-a="runScan">'+icon('Search',15)+'扫描并预估费用</button>'
        +'<button class="btn secondary" data-a="browseScanDir">'+icon('FolderOpen',15)+'浏览本机目录…</button>'
        +'<span id="scanHint" class="small"></span>'
      +'</div>'
    +'</section>'

    +(job?'<section class="box" style="border-color:#c9c0ff;background:#faf9ff">'
      +'<div class="sourceTitle"><div><h3>并发提炼进度（'+esc(job.status)+'）</h3>'
        +'<p>已完成 '+job.processed+' / '+job.total+' · 入库 '+job.created.length+' · 跳过 '+job.skipped.length+' · 失败 '+job.failed.length+' · 已估算 $'+job.totalCostUsd.toFixed(5)+'</p></div>'
        +'<div class="right">'+(job.status==='running'?'<button class="btn danger sm" data-a="cancelJob">中止任务</button>':'<button class="btn primary sm" data-a="go" data-v="discover">去「发现」查看成果 →</button>')+'</div>'
      +'</div>'
      +'<div class="progressTrack"><div class="progressFill" style="width:'+pct+'%"></div></div>'
      +'<pre class="codebox" style="max-height:150px">'+esc((job.logs||[]).slice(-14).join('\\n'))+'</pre>'
    +'</section>':'')

    +(S.scannedItems.length?'<section class="box">'
      +'<div class="sourceTitle" style="margin-bottom:14px"><div><h2>扫描结果（'+S.scannedItems.length+' 段会话）</h2>'
        +'<p>已提炼的会话默认取消勾选以省钱；点击右侧「预览原文与脱敏」可在发送前核对脱敏效果</p></div>'
        +'<div class="right">'
          +'<label class="agree" style="padding:0"><input type="checkbox" id="chkSkip" checked>增量跳过已提炼</label>'
          +'<select id="selConc" style="border:1px solid #dcdde7;border-radius:8px;padding:5px 8px;font-size:13px"><option value="1">1 路</option><option value="2">2 路</option><option value="3" selected>3 路并发</option><option value="4">4 路并发</option></select>'
          +'<button class="btn secondary sm" data-a="distillDry">零费用预演</button>'
          +'<button class="btn primary sm" data-a="distillLlm">'+icon('Sparkles',14)+'开始并发提炼</button>'
        +'</div>'
      +'</div>'
      +'<div style="display:grid;gap:9px">'
        +S.scannedItems.map(item=>{
          const defChk=item.recommendedToDistill&&!item.alreadyDistilled;
          return '<div class="sessionrow">'
            +'<input type="checkbox" class="s-chk" value="'+esc(item.sessionId)+'" '+(defChk?'checked':'')+'>'
            +'<span class="file">'+icon('MessagesSquare',18)+'</span>'
            +'<span class="desc">'
              +'<span class="titleline"><strong style="font-size:14.5px">'+esc(item.title)+'</strong>'
                +'<span class="tag purple">'+esc(item.tool)+'</span>'
                +(item.alreadyDistilled?'<span class="tag teal">已提炼</span>':'')
                +(item.hasPotentialCorrections?'<span class="tag amber">含真人纠偏</span>':'')
                +(item.hasVerificationEvidence?'<span class="tag blue">有验证证据</span>':'')
              +'</span>'
              +'<span class="meta"><span>'+item.originalTurns+' 轮</span><i class="dot"></i><span>本地脱敏 '+item.redactionsPreviewCount+' 处</span><i class="dot"></i><span class="mono">~$'+item.estimatedCostUsd.toFixed(5)+'</span></span>'
            +'</span>'
            +'<button class="btn secondary sm" data-a="previewRaw" data-v="'+esc(item.sessionId)+'">'+icon('Eye',14)+'预览原文与脱敏</button>'
          +'</div>';
        }).join('')
      +'</div>'
    +'</section>':'');
}

function connectPageHtml(){
  const tools=S.mcp.tools||[];
  const usage=S.mcp.usage||[];
  return '<div class="intro"><div><div class="kicker">跨工具自动复用 · 标准资产包导出</div>'
    +'<h1>连接我的 AI 工具与外发打包</h1>'
    +'<p>一键将 MindPack 写入 Cursor / Antigravity / Claude Code / Codex 的 MCP 配置（自动备份原文件），让换号或换工具后的 AI 立刻继承你沉淀的经验与避坑红线。</p></div>'
    +'<button class="btn secondary" data-a="refreshMcp">'+icon('RefreshCw',15)+'刷新本机检测</button></div>'

    +'<section class="box">'
      +'<div class="sourceTitle" style="margin-bottom:14px"><span class="sourceLogo">'+icon('Zap',21)+'</span><div><h2>本地 MCP 一键接入（零手写 JSON）</h2><p>开启即自动合并配置，关闭仅移除 mindpack 条目</p></div></div>'
      +'<div class="grid2">'
        +tools.map(t=>'<div class="proof" style="margin:0;display:flex;flex-direction:column;gap:8px">'
            +'<div class="sourceTitle"><div><h3>'+esc(t.name)+'</h3><p>'+(t.detected?'已检测到本机配置目录':'开启时自动创建配置')+'</p></div>'
              +'<div class="right"><button class="btn sm '+(t.enabled?'primary':'secondary')+'" data-a="toggleMcp" data-v="'+t.id+':'+(!t.enabled)+'">'+(t.enabled?icon('Check',14)+'已接入 · 关闭':'一键接入')+'</button></div>'
            +'</div>'
            +'<div class="mono small" style="word-break:break-all">'+esc(t.configPath)+'</div>'
          +'</div>').join('')
      +'</div>'
      +'<div class="note" style="margin-top:16px">'+icon('Sparkles',17)+'<div><strong>近 7 天本地复用命中（'+usage.length+' 次）</strong>'
        +(usage.length
          ?'<div style="margin-top:6px;display:grid;gap:4px">'+usage.slice(0,8).map(u=>'<div>• <strong>'+esc(u.tool)+'</strong> 检索「'+esc(u.query)+'」命中 '+u.matchedCount+' 条'+(u.topTitle?' — '+esc(u.topTitle):'')+' <small>('+esc(u.timestamp.slice(0,16).replace('T',' '))+' UTC)</small></div>').join('')+'</div>'
          :'<div class="small" style="margin-top:3px">开启上方工具开关后，每次 AI 自动检索你的经验库都会在此记录回报明细。</div>')
      +'</div></div>'
      +'<details><summary>查看手动 MCP JSON 配置（供其他自定义工具使用）</summary><pre class="codebox">'+esc(JSON.stringify({mcpServers:{mindpack:{command:'node',args:[S.mcpEntryPath.replace(/\\\\/g,'/'),'mcp']}}},null,2))+'</pre></details>'
    +'</section>'

    +'<section class="box">'
      +'<div class="sourceTitle"><span class="sourceLogo">'+icon('Package',21)+'</span><div><h2>导出标准经验资产包 / Agent Skills</h2><p>支持外发深度泛化脱敏（剥离公网 IP 与业务域名）与可选 AES-256-GCM 逐份加密打包</p></div>'
        +'<div class="right">'
          +'<button class="btn secondary" data-a="openExport" data-v="skills">'+icon('FileCode',15)+'导出 SKILL.md 合集</button>'
          +'<button class="btn primary" data-a="openExport" data-v="pack">'+icon('Lock',15)+'启动打包导出向导 →</button>'
        +'</div>'
      +'</div>'
    +'</section>';
}

function render(){
  let body='';
  if(S.page==='discover') body=discoverPageHtml();
  else if(S.page==='library') body=libraryPageHtml();
  else if(S.page==='sessions') body=sessionsPageHtml();
  else body=connectPageHtml();

  app.innerHTML=sidebarHtml()+'<div class="stage">'+headerHtml()+'<main>'+body+'</main></div>';
  document.body.classList.remove('open-nav');

  const qInput=$('#qInput');
  if(qInput) qInput.oninput=e=>{S.query=e.target.value;render();const el=$('#qInput');if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length);}};
  const tSel=$('#typeSelect');
  if(tSel) tSel.onchange=e=>{S.typeFilter=e.target.value;render();};
  const sp=$('#scanPathInput');
  if(sp) sp.oninput=e=>{S.scanPath=e.target.value;};
  const gr=$('#gitRepoInput');
  if(gr) gr.oninput=e=>{S.gitRepo=e.target.value;};
}

/* ================= RIGHT SLIDE-OVER SHEET ================= */
function openDrawer(title, bodyHtml, footHtml, backAct=''){
  clearToast(sheet);
  sheet.innerHTML='<div class="sheetframe">'
    +'<div class="dhead">'+(backAct?'<button class="mini" data-a="'+backAct+'" title="返回">'+icon('ArrowLeft')+'</button>':'')+'<strong id="sheetTitle">'+esc(title)+'</strong><button class="mini" data-a="closeSheet" title="关闭">'+icon('X')+'</button></div>'
    +'<div class="dscroll">'+bodyHtml+'</div>'
    +(footHtml?'<div class="dfoot">'+footHtml+'</div>':'')
  +'</div>';
  if(!sheet.open) sheet.showModal();
}

async function openUnitSheet(unitId, tab='detail'){
  S.sheetTab=tab;
  const b=await api('/api/vault/'+encodeURIComponent(unitId));
  S.sheetUnit=b;
  S.sheetFilesCache=null;
  if(tab==='files') S.sheetFilesCache=await api('/api/vault/'+encodeURIComponent(unitId)+'/files');
  renderUnitSheet();
}

function highlightFlags(text, flags){
  let html=esc(text);
  for(const f of (flags||[])){
    const t=esc(f.raw);
    html=html.split(t).join('<mark class="hl">'+t+'</mark>');
  }
  return html;
}

function renderUnitSheet(){
  const b=S.sheetUnit;
  if(!b) return;
  const m=b.metadata;
  const flags=b.flags||[];
  const kept=m.review_status==='approved';
  const ignored=m.review_status==='rejected';
  const pairs=b.trajectory?.correction_pairs||[];

  if(S.sheetTab==='handoff'){
    renderHandoffSheet();
    return;
  }

  let view='<div class="headtag">'+typeBadge(m.type)+'<span>'+shortDate(m.created_at)+'</span><i class="dot"></i><span>'+(m.privacy.level==='private'?'仅本机自用':'可脱敏外发')+'</span></div>'
    +'<h1>'+esc(m.title)+'</h1>'
    +'<div class="headtag">'
      +'<span class="'+(m.quality.verified?'evid':'caution')+'">'+icon('CircleCheck',15)+(m.quality.verified?'已验证依据':'待人工复核')+'</span>'
      +'<i class="dot"></i><span>本地脱敏 '+m.privacy.redactions_count+' 处</span>'
      +'<button class="btn secondary sm" style="margin-left:auto" data-a="toggleSheetPreview">'+(S.sheetSharePreview?'当前：外发脱敏预览 → 切回自用':'切换外发脱敏预览')+'</button>'
    +'</div>'
    +'<div class="tabs wide">'
      +[['detail','经验详情'],['skill','技能规则'],['redlines','避坑红线 · '+pairs.length],['files','本地文件 · 5'],['edit','编辑']]
        .map(([k,l])=>'<button class="'+(S.sheetTab===k?'selected':'')+'" data-a="sheetTab" data-v="'+k+'">'+l+'</button>').join('')
    +'</div>';

  if(S.sheetTab==='detail'){
    if(flags.length>0){
      view+='<div class="note warn" style="margin:0 0 16px;flex-direction:column">'
        +'<div class="row" style="width:100%;justify-content:space-between">'
          +'<strong>'+icon('ShieldAlert',16)+' 检测到 '+flags.length+' 处可能涉及业务隐私的词（下方已标黄）</strong>'
          +'<button class="btn primary sm" data-a="redactAllFlags">一键全部替换为占位符</button>'
        +'</div>'
        +'<div class="row" style="margin-top:8px">'
          +flags.map((f,i)=>'<span class="tag amber" style="display:inline-flex;align-items:center;gap:6px;padding:3px 8px">'
              +esc(f.label)+': <strong>'+esc(f.raw)+'</strong>'
              +'<button style="color:var(--p);font-weight:600" data-a="redactFlag" data-v="'+i+':0">替换</button>'
              +'<button style="color:#975318;font-weight:600" data-a="redactFlag" data-v="'+i+':1">+全局词库</button>'
            +'</span>').join('')
        +'</div>'
      +'</div>';
    }
    let displayMd=b.experienceMarkdown;
    if(S.sheetSharePreview && flags.length){
      for(const f of flags) displayMd=displayMd.split(f.raw).join(f.placeholder);
    }
    view+='<div class="readbox">'+(S.sheetSharePreview?esc(displayMd):highlightFlags(displayMd,flags))+'</div>';
    view+='<details><summary>确权指纹与数据格式详情（SHA-256 / SimHash / DPO）</summary>'
      +'<pre class="codebox">unit_id: '+esc(m.unit_id)+'\\ncanonical_content_hash: '+esc(m.fingerprints.canonical_content_hash)+'\\nsimhash64: '+esc(m.fingerprints.simhash64)+'</pre></details>';
  } else if(S.sheetTab==='skill'){
    view+='<div class="insight"><h3>'+icon('Sparkles',16)+'可直接喂给 AI 的技能规则（SKILL.md）</h3>点击下方按钮可复制或到「编辑」修改，也可通过本地 MCP 让编程助手自动调用。</div>'
      +'<pre class="codebox" style="margin-top:14px">'+esc(b.skillMarkdown)+'</pre>'
      +'<div class="buttonRow"><button class="btn secondary sm" data-a="copySkill">'+icon('Copy',14)+'复制 Skill 规则</button></div>';
  } else if(S.sheetTab==='redlines'){
    view+=pairs.length
      ?'<p class="help">以下记录了 AI 曾走偏的方案与你亲自纠正的过程，是防止新 AI 重复踩坑的最核心资产。</p>'
        +pairs.map((p,i)=>'<div class="redline-card">'
          +'<div class="row" style="justify-content:space-between"><strong>避坑红线 #'+(i+1)+'</strong><span class="tag purple">'+esc(p.category)+'</span></div>'
          +'<div><span class="rl-bad">AI 曾犯的错：</span>'+esc(p.rejected_action.summary)+'</div>'
          +'<div><span class="rl-mid">我的纠正：</span>'+esc(p.human_intervention.critique)+'</div>'
          +'<div><span class="rl-good">正确做法：</span>'+esc(p.chosen_action.summary)+'</div>'
        +'</div>').join('')
      :'<div class="note">'+icon('Info')+'<span>本条经验暂无单独记录的真人纠偏红线。</span></div>';
  } else if(S.sheetTab==='files'){
    const fd=S.sheetFilesCache;
    if(!fd){
      view+='<p class="help">正在加载本地文件...</p>';
    } else {
      const names=Object.keys(fd.files);
      if(!fd.files[S.sheetFileName]) S.sheetFileName=names[0]||'experience.md';
      view+='<div class="note" style="margin:0 0 12px;justify-content:space-between;align-items:center">'
        +'<span class="mono" style="word-break:break-all">'+esc(fd.unitDir)+'</span>'
        +'<button class="btn secondary sm" data-a="openUnitFolder">'+icon('FolderOpen',14)+'打开文件夹</button>'
      +'</div>'
      +'<div class="row" style="margin-bottom:10px">'
        +names.map(fn=>'<button class="btn sm '+(S.sheetFileName===fn?'primary':'secondary')+'" data-a="pickFile" data-v="'+esc(fn)+'">'+esc(fn)+'</button>').join('')
      +'</div>'
      +'<pre class="codebox" style="max-height:420px">'+esc(fd.files[S.sheetFileName]||'')+'</pre>';
    }
  } else if(S.sheetTab==='edit'){
    view+='<form id="unitEditor">'
      +'<label class="field">经验正文 (experience.md)<textarea name="exp" rows="12">'+esc(b.experienceMarkdown)+'</textarea></label>'
      +'<label class="field">技能规则 (skill.md)<textarea name="skill" rows="7">'+esc(b.skillMarkdown)+'</textarea></label>'
      +'<label class="field">隐私范围<select name="priv"><option value="shareable_redacted" '+(m.privacy.level!=='private'?'selected':'')+'>可脱敏外发 / 分享</option><option value="private" '+(m.privacy.level==='private'?'selected':'')+'>仅本机自用（导出打包时自动排除）</option></select></label>'
      +'<div class="buttonRow"><button type="submit" class="btn primary">'+icon('Check',15)+'保存到硬盘</button></div>'
    +'</form>';
  }

  let foot='';
  if(ignored){
    foot='<button class="btn primary" data-a="sheetStatus" data-v="pending">'+icon('Undo2',15)+'恢复到待确认</button>';
  } else if(kept){
    foot='<span class="left-slot"><button class="mini" data-a="sheetStatus" data-v="pending" title="移回待确认">'+icon('Undo2')+'</button></span>'
      +'<button class="btn secondary" data-a="exportOneMd">'+icon('Download',15)+'导出 Markdown</button>'
      +'<button class="btn primary" data-a="sheetTab" data-v="handoff">'+icon('ArrowUpRight',15)+'带到新任务</button>';
  } else {
    foot='<span class="left-slot"><button class="btn textbtn" data-a="sheetStatus" data-v="rejected">忽略</button><button class="btn secondary sm" data-a="sheetPrivateKeep">标为仅自用并收录</button></span>'
      +'<button class="btn primary" data-a="sheetStatus" data-v="approved">'+icon('BookmarkPlus',15)+'收录经验</button>';
  }

  openDrawer(kept?'已收录的经验':ignored?'已忽略的发现':'回顾发现', view, foot);
  const ed=$('#unitEditor');
  if(ed){
    ed.onsubmit=async e=>{
      e.preventDefault();
      const fd=new FormData(ed);
      await api('/api/vault/'+encodeURIComponent(m.unit_id),{
        method:'PATCH',
        body:{
          experienceMarkdown:String(fd.get('exp')||''),
          skillMarkdown:String(fd.get('skill')||''),
          privacy_level:String(fd.get('priv')||'shareable_redacted'),
        }
      });
      notify('修改已保存到本机文件');
      await refreshAll();
      await openUnitSheet(m.unit_id,'detail');
    };
  }
}

function renderHandoffSheet(initialTask='', initialCross=false){
  const b=S.sheetUnit;
  if(!b) return;
  const m=b.metadata;
  const body='<div class="headtag">'+typeBadge(m.type)+'<span>'+shortDate(m.created_at)+'</span></div>'
    +'<h1>'+esc(m.title)+'</h1>'
    +'<label class="field">使用范围<select id="hoScope"><option value="same">原项目中复用</option><option value="cross">其他项目，仅借鉴方法（自动外发泛化脱敏）</option></select></label>'
    +'<label class="field">当前任务说明（可选）<input id="hoTask" placeholder="例如：排查新服务的反向代理 IP 白名单问题" value="'+esc(initialTask)+'"></label>'
    +'<div class="note" id="hoGuard">'+icon('ShieldCheck',17)+'<span>生成纯文本交接上下文，不会自动发给任何第三方。复制后直接粘贴给任意 AI 助手即可。</span></div>'
    +'<label class="field">给 AI 编程助手的上下文<textarea id="hoText" rows="13"></textarea></label>';
  const foot='<button class="btn secondary" data-a="exportHandoff">'+icon('Download',15)+'导出文字</button>'
    +'<button class="btn primary" data-a="copyHandoff">'+icon('Copy',15)+'复制给 AI</button>';
  openDrawer('带到新任务', body, foot, 'backToDetail');

  const scopeEl=$('#hoScope'), taskEl=$('#hoTask'), txtEl=$('#hoText'), guard=$('#hoGuard');
  scopeEl.value=initialCross?'cross':'same';
  const buildText=()=>{
    const isCross=scopeEl.value==='cross';
    let md=b.experienceMarkdown.replace(/^---[\\s\\S]*?---\\s*/,'').trim();
    if(isCross && b.flags){
      for(const f of b.flags) md=md.split(f.raw).join(f.placeholder);
    }
    const pairs=(b.trajectory?.correction_pairs||[]).map((p,i)=>(i+1)+'. 避免：'+p.rejected_action.summary+' → 改用：'+p.chosen_action.summary).join('\\n');
    txtEl.value=[
      taskEl.value.trim()?'【本次任务】'+taskEl.value.trim():'',
      isCross?'【跨项目借鉴】以下为过往项目脱敏后的实战经验，请先核对当前约束是否成立再采纳。':'【历史实战经验】请参考以下过往验证过的排错/工程经验，并在当前代码独立验证。',
      '【参考技能规则】\\n'+b.skillMarkdown.replace(/^---[\\s\\S]*?---\\s*/,'').trim(),
      pairs?'【历史避坑红线（务必遵守）】\\n'+pairs:'',
      '【完整经验背景】\\n'+md.slice(0,1800)
    ].filter(Boolean).join('\\n\\n');
    guard.classList.toggle('warn',isCross);
    guard.querySelector('span').textContent=isCross?'已自动对公网 IP 与业务域名进行泛化替换，复制前请再次确认无项目私密词。':'生成纯文本交接上下文，复制后直接粘贴给任意 AI 助手即可。';
  };
  scopeEl.onchange=buildText;
  taskEl.oninput=buildText;
  buildText();
}

function openByTaskDrawer(){
  const body='<h1>你准备解决什么问题？</h1>'
    +'<p class="help">本地中英文检索你的全部经验库，快速找到最相关的历史经验并一键生成给 AI 的交接上下文。</p>'
    +'<label class="field">输入问题描述、报错关键词或技术栈<textarea id="btGoal" rows="3" placeholder="例如：Fastify 代理 IP 白名单、Nginx SSE 流式卡顿、WSL 迁移磁盘…"></textarea></label>'
    +'<div id="btHits" style="margin-top:14px"></div>';
  openDrawer('按任务查找经验', body, '');
  const input=$('#btGoal');
  let timer=null;
  const run=async()=>{
    const q=input.value.trim();
    const hitsEl=$('#btHits');
    if(!q){hitsEl.innerHTML='<p class="help">输入关键词后将实时检索本机资产库。</p>';return;}
    const res=await api('/api/vault?q='+encodeURIComponent(q));
    hitsEl.innerHTML=res.units.length
      ?res.units.slice(0,6).map(u=>'<div class="proof">'
          +'<div class="headtag">'+typeBadge(u.type)+'<span>避坑红线 '+(u.public_preview?.correction_pairs_count||0)+' 条</span></div>'
          +'<h3 style="margin:8px 0 4px">'+esc(u.title)+'</h3>'
          +'<p class="small">'+esc(u.public_preview?.summary||'')+'</p>'
          +'<div class="buttonRow"><button class="btn primary sm" data-a="applyHandoff" data-v="'+esc(u.unit_id)+'">准备交接文字 '+icon('ArrowRight',14)+'</button>'
          +'<button class="btn secondary sm" data-a="openUnit" data-v="'+esc(u.unit_id)+'">查看详情</button></div>'
        +'</div>').join('')
      :'<div class="insight">没有找到直接匹配的经验，可以换个报错关键词或技术名词试试。</div>';
  };
  input.oninput=()=>{clearTimeout(timer);timer=setTimeout(run,200);};
  input.focus();
}

/* ================= MODALS ================= */
function openModalBox(title, bodyHtml, footHtml='', wide=false){
  clearToast(modal);
  modal.classList.toggle('wide-modal', wide);
  modal.innerHTML='<div class="modalframe">'
    +'<div class="dhead"><strong id="modalTitle">'+esc(title)+'</strong><button class="mini" data-a="closeModal" title="关闭">'+icon('X')+'</button></div>'
    +'<div class="modalbody">'+bodyHtml+'</div>'
    +(footHtml?'<div class="dfoot">'+footHtml+'</div>':'')
  +'</div>';
  if(!modal.open) modal.showModal();
}

function openSearchModal(){
  openModalBox('全局搜索经验库',
    '<label class="query" style="width:100%">'+icon('Search',16)+'<input id="msInput" type="search" placeholder="输入标题、标签、报错或关键词…" autocomplete="off"></label>'
    +'<div id="msHits" style="margin-top:12px"></div>');
  const inp=$('#msInput');
  const renderHits=async()=>{
    const q=inp.value.trim();
    const res=await api('/api/vault'+(q?'?q='+encodeURIComponent(q):''));
    $('#msHits').innerHTML=res.units.slice(0,25).map(u=>'<button class="choice" data-a="pickSearch" data-v="'+esc(u.unit_id)+'">'
        +icon('BookOpen',17)+'<span><strong>'+esc(u.title)+'</strong><small>'+esc((TYPE_META[u.type]?.label||u.type)+' · '+(u.public_preview?.summary||'').slice(0,70))+'</small></span>'+icon('ChevronRight',15)
      +'</button>').join('')||'<p class="help">没有找到匹配结果</p>';
  };
  inp.oninput=renderHits;
  inp.onkeydown=e=>{if(e.key==='Enter')$('#msHits button')?.click();};
  inp.focus();
  renderHits();
}

function openSettingsModal(){
  const c=S.config;
  const provOpts=Object.values(S.presets).map(p=>'<option value="'+p.id+'" '+(p.id===c.provider?'selected':'')+'>'+esc(p.name)+'</option>').join('');
  const body='<p class="help">100% 本地开源运行。API Key 仅使用 AES-256-GCM 加密保存在本机 <code>~/.mindpack/secrets.enc</code>，绝不会写入导出包。</p>'
    +'<div class="grid2">'
      +'<label class="field">模型服务商（2026-12 最新预设）<select id="mProv">'+provOpts+'</select></label>'
      +'<label class="field">Base URL<input id="mBase" value="'+esc(c.baseUrl)+'"></label>'
    +'</div>'
    +'<label class="field">API Key <small>（'+(S.maskedKey?'已保存: '+esc(S.maskedKey):'未配置')+'）</small>'
      +'<div class="row" style="margin-top:5px"><input id="mKey" type="password" placeholder="粘贴 API Key（留空保留现有 Key）" style="flex:1;margin:0"><button class="btn secondary sm" data-a="testConn">测试连通</button><button class="btn secondary sm" data-a="fetchModels">拉取模型</button></div>'
    +'</label><div id="mTestOut" class="small" style="margin-top:4px"></div>'
    +'<details><summary>展开高级设置：双档模型路由与预算上限</summary>'
      +'<div class="grid3" style="margin-top:6px">'
        +'<label class="field">初筛模型<input id="mFast" list="mModelList" value="'+esc(c.fastModel)+'"></label>'
        +'<label class="field">深度提炼模型<input id="mSmart" list="mModelList" value="'+esc(c.smartModel)+'"></label>'
        +'<label class="field">预算上限 (USD)<input id="mBudget" type="number" step="0.1" value="'+esc(c.maxBudgetUsd)+'"></label>'
      +'</div><datalist id="mModelList"></datalist>'
    +'</details>'
    +'<label class="field">本地资产存储目录（Vault Path）'
      +'<div class="row" style="margin-top:5px"><input id="mVault" class="mono" value="'+esc(c.vaultDir)+'" style="flex:1;margin:0"><button class="btn secondary sm" data-a="browseVault">浏览目录…</button><button class="btn secondary sm" data-a="openVaultOs">打开文件夹</button></div>'
    +'</label>'
    +'<label class="agree"><input type="checkbox" id="mMigrate" checked>更改存储目录时，自动迁移现有 '+S.units.length+' 份经验资产到新目录</label>'
    +'<label class="field">全局自定义敏感词（逗号分隔：公司名 / 客户名 / 内部代号）<input id="mTerms" value="'+esc((c.customRedactTerms||[]).join(', '))+'"></label>';

  openModalBox('模型与存储设置', body,
    '<button class="btn secondary" data-a="closeModal">取消</button><button class="btn primary" data-a="saveSettings">'+icon('Check',15)+'保存设置</button>', true);

  const fillModels=(pid,extra=[])=>{
    const dl=$('#mModelList');
    const ids=[...new Set((S.presets[pid]?.recommendedModels||[]).map(x=>x.id).concat(extra))];
    dl.innerHTML=ids.map(id=>'<option value="'+esc(id)+'"></option>').join('');
  };
  fillModels(c.provider);
  $('#mProv').onchange=e=>{
    const p=S.presets[e.target.value];
    if(!p)return;
    $('#mBase').value=p.baseUrl;
    $('#mFast').value=p.defaultFastModel;
    $('#mSmart').value=p.defaultSmartModel;
    fillModels(p.id);
  };
}

async function openCheckupModal(){
  openModalBox('免 Key 本机资产体检', '<p class="help">正在只读扫描本机 Claude Code / Cursor / Codex / Antigravity 会话目录（不联网、不上传）…</p>');
  try{
    const d=await api('/api/onboarding/checkup');
    S.checkup=d;
    const toolsText=Object.entries(d.byTool).map(([k,v])=>k+' '+v).join(' · ')||'未发现默认目录';
    const top3=(d.topRecommended||[]).slice(0,3);
    const body='<p class="help">已在你的硬盘完成只读体检（'+esc(toolsText)+'）：</p>'
      +'<div class="stats">'
        +'<div><strong>'+d.totalSessions+'</strong><small>发现本地会话</small></div>'
        +'<div><strong>'+d.totalCorrectionSignals+'</strong><small>真人纠偏信号</small></div>'
        +'<div><strong>'+d.totalRedactions+'</strong><small>本地脱敏拦截</small></div>'
      +'</div>'
      +(top3.length
        ?'<h3>推荐优先抢救的未提炼高价值会话（Top '+top3.length+'）</h3>'
          +top3.map(c=>'<div class="choice" style="cursor:default"><span><strong>'+esc(c.title)+'</strong><small>'+esc(c.tool)+' · '+c.originalTurns+' 轮 · 纠偏信号 '+c.correctionSignals+' · 预估 ~$'+c.estimatedCostUsd.toFixed(4)+'</small></span>'
            +'<button class="btn secondary sm" data-a="previewRaw" data-v="'+esc(c.sessionId)+'">预览脱敏</button></div>').join('')
        :'<div class="note">'+icon('CircleCheck')+'<span>所有高价值本地会话均已提炼入库！</span></div>');
    const foot=(d.allSamples?.[0]?'<button class="btn secondary" data-a="previewRaw" data-v="'+esc(d.allSamples[0].sessionId)+'">'+icon('Eye',15)+'预览原文与脱敏</button>':'')
      +(top3.length?'<button class="btn primary" data-a="distillTop3">'+icon('Sparkles',15)+'一键并发提炼这 '+top3.length+' 条</button>':'<button class="btn primary" data-a="closeModal">知道了</button>');
    openModalBox('免 Key 本机资产体检', body, foot);
  }catch(e){
    openModalBox('免 Key 本机资产体检','<div class="err">'+esc(e.message)+'</div>');
  }
}

async function openRawPreviewModal(sessionId){
  openModalBox('原始数据与本地脱敏对比预览', '<p class="help">正在加载原始会话并执行本地前置脱敏…</p>', '', true);
  try{
    const d=await api('/api/preview-raw',{method:'POST',body:{sessionId,targetPath:S.scanPath||undefined}});
    const body='<div class="small mono" style="margin-bottom:8px">源文件：'+esc(d.sourcePath)+'</div>'
      +'<div class="note" style="margin:0 0 12px">'+icon('ShieldCheck')
        +'<span><strong>轮次剪枝：</strong>'+d.originalTurns+' → '+d.cleanedTurns+' 轮 · <strong>真人纠偏：</strong>'+d.potentialCorrections+' 处 · <strong>脱敏拦截：</strong>'+d.redactionReport.summary.total_redactions+' 处 · <strong>预估费用：</strong>$'+d.estimatedCostUsd.toFixed(5)+'</span></div>'
      +'<div class="grid2">'
        +'<div><h3 style="margin-top:0;color:#a76410">左侧：硬盘原始对话（仅留本机）</h3><pre class="codebox" style="height:360px">'+esc(d.rawTranscript)+'</pre></div>'
        +'<div><h3 style="margin-top:0;color:#13816a">右侧：脱敏 & 人类主干剪枝后（送给 LLM）</h3><pre class="codebox" style="height:360px">'+esc(d.redactedTranscript)+'</pre></div>'
      +'</div>';
    openModalBox('原始数据与本地脱敏对比预览', body, '<button class="btn primary" data-a="closeModal">关闭预览</button>', true);
  }catch(e){
    openModalBox('原始数据与本地脱敏对比预览','<div class="err">'+esc(e.message)+'</div>');
  }
}

async function openDirPickerModal(target){
  S.dirTarget=target;
  const seed=target==='scan'?S.scanPath:target==='export'?($('#expDir')?.value||''):(S.config?.vaultDir||'');
  openModalBox('选择本机目录',
    '<div class="row" style="margin-bottom:10px"><button class="btn secondary sm" data-a="dirUp">↑ 上一级</button><input id="dpCur" class="mono" style="flex:1;border:1px solid #dcdde7;border-radius:8px;padding:7px 10px" value="'+esc(seed)+'"><button class="btn primary sm" data-a="dirOk">选定此目录</button></div>'
    +'<div id="dpList" style="max-height:300px;overflow-y:auto"></div>');
  await browseDir(seed);
}

async function browseDir(dirPath){
  const d=await api('/api/fs/dirs'+(dirPath?'?path='+encodeURIComponent(dirPath):''));
  S.dirParent=d.parentPath;
  const cur=$('#dpCur');if(cur) cur.value=d.currentPath;
  const list=$('#dpList');
  if(!list) return;
  list.innerHTML=d.entries.length
    ?d.entries.map(e=>'<button class="choice" data-a="dirEnter" data-v="'+esc(e.fullPath)+'">'+icon('Folder',16)+'<span>'+esc(e.name)+'</span>'+icon('ChevronRight',14)+'</button>').join('')
    :'<p class="help" style="padding:12px 0">此目录下没有子文件夹，可直接点击右上角「选定此目录」。</p>';
}

function openExportModal(mode){
  const skillsOnly=mode==='skills';
  const defOut=(S.config?.vaultDir||'E:\\\\mindpack_data')+(skillsOnly?'-skills':'-pack');
  const body='<label class="field">导出目标目录<div class="row" style="margin-top:5px"><input id="expDir" class="mono" value="'+esc(defOut)+'" style="flex:1;margin:0"><button class="btn secondary sm" data-a="browseExport">浏览…</button></div></label>'
    +(skillsOnly?'':'<label class="field">逐份 AES-256-GCM 加密口令（可选，留空导出明文脱敏包）<input id="expPwd" type="password" placeholder="留空不加密"></label>'
      +'<label class="agree"><input type="checkbox" id="expGen" checked>开启外发深度泛化脱敏（剥离公网 IP、非公开业务域名与自定义敏感词）</label>')
    +'<label class="agree"><input type="checkbox" id="expOnlyApp">仅导出已收录（Approved）的经验单元</label>'
    +'<div id="expMsg" class="small" style="margin-top:10px"></div>';
  openModalBox(skillsOnly?'导出 Agent SKILL.md 合集':'打包导出标准经验资产包', body,
    '<button class="btn secondary" data-a="closeModal">取消</button><button class="btn primary" data-a="doExport" data-v="'+(skillsOnly?'1':'0')+'">'+icon('Download',15)+'立即导出</button>');
}

async function startDistill(sessionIds, dryRun){
  if(!sessionIds.length){notify('请至少勾选 1 个会话');return;}
  const conc=Number($('#selConc')?.value)||3;
  const skipExisting=$('#chkSkip')?$('#chkSkip').checked:true;
  const started=await api('/api/distill/start',{
    method:'POST',
    body:{targetPath:S.scanPath||undefined,gitRepo:S.gitRepo||undefined,sessionIds,dryRun,skipExisting,concurrency:conc}
  });
  S.activeJob={id:started.jobId,status:'running',total:started.total,processed:0,created:[],skipped:[],failed:[],totalCostUsd:0,logs:[]};
  if(modal.open) modal.close();
  S.page='sessions';
  render();
  if(S.pollTimer) clearInterval(S.pollTimer);
  const poll=async()=>{
    if(!S.activeJob) return;
    const j=await api('/api/distill/jobs/'+encodeURIComponent(S.activeJob.id));
    S.activeJob=j;
    render();
    if(j.status!=='running'){
      clearInterval(S.pollTimer);S.pollTimer=null;
      await refreshAll();
      notify('提炼完成：入库 '+j.created.length+' 条，跳过 '+j.skipped.length+' 条');
    }
  };
  S.pollTimer=setInterval(poll,1500);
}

/* ================= UNIFIED ACTION DISPATCHER ================= */
async function onAction(a, v){
  try{
    switch(a){
      case 'go': S.page=v; render(); window.scrollTo(0,0); break;
      case 'collapse':
        if(matchMedia('(max-width:860px)').matches) document.body.classList.toggle('open-nav');
        else document.body.classList.toggle('folded');
        break;
      case 'tag': S.tagFilter=(S.tagFilter===v?'':v); if(S.page==='sessions'||S.page==='connect') S.page='library'; render(); break;
      case 'clearTag': S.tagFilter=''; render(); break;
      case 'clearFilters': S.tagFilter=''; S.typeFilter=''; S.onlyFlagged=false; S.query=''; render(); break;
      case 'dtab': S.discoverTab=v; render(); break;
      case 'ltab': S.libTab=v; render(); break;
      case 'sort': S.order=(S.order==='newest'?'oldest':'newest'); render(); break;
      case 'toggleFlagged': S.onlyFlagged=!S.onlyFlagged; S.discoverTab='pending'; render(); break;
      case 'startReview': {
        S.discoverTab='pending';
        const first=filteredUnits('pending')[0];
        if(first) await openUnitSheet(first.unit_id,'detail');
        else notify('当前没有待确认的经验');
        break;
      }
      case 'batchApprove': {
        const res=await api('/api/inbox/batch-approve',{method:'POST',body:{}});
        await refreshAll();
        notify('已一键收录 '+res.approved+' 条安全经验到经验库');
        break;
      }
      case 'openUnit': await openUnitSheet(v,'detail'); break;
      case 'handoff': await openUnitSheet(v,'handoff'); break;
      case 'restore':
        await api('/api/vault/'+encodeURIComponent(v),{method:'PATCH',body:{review_status:'pending'}});
        await refreshAll(); notify('已恢复到待确认'); break;
      case 'sheetTab':
        if(v==='files' && S.sheetUnit){
          S.sheetTab='files';
          S.sheetFilesCache=await api('/api/vault/'+encodeURIComponent(S.sheetUnit.metadata.unit_id)+'/files');
          renderUnitSheet();
        } else {
          S.sheetTab=v; renderUnitSheet();
        }
        break;
      case 'backToDetail': S.sheetTab='detail'; renderUnitSheet(); break;
      case 'toggleSheetPreview': S.sheetSharePreview=!S.sheetSharePreview; renderUnitSheet(); break;
      case 'pickFile': S.sheetFileName=v; renderUnitSheet(); break;
      case 'openUnitFolder':
        if(S.sheetFilesCache?.unitDir) await api('/api/fs/open',{method:'POST',body:{path:S.sheetFilesCache.unitDir}});
        notify('已在系统文件管理器打开目录'); break;
      case 'copySkill':
        await navigator.clipboard.writeText(S.sheetUnit?.skillMarkdown||'');
        notify('已复制 Skill 规则到剪贴板'); break;
      case 'redactFlag': {
        const [idxStr, addStr]=v.split(':');
        const f=S.sheetUnit?.flags?.[Number(idxStr)];
        if(!f) break;
        await api('/api/inbox/'+encodeURIComponent(S.sheetUnit.metadata.unit_id)+'/redact-term',{
          method:'POST',body:{rawTerm:f.raw,placeholder:f.placeholder,addToGlobalTerms:addStr==='1'}
        });
        await refreshAll();
        await openUnitSheet(S.sheetUnit.metadata.unit_id,'detail');
        notify(addStr==='1'?'已替换并加入全局敏感词库':'已替换为占位符 '+f.placeholder);
        break;
      }
      case 'redactAllFlags': {
        const uid=S.sheetUnit?.metadata?.unit_id;
        for(const f of (S.sheetUnit?.flags||[])){
          await api('/api/inbox/'+encodeURIComponent(uid)+'/redact-term',{
            method:'POST',body:{rawTerm:f.raw,placeholder:f.placeholder,addToGlobalTerms:false}
          });
        }
        await refreshAll();
        await openUnitSheet(uid,'detail');
        notify('已一键替换全部标黄隐私词');
        break;
      }
      case 'sheetStatus': {
        const uid=S.sheetUnit.metadata.unit_id;
        await api('/api/vault/'+encodeURIComponent(uid),{
          method:'PATCH',body:{review_status:v,user_approved:v==='approved'}
        });
        sheet.close();
        await refreshAll();
        notify(v==='approved'?'已收录到经验库':v==='rejected'?'已忽略，可在「已忽略」恢复':'已移回待确认');
        break;
      }
      case 'sheetPrivateKeep': {
        const uid=S.sheetUnit.metadata.unit_id;
        await api('/api/vault/'+encodeURIComponent(uid),{
          method:'PATCH',body:{review_status:'approved',user_approved:true,privacy_level:'private'}
        });
        sheet.close();
        await refreshAll();
        notify('已标为仅本机自用并收录');
        break;
      }
      case 'exportOneMd':
        saveText(safeFile(S.sheetUnit.metadata.title)+'.md', S.sheetUnit.experienceMarkdown);
        notify('已导出 Markdown'); break;
      case 'copyHandoff':
        await navigator.clipboard.writeText($('#hoText').value);
        notify('已复制交接上下文，可直接粘贴给 AI 助手'); break;
      case 'exportHandoff':
        saveText('AI-Context-'+safeFile(S.sheetUnit.metadata.title)+'.md', $('#hoText').value);
        notify('已导出交接文字'); break;
      case 'byTask': openByTaskDrawer(); break;
      case 'applyHandoff': {
        const task=$('#btGoal')?.value||'';
        const b=await api('/api/vault/'+encodeURIComponent(v));
        S.sheetUnit=b; S.sheetTab='handoff';
        renderHandoffSheet(task, false);
        break;
      }
      case 'closeSheet': sheet.close(); break;
      case 'closeModal': modal.close(); break;
      case 'search': openSearchModal(); break;
      case 'pickSearch': modal.close(); await openUnitSheet(v,'detail'); break;
      case 'openCheckup': await openCheckupModal(); break;
      case 'openSettings': case 'openVaultMgr': openSettingsModal(); break;
      case 'openVaultOs':
        await api('/api/fs/open',{method:'POST',body:{path:$('#mVault')?.value||S.config.vaultDir}});
        notify('已在系统文件管理器打开资产目录'); break;
      case 'browseVault': await openDirPickerModal('settings'); break;
      case 'browseScanDir': await openDirPickerModal('scan'); break;
      case 'browseExport': await openDirPickerModal('export'); break;
      case 'dirEnter': await browseDir(v); break;
      case 'dirUp': await browseDir(S.dirParent===null?'':S.dirParent); break;
      case 'dirOk': {
        const chosen=$('#dpCur')?.value.trim();
        if(!chosen) break;
        modal.close();
        if(S.dirTarget==='scan'){ S.scanPath=chosen; render(); }
        else if(S.dirTarget==='export'){ openExportModal('pack'); $('#expDir').value=chosen; }
        else { openSettingsModal(); $('#mVault').value=chosen; }
        break;
      }
      case 'testConn': {
        $('#mTestOut').textContent='正在测试连通性…';
        const r=await api('/api/test-connection',{
          method:'POST',
          body:{provider:$('#mProv').value,baseUrl:$('#mBase').value.trim(),model:$('#mSmart').value.trim(),apiKey:$('#mKey').value.trim()||undefined}
        });
        $('#mTestOut').textContent=r.ok?('✅ 连通成功 ('+r.latencyMs+'ms): '+r.reply):('❌ '+r.error);
        break;
      }
      case 'fetchModels': {
        $('#mTestOut').textContent='正在拉取 /models…';
        const r=await api('/api/models',{
          method:'POST',
          body:{provider:$('#mProv').value,baseUrl:$('#mBase').value.trim(),apiKey:$('#mKey').value.trim()||undefined}
        });
        const dl=$('#mModelList');
        if(dl && r.models.length) dl.innerHTML=r.models.map(id=>'<option value="'+esc(id)+'"></option>').join('');
        $('#mTestOut').textContent=r.models.length?('✅ 拉取到 '+r.models.length+' 个模型'):'该端点未返回列表，可手动输入任意 Model ID';
        break;
      }
      case 'saveSettings': {
        const newVault=$('#mVault').value.trim();
        const oldVault=S.config.vaultDir;
        await api('/api/config',{
          method:'POST',
          body:{
            provider:$('#mProv').value,
            baseUrl:$('#mBase').value.trim(),
            fastModel:$('#mFast').value.trim(),
            smartModel:$('#mSmart').value.trim(),
            maxBudgetUsd:Number($('#mBudget').value)||2.0,
            customRedactTerms:$('#mTerms').value.split(/[,，]/).map(s=>s.trim()).filter(Boolean),
            vaultDir:oldVault,
            apiKey:$('#mKey').value.trim()||undefined,
          }
        });
        if(newVault && newVault!==oldVault){
          const mig=await api('/api/vault/migrate',{method:'POST',body:{newVaultDir:newVault,migrateExisting:$('#mMigrate').checked}});
          notify('设置已保存，已迁移 '+mig.migration.movedUnits+' 份经验到新目录');
        } else {
          notify('模型与隐私设置已安全保存');
        }
        modal.close();
        await refreshAll();
        break;
      }
      case 'pickSource': {
        const src=S.discoveredSources[Number(v)];
        if(src){S.scanPath=src.path; render();}
        break;
      }
      case 'runScan': {
        if(!S.scanPath.trim()){notify('请先填写或选择本地日志目录');return;}
        const hint=$('#scanHint');if(hint) hint.textContent='正在扫描与本地脱敏预检…';
        const r=await api('/api/scan',{method:'POST',body:{targetPath:S.scanPath.trim(),gitRepo:S.gitRepo.trim()||undefined}});
        S.scannedItems=r.items||[];
        render();
        notify('扫描完成：发现 '+S.scannedItems.length+' 段会话');
        break;
      }
      case 'previewRaw': await openRawPreviewModal(v); break;
      case 'distillDry':
        await startDistill([...document.querySelectorAll('.s-chk:checked')].map(c=>c.value), true); break;
      case 'distillLlm':
        await startDistill([...document.querySelectorAll('.s-chk:checked')].map(c=>c.value), false); break;
      case 'distillTop3':
        await startDistill((S.checkup?.topRecommended||[]).slice(0,3).map(c=>c.sessionId), false); break;
      case 'cancelJob':
        if(S.activeJob) await api('/api/distill/jobs/'+encodeURIComponent(S.activeJob.id)+'/cancel',{method:'POST'});
        notify('已发送中止指令'); break;
      case 'refreshTopics':
        S.topics=await api('/api/topics'); render(); notify('专题聚类已刷新'); break;
      case 'synthTopic': {
        const sug=S.topics.suggestions[Number(v)];
        if(!sug) break;
        notify('正在合成专题手册，请稍候…');
        await api('/api/topics/synthesize',{method:'POST',body:{unitIds:sug.unitIds,title:sug.suggestedTitle,useLlm:true}});
        await refreshAll();
        notify('专题手册已合成并落盘到 vault/topics/');
        break;
      }
      case 'exportTopic': {
        const h=S.topics.handbooks[Number(v)];
        if(h){saveText(safeFile(h.title)+'.md', h.handbook_markdown); notify('已导出专题手册');}
        break;
      }
      case 'refreshMcp':
        S.mcp=await api('/api/mcp/tools'); render(); notify('已刷新本机工具检测'); break;
      case 'toggleMcp': {
        const [toolId, enStr]=v.split(':');
        const r=await api('/api/mcp/toggle',{method:'POST',body:{toolId,enable:enStr==='true'}});
        S.mcp=await api('/api/mcp/tools'); render();
        notify((enStr==='true'?'已写入 MCP 配置：':'已移除 MindPack：')+r.configPath);
        break;
      }
      case 'openExport': openExportModal(v); break;
      case 'doExport': {
        const skillsOnly=v==='1';
        const outDir=$('#expDir').value.trim();
        if(!outDir){notify('请填写导出目录');return;}
        $('#expMsg').textContent='正在导出…';
        const r=await api('/api/export',{
          method:'POST',
          body:{
            outDir,skillsOnly,
            passphrase:$('#expPwd')?.value||undefined,
            generalizeForSharing:$('#expGen')?$('#expGen').checked:true,
            onlyApproved:$('#expOnlyApp')?.checked||false,
          }
        });
        $('#expMsg').innerHTML=skillsOnly
          ?'✅ 已导出 '+r.exportedFiles.length+' 个 SKILL.md！'
          :'✅ 已导出 '+r.exportedUnits+' 份单元（泛化脱敏='+r.generalized+'，加密='+r.encrypted+'）！';
        notify('导出成功');
        break;
      }
    }
  }catch(err){
    notify('操作失败：'+(err?.message||String(err)));
  }
}

document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');
  if(b) onAction(b.dataset.a, b.dataset.v||'');
});
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!sheet.open&&!modal.open){
    e.preventDefault();openSearchModal();
  }
});
for(const d of [sheet,modal]){
  d.addEventListener('click',e=>{
    if(e.target===d){
      const r=d.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) d.close();
    }
  });
}

refreshAll().then(()=>{
  if(!S.hasApiKey && S.units.length===0) openCheckupModal();
});
</script>
</body>
</html>`;
}
