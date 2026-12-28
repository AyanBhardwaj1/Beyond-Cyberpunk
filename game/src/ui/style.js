// All the interface styling. --u is one design pixel at 1440x900 and follows the window. Ivory text, amber light, deep teal ground.
export const FONT = 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@400..700&display=swap';
export const CSS = `
#ui{position:fixed;inset:0;pointer-events:none;--ivory:#f3ede2;--dim:#b4bfba;--amber:#ffb45c;--hot:#ffe3b4;--ground:5,20,25;--coral:#ff8169;--choir:#6fe3e6;
--u:clamp(.8px,min(100vw/1440,100vh/900),1.9px);font:400 calc(18*var(--u))/1.45 'Atkinson Hyperlegible Next','Atkinson Hyperlegible','Avenir Next','Segoe UI',system-ui,'Helvetica Neue',Arial,sans-serif;color:var(--ivory);-webkit-font-smoothing:antialiased;user-select:none;-webkit-user-select:none}
:where(#ui) *{box-sizing:border-box}:where(#ui) :where(p,h1,h2,h3,ul){margin:0;padding:0;font:inherit;list-style:none}
#ui.still *,#ui.cut *{transition:none!important;animation:none!important}
#ui kbd{display:inline-flex;align-items:center;justify-content:center;min-width:1.75em;height:1.75em;padding:0 .42em;margin:0 .12em;font:600 .86em/1 inherit;font-family:inherit;color:#0a1d22;background:var(--ivory);border-radius:.32em;box-shadow:0 .14em 0 #8d948d;vertical-align:.02em;white-space:nowrap}
#ui .set{white-space:nowrap}#ui kbd.wide{padding:0 .65em}#ui kbd.stick{border-radius:50%;min-width:1.9em;height:1.9em}
#ui .face,#ui .point{height:1.75em;width:auto;vertical-align:-.45em;margin:0 .18em;overflow:visible}#ui .face circle{fill:none;stroke:var(--ivory);stroke-width:1.6}#ui .face .on,#ui .point .on{fill:var(--amber);stroke:none}#ui .point rect{fill:rgba(var(--ground),.5);stroke:var(--ivory);stroke-width:2}

/* ---------- in play. The display has its own unit, which follows the window all the way down */
.hud,.subs{--u:clamp(.5px,min(100vw/1440,100vh/900),2.2px)}
.hud{font-size:max(11.5px,calc(18*var(--u)))}.hud>*{position:absolute;opacity:0;visibility:hidden}
.gauge{left:calc(20*var(--u));bottom:calc(18*var(--u));width:calc(112*var(--u));height:calc(134*var(--u));background:radial-gradient(closest-side,rgba(var(--ground),.62),rgba(var(--ground),.34) 58%,transparent)}
.gauge svg{position:absolute;inset:calc(14*var(--u));width:calc(84*var(--u));height:calc(106*var(--u));overflow:visible}.gauge path{fill:none;stroke-linecap:round}
.gauge .shell{stroke:rgba(243,237,226,.24);stroke-width:3}.gauge .life{stroke:var(--ivory);stroke-width:6;stroke-linecap:butt}.gauge .tube{stroke:rgba(255,180,92,.26);stroke-width:4}.gauge .glow{stroke:rgba(255,150,60,.5);stroke-width:13;stroke-linecap:butt;filter:blur(5px)}.gauge .lum{stroke:var(--amber);stroke-width:7;stroke-linecap:butt}
.gauge.low .life{stroke:var(--coral)}.gauge.dry .lum,.gauge.dry .tube{stroke:var(--coral)}
.goal{left:calc(34*var(--u));top:calc(30*var(--u));max-width:max(190px,calc(436*var(--u)));padding:calc(10*var(--u)) calc(44*var(--u)) calc(11*var(--u)) calc(20*var(--u));font-size:max(12px,calc(20*var(--u)));font-weight:500;line-height:1.32;background:linear-gradient(90deg,rgba(var(--ground),.84),rgba(var(--ground),.78) calc(100% - 46*var(--u)),transparent)}
.goal i{position:absolute;left:0;top:0;bottom:0;width:calc(3*var(--u));background:var(--amber);box-shadow:0 0 calc(12*var(--u)) rgba(255,150,60,.8);transform-origin:50% 0}.goal b{display:block;margin-top:calc(2*var(--u));font-weight:700;font-size:1.25em;line-height:1.15;color:var(--amber);font-variant-numeric:tabular-nums}.goal b:empty{display:none}.goal[data-k=late] b{color:var(--coral)}.goal[data-k=late] i,.goal[data-k=failed] i{background:var(--coral);box-shadow:none}.goal[data-k=done] i{background:var(--hot)}
.place{left:0;top:0;width:0;height:0}.place i{position:absolute;left:max(-1px,calc(-1.5*var(--u)));bottom:0;width:max(2px,calc(3*var(--u)));height:calc(24*var(--u));background:var(--amber);box-shadow:0 0 0 1px rgba(var(--ground),.6),0 0 calc(12*var(--u)) rgba(255,160,70,.8)}.place b{position:absolute;left:0;bottom:calc(29*var(--u));transform:translateX(-50%);padding:calc(1*var(--u)) calc(8*var(--u)) calc(2*var(--u));font-size:max(11px,calc(15.5*var(--u)));font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap;background:rgba(var(--ground),.8);border-radius:calc(3*var(--u));transition:opacity .25s}
.place.bare b{opacity:0}.place[data-k=call] i{background:var(--ivory);box-shadow:0 0 0 1px rgba(var(--ground),.6),0 0 calc(10*var(--u)) rgba(243,237,226,.6)}.place[data-k=event] i{background:var(--coral);box-shadow:0 0 0 1px rgba(var(--ground),.6),0 0 calc(12*var(--u)) rgba(255,110,80,.8)}.place[data-k=log] i{background:var(--choir);height:calc(14*var(--u));box-shadow:0 0 0 1px rgba(var(--ground),.6),0 0 calc(10*var(--u)) rgba(80,220,230,.7)}
.arc{left:50%;top:calc(18*var(--u));width:calc(200*var(--u));height:calc(74*var(--u));margin-left:calc(-100*var(--u))}
.aim{left:0;top:0;width:calc(220*var(--u));height:calc(220*var(--u));margin:calc(-110*var(--u)) 0 0 calc(-110*var(--u))}
.blow{left:0;top:0;width:0;height:0}.blow b{position:absolute;left:calc(-2.5*var(--u));bottom:0;width:calc(5*var(--u));height:calc(44*var(--u));background:var(--coral);box-shadow:0 0 0 1.5px rgba(var(--ground),.65),0 0 14px rgba(255,110,80,.75);transform-origin:50% 100%}.blow[data-k=yes] b{background:var(--choir);box-shadow:0 0 0 1.5px rgba(var(--ground),.65),0 0 14px rgba(80,220,230,.7)}.blow[data-k=perfect] b{background:#ffd88a;box-shadow:0 0 0 1.5px rgba(var(--ground),.65),0 0 14px rgba(255,200,110,.7)}.blow[data-k=no] b{left:calc(-6*var(--u));width:calc(12*var(--u));background:rgba(var(--ground),.35);border:3px solid var(--coral)}.blow.now b{background:#fff;box-shadow:0 0 0 1.5px rgba(var(--ground),.65),0 0 20px #fff}
.hint{right:calc(24*var(--u));bottom:calc(24*var(--u));width:max-content;max-width:max(176px,calc(336*var(--u)));padding:calc(9*var(--u)) calc(18*var(--u)) calc(10*var(--u)) calc(17*var(--u));font-size:max(11.5px,calc(17.5*var(--u)));line-height:1.75;text-wrap:pretty;background:rgba(var(--ground),.8);border-radius:0 calc(4*var(--u)) calc(4*var(--u)) 0}
.hint i{position:absolute;left:0;top:0;bottom:0;width:max(2px,calc(3*var(--u)));background:rgba(255,180,92,.34)}.hint u{position:absolute;left:0;top:0;bottom:0;width:max(2px,calc(3*var(--u)));background:var(--hot);box-shadow:0 0 calc(14*var(--u)) calc(1*var(--u)) rgba(255,160,70,.9);transform-origin:50% 100%;transform:scaleY(0)}
.ask{left:0;top:0;padding:calc(5*var(--u)) calc(14*var(--u)) calc(6*var(--u)) calc(8*var(--u));white-space:nowrap;font-size:max(11.5px,calc(17*var(--u)));background:rgba(var(--ground),.8);border-radius:calc(4*var(--u))}
.edge{inset:0;background:radial-gradient(ellipse 72% 74% at 50% 50%,transparent 34%,rgba(3,13,17,.5) 66%,rgba(3,13,17,.97) 100%)}
.fps{right:calc(16*var(--u));top:calc(12*var(--u));padding:calc(3*var(--u)) calc(10*var(--u));font-size:max(11px,calc(14.5*var(--u)));font-variant-numeric:tabular-nums;background:rgba(var(--ground),.78);border-radius:calc(3*var(--u))}

/* ---------- words */
.subs{position:absolute;left:0;right:0;bottom:calc(34*var(--u));display:flex;flex-direction:column;align-items:center;z-index:6;--s:21}
.subs[data-size=small]{--s:17.5}.subs[data-size=large]{--s:29}
.subs p{max-width:calc(690*var(--u));font-size:max(12px,calc(var(--s)*var(--u)));font-weight:500;line-height:1.62;text-align:center;text-wrap:balance}.subs p:empty,.subs.mute p{display:none}.subs.demo{align-items:flex-end;right:4.4vw;left:auto;width:47vw;bottom:calc(36*var(--u))}.subs.demo span{background:rgb(18,42,49)}
.subs span{padding:.2em .6em .26em;background:rgba(var(--ground),.86);-webkit-box-decoration-break:clone;box-decoration-break:clone;border-radius:calc(3*var(--u))}
.subs b{font-weight:700;color:var(--amber);margin-right:.55em}.subs .far b{color:#d5dfc9}.subs .choir b{color:var(--choir)}.subs .reid b{color:var(--ivory)}
.shut{position:absolute;inset:0;overflow:hidden;visibility:hidden;z-index:4}.shut div{position:absolute;top:0;bottom:0;width:50.2%;background:#030d11}.shut .l{left:0;transform:translateX(-101%)}.shut .r{right:0;transform:translateX(101%)}
.shut i{position:absolute;left:50%;top:0;bottom:0;width:calc(3*var(--u));margin-left:calc(-1.5*var(--u));background:var(--hot);box-shadow:0 0 calc(22*var(--u)) calc(3*var(--u)) rgba(255,160,70,.75);opacity:0}

/* ---------- title, pause and their panels */
.front{position:absolute;inset:0;z-index:5;pointer-events:auto;overflow:hidden;--w:min(48vw,82vh);--x:calc(6.5vw + var(--w)*.551);transition:opacity .5s ease,visibility 0s}
.front[data-mode=off]{opacity:0;visibility:hidden;pointer-events:none;transition:opacity .55s ease,visibility 0s .55s}
.front[data-mode=pause]{--x:max(calc(40*var(--u)),13vw)}.front.open{--x:max(calc(20*var(--u)),4.4vw)}
.veil{position:absolute;inset:0;background:linear-gradient(90deg,rgba(var(--ground),.9),rgba(var(--ground),.78) 36%,rgba(var(--ground),.22) 68%,rgba(var(--ground),.06));transition:background-color .9s ease}
.front[data-mode=load] .veil{background-color:rgb(var(--ground))}.front[data-mode=pause] .veil{background:linear-gradient(90deg,rgba(var(--ground),.94),rgba(var(--ground),.8) 40%,rgba(var(--ground),.42))}.front.open .veil{background:rgba(var(--ground),.93)}
.beam{position:absolute;left:0;top:0;bottom:0;width:calc(3.5*var(--u));margin-left:calc(-1.75*var(--u));transform:translateX(var(--x));transition:transform .55s cubic-bezier(.3,.8,.2,1);background:rgba(255,180,92,.2)}
.front[data-mode=off] .beam{transform:translateX(var(--x)) scaleX(7);opacity:0;transition:transform .5s ease-out,opacity .45s}
.beam .fill{position:absolute;inset:0;transform-origin:50% 100%;transition:transform .4s ease-out;background:linear-gradient(180deg,rgba(255,180,92,.15),var(--amber) 16%,var(--amber) 84%,rgba(255,180,92,.15));box-shadow:0 0 calc(20*var(--u)) rgba(255,146,54,.55)}
.beam .spark{position:absolute;left:calc(-1.75*var(--u));top:0;width:calc(7*var(--u));height:calc(34*var(--u));margin-top:calc(-17*var(--u));background:#fff4de;box-shadow:0 0 calc(20*var(--u)) calc(4*var(--u)) rgba(255,176,86,.9);opacity:0;transition:transform .2s cubic-bezier(.2,.8,.2,1),opacity .2s}
.front.lit .spark{opacity:1}
.home{position:absolute;left:var(--x);right:0;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding-bottom:3vh;transition:opacity .25s}
.front.open .home{opacity:0;visibility:hidden}
.word{width:var(--w);margin-left:calc(var(--w)*-.5502);margin-bottom:calc(44*var(--u))}.mark{display:block;width:100%;height:auto;overflow:visible}.mark .half{stroke:#93a7a6}.mark .light{stroke:var(--amber)}
.front[data-mode=pause] .word,.front:not([data-mode=pause]) .stop{display:none}
.stop{padding:0 6vw calc(26*var(--u)) calc(30*var(--u))}.stop h1{font-size:calc(46*var(--u));font-weight:600;line-height:1.1;letter-spacing:-.01em}.stop p{margin-top:calc(12*var(--u));max-width:30em;font-size:calc(19*var(--u));color:var(--dim)}
.home nav{display:flex;flex-direction:column;align-items:stretch;min-width:calc(330*var(--u));transition:opacity .5s .15s}
.front button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;text-align:left}
.home nav button{padding:calc(9*var(--u)) calc(60*var(--u)) calc(10*var(--u)) calc(30*var(--u));font-size:calc(27*var(--u));font-weight:500;line-height:1.3;color:#dcdbd1;transition:color .15s,padding .2s}
.home nav button:focus{outline:none;color:var(--hot);padding-left:calc(38*var(--u));background:linear-gradient(90deg,rgba(255,180,92,.24),rgba(255,180,92,.07) 55%,transparent)}
.wait{position:absolute;left:var(--x);margin-left:calc(30*var(--u));top:calc(50% + 90*var(--u));font-size:calc(19*var(--u));color:var(--dim);font-variant-numeric:tabular-nums}
.front:not([data-mode=load]) .wait{display:none}.front[data-mode=load] nav{opacity:0;visibility:hidden}

.panel{position:absolute;left:var(--x);right:0;top:0;bottom:0;display:none;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(255,180,92,.5) transparent;padding:calc(34*var(--u)) max(4vw,calc(24*var(--u))) calc(40*var(--u)) calc(30*var(--u))}
.panel.on{display:block}.panel .top{display:flex;align-items:center;justify-content:flex-end;gap:calc(12*var(--u));margin-bottom:calc(20*var(--u))}.panel h2{margin-right:auto;font-size:calc(38*var(--u));font-weight:600;line-height:1.15;letter-spacing:-.01em}
.panel h3{font-size:calc(21*var(--u));font-weight:600;color:var(--hot);padding:0 0 calc(7*var(--u)) calc(14*var(--u))}.panel h3.more{padding-top:calc(24*var(--u))}
.front .act{padding:calc(8*var(--u)) calc(18*var(--u)) calc(9*var(--u));border-radius:calc(4*var(--u));background:rgba(243,237,226,.1);white-space:nowrap}.front .act:hover{background:rgba(243,237,226,.18)}
.front .act:focus-visible,.panel input:focus-visible+span,.panel input[type=range]:focus-visible{outline:calc(2.5*var(--u)) solid var(--amber);outline-offset:calc(3*var(--u))}
.sets{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,calc(470*var(--u))),1fr));gap:calc(26*var(--u)) calc(56*var(--u));max-width:calc(1240*var(--u))}
.row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);align-items:center;gap:calc(18*var(--u));min-height:calc(50*var(--u));padding:calc(4*var(--u)) calc(14*var(--u));margin-left:0;border-radius:calc(4*var(--u))}
.row:focus-within{background:linear-gradient(90deg,rgba(255,180,92,.17),rgba(255,180,92,.05))}.row small{display:block;font-size:calc(15.5*var(--u));line-height:1.3;color:var(--dim)}
.slide{display:flex;align-items:center;gap:calc(14*var(--u))}.slide output{min-width:3.1em;text-align:right;font-variant-numeric:tabular-nums}
.panel input[type=range]{appearance:none;-webkit-appearance:none;flex:1;min-width:0;height:calc(28*var(--u));margin:0;background:none;cursor:pointer;border-radius:3px}
.panel input[type=range]::-webkit-slider-runnable-track{height:calc(4*var(--u));background:linear-gradient(90deg,var(--amber) var(--v,50%),rgba(243,237,226,.3) var(--v,50%));border-radius:2px}
.panel input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:calc(8*var(--u));height:calc(24*var(--u));margin-top:calc(-10*var(--u));background:#fff4de;border-radius:2px;box-shadow:0 0 calc(10*var(--u)) rgba(255,160,70,.8)}
.panel input[type=range]::-moz-range-track{height:calc(4*var(--u));background:rgba(243,237,226,.3)}.panel input[type=range]::-moz-range-progress{height:calc(4*var(--u));background:var(--amber)}.panel input[type=range]::-moz-range-thumb{width:calc(8*var(--u));height:calc(24*var(--u));border:0;border-radius:2px;background:#fff4de}
.pick{display:flex;flex-wrap:wrap;gap:calc(4*var(--u))}.pick label{position:relative;cursor:pointer}.pick input{position:absolute;inset:0;opacity:0;margin:0;width:100%;height:100%;cursor:pointer}
.pick span{display:block;padding:calc(5*var(--u)) calc(14*var(--u)) calc(6*var(--u));border-radius:calc(4*var(--u));color:#d3d5cc}.pick label:hover span{background:rgba(243,237,226,.12)}.pick input:checked+span{background:var(--amber);color:#1b1206;font-weight:600}
.last{margin-top:calc(22*var(--u));display:flex;gap:calc(12*var(--u));flex-wrap:wrap;padding-left:calc(14*var(--u))}

.rules{display:grid;grid-template-columns:repeat(auto-fit,minmax(calc(216*var(--u)),1fr));gap:calc(8*var(--u)) calc(30*var(--u));max-width:calc(1180*var(--u));margin:calc(22*var(--u)) 0 0;padding-left:calc(14*var(--u))}.rules li{line-height:1.42}.rules b{color:var(--hot);font-weight:600}
.hands{display:none;gap:calc(26*var(--u)) calc(44*var(--u));align-items:flex-start;flex-wrap:wrap;margin-top:calc(16*var(--u));padding-left:calc(14*var(--u))}.hands.on{display:flex}.hands h3{padding-left:0}
.board{display:grid;gap:calc(6*var(--u));grid-template-columns:repeat(12,calc(41*var(--u)))}.board div{grid-column:span 2;height:calc(54*var(--u));padding:calc(4*var(--u)) calc(8*var(--u));border-radius:calc(6*var(--u));border:1px solid rgba(243,237,226,.16);color:rgba(243,237,226,.34);font-size:calc(15*var(--u));line-height:1.25;font-weight:600;white-space:nowrap}
.board .k{background:rgba(243,237,226,.93);border-color:transparent;color:#0b2026;box-shadow:0 calc(3*var(--u)) 0 #8d948d}.board .k em{display:block;font-style:normal;font-weight:500;font-size:calc(15.5*var(--u));color:#4a3208}.board .k.hot{background:var(--amber);box-shadow:0 calc(3*var(--u)) 0 #a96a22}.board .s3{grid-column:span 3}.board .s1{grid-column:span 1;padding:calc(4*var(--u)) calc(4*var(--u))}.board .s6{grid-column:span 6}
.track{width:calc(330*var(--u));height:calc(228*var(--u));border-radius:calc(16*var(--u));border:calc(2*var(--u)) solid rgba(243,237,226,.55);padding:calc(18*var(--u)) calc(20*var(--u));display:flex;flex-direction:column;justify-content:space-between;background:rgba(243,237,226,.05)}
.track p,.keys p{display:flex;align-items:center;gap:calc(12*var(--u))}.track svg,.keys svg{flex:none}.keys{display:grid;grid-template-columns:repeat(2,minmax(calc(250*var(--u)),auto));gap:calc(9*var(--u)) calc(40*var(--u))}.keys p>span:first-child{min-width:calc(66*var(--u));text-align:center;font-size:calc(17*var(--u))}.keys.one{grid-template-columns:auto}.keys.one p>span:first-child{min-width:calc(140*var(--u));text-align:left}.tip{max-width:calc(330*var(--u));margin-top:calc(14*var(--u));line-height:1.42}.tip b{color:var(--hot);font-weight:600}
.sorry{position:absolute;left:var(--x);top:50%;transform:translateY(-50%);padding:0 6vw 0 calc(30*var(--u));max-width:44em;display:none}.sorry.on{display:block}.sorry h1{font-size:calc(38*var(--u));font-weight:600;line-height:1.15}.sorry p{margin:calc(14*var(--u)) 0;color:var(--dim);user-select:text;-webkit-user-select:text}
@media (max-width:860px){.board{grid-template-columns:repeat(12,calc(36*var(--u)))}}
`;
