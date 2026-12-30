(() => {
  const root = document.documentElement, title = document.title;
  const menu = document.querySelector('#menu'), nav = document.querySelector('#nav');
  const lang = document.querySelector('#language');
  function sync() {
    const zh = root.lang === 'zh-CN';
    document.title = zh ? document.querySelector('title').dataset.cn : title;
    nav.setAttribute('aria-label', zh ? '主导航' : 'Main');
    lang.setAttribute('aria-label', zh ? 'Switch to English' : '切换至中文');
  }
  function expand(open) {
    menu.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open',open);
  }
  menu.onclick = () => expand(!nav.classList.contains('open'));
  document.addEventListener('click', e => {if(!e.target.closest('header'))expand(false)});
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape' && nav.classList.contains('open')) { expand(false); menu.focus(); }
  });
  lang.onclick = () => {
    const zh = root.lang !== 'zh-CN';
    root.lang = zh ? 'zh-CN' : 'en';
    try {localStorage.setItem('bw-lang',zh?'zh':'en')} catch {}
    sync();
  };
  window.addEventListener('pageshow', () => {
    try {root.lang=localStorage.getItem('bw-lang')==='zh'?'zh-CN':'en'} catch {}
    expand(false); sync();
  });
  sync();
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const reveal = new IntersectionObserver(entries => entries.forEach(entry => {
      if(entry.isIntersecting) {
        entry.target.animate?.([{opacity:.35,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'});
        reveal.unobserve(entry.target);
      }
    }));
    document.querySelectorAll('article').forEach(el => reveal.observe(el));
  }
})();

// Aortic bifurcation. The moving tracers illustrate direction, not measured flow.
(() => {
  const host = document.querySelector('#instrument .art');
  if (!host) return;
  const canvas = document.createElement('canvas');
  const c = canvas.getContext('2d');
  if (!c) return;
  host.append(canvas);
  const { PI, sin, cos, exp } = Math;
  const tau = 2 * PI;
  const mix = (a, b, f) => a + (b-a)*f;
  const clamp = v => Math.min(1, Math.max(0, v));
  const smooth = v => v*v*(3-2*v);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'flow-toggle';
  host.parentElement.querySelector('figcaption').append(button);
  let playing = !motion.matches;
  try {
    if (sessionStorage.getItem('bw-flow') === 'paused') playing = false;
  } catch {}
  let active = !('IntersectionObserver' in window);
  let time = 0, last = null, raf = null;
  const grid = document.createElement('canvas');
  function drawGrid() {
    const c = grid.getContext('2d');
    c.scale(grid.width/540,grid.height/455);
    function line(x,y,X,Y) { c.beginPath(); c.moveTo(x,y); c.lineTo(X,Y); c.stroke(); }
    function arc(x,y,r) { c.beginPath(); c.arc(x,y,r,0,tau); c.stroke(); }
    c.lineWidth=.75;
    c.strokeStyle='#bad9d5';arc(273,226,193);
    c.setLineDash([1.1,4.5]);arc(273,226,213);arc(273,226,153);
    line(24,226,520,226);line(273,4,273,446);
    c.setLineDash([]); c.strokeStyle='#79a9a4';
    for(const [x,y] of [[80,226],[466,226],[273,33],[273,419],[63,60],[480,386]]) {
      line(x-5,y,x+5,y);line(x,y-5,x,y+5);
    }
    for(let i=0;i<144;i++){
      const a=i*tau/144;
      if(i>10 && i<55 || i>88 && i<132)continue;
      const r=i%6?210:205;
      line(273+r*cos(a),226+r*sin(a),273+213*cos(a),226+213*sin(a));
    }
  }

  // Precompute the projected helical paths and vessel cross sections.
  // A travelling pulse changes their radius around the local centreline.
  const steps = 80, fork = 42, strands = 96;
  const rings = [1,-1].map(side => Array.from({length:steps+1}, (_,k) => {
    const t = k/steps;
    const u = clamp((t-fork/steps)/(1-fork/steps)), f = smooth(u);
    const x = 319 - 66*t - 27*sin(t*PI*1.42) + side*(f*119+u*34) - 33*u;
    const y = 38 + 356*t + (side===1 ? -44 : 16)*f;
    const neck = 52 + 24*sin(PI*t*1.6)**2 - 13*exp(-(((t-.48)*7)**2));
    const r = mix(neck,side===1?32:37,smooth(clamp(u*3.9)));
    const tilt = mix(.2+.35*cos(t*PI*2.4),-side*.86,smooth(clamp(u*3.2)));
    const rotation = 1.1*sin(t*PI*1.43)-.62*t + side*smooth(clamp(u*2.9))*.88;
    const dx = new Float32Array(strands), dy = new Float32Array(strands);
    for (let i=0; i<strands; ++i) {
      const a = tau*i/strands + rotation;
      dx[i] = r*(cos(a)*cos(tilt)-.39*sin(a)*sin(tilt));
      dy[i] = r*(cos(a)*sin(tilt)+.39*sin(a)*cos(tilt));
    }
    return {x,y,dx,dy,r,tilt,rotation,scale:1};
  }));

  const pulse = phase => {
    const p = phase - Math.floor(phase);
    return exp(-(((p-.23)/.115)**2)) + .24*exp(-(((p-.49)/.13)**2));
  };
  let ink;
  function wire(phase) {
    for (const [branch, tube] of rings.entries()) {
      const start = branch ? fork : 0;
      for (let k=start; k<=steps; ++k) {
        const ring = tube[k];
        ring.scale = 1 + .055*pulse(phase-.25*k/steps);
      }
      for (let i=0; i<strands; ++i) {
        c.beginPath();
        for (let k=start; k<=steps; ++k) {
          const {x,y,dx,dy,scale} = tube[k];
          c.lineTo(x+dx[i]*scale,y+dy[i]*scale);
        }
        c.strokeStyle = ink;
        c.lineWidth = i%6 ? .86 : 1.35;
        c.stroke();
      }
      for (let k=start; k<=steps; ++k) {
        if (branch && k===fork) continue;
        const {x,y,r,scale,tilt} = tube[k], edge = k===0 || k===steps;
        c.beginPath();
        c.ellipse(x,y,r*scale,r*scale*.39,tilt,0,tau);
        c.lineWidth = edge ? 1.4 : .58;
        c.strokeStyle = edge ? '#076b6aaa' : '#0d777666';
        c.stroke();
      }
    }
  }

  // Follow interior streamlines, sharing the inlet and diverging at the fork.
  const streams = Array.from({length:16},(_,i) => {
    const branch = i%2, side = branch ? -1 : 1;
    const a = i*2.39996, depth = .24+.48*((i*7)%13)/12;
    const path = rings[branch].map(({x,y,r,tilt,rotation},k) => {
      const split = smooth(clamp((k-fork+15)/24));
      const angle = a+rotation*.67;
      const local = mix(side*.32+depth*.49*cos(angle),depth*cos(angle),split);
      const z = .37*depth*sin(angle);
      return [x+r*(local*cos(tilt)-z*sin(tilt)),y+r*(local*sin(tilt)+z*cos(tilt))];
    });
    return {path,offset:((i*7+.5)%16)/16,rate:.34+.025*((i>>1)%3),size:2.3+.45*(i%3)};
  });
  function sample(path,t) {
    const v = clamp(t)*steps, k = Math.min(steps-1,Math.floor(v));
    return [mix(path[k][0],path[k+1][0],v-k),mix(path[k][1],path[k+1][1],v-k)];
  }
  function flow(phase) {
    // Pulsatile speed remains positive over the whole cycle.
    const clock = time - .48*sin(tau*(phase-.24))/(tau*1.16);
    c.lineCap='round';
    for (const {path,rate,offset,size} of streams) {
      const t=(offset+rate*clock)%1;
      const alpha=clamp(t*14)*clamp((1-t)*14);
      const [x,y]=sample(path,t);
      const length = .038+.028*pulse(phase);
      const [x0,y0]=sample(path,t-length);
      const trail=c.createLinearGradient(x0,y0,x,y);
      trail.addColorStop(0,'#ffbb5c00');
      trail.addColorStop(1,'#e58423');
      c.globalAlpha=alpha;
      c.strokeStyle=trail;
      c.lineWidth=size*1.1;
      c.beginPath();
      for(let k=0;k<=6;k++) c.lineTo(...sample(path,t-length*(1-k/6)));
      c.stroke();
      const halo=c.createRadialGradient(x,y,0,x,y,size*3.4);
      halo.addColorStop(0,'#ffdc86cc');halo.addColorStop(1,'#ffc45800');
      c.fillStyle=halo;
      c.fillRect(x-size*3.4,y-size*3.4,size*6.8,size*6.8);
      c.beginPath();c.arc(x,y,size,0,tau);
      c.fillStyle='#fff6cf';c.fill();
      c.strokeStyle='#cc721c';c.lineWidth=1.25;c.stroke();
    }
    c.lineCap='butt';
    c.globalAlpha=1;
  }
  function draw() {
    c.clearRect(0,0,540,455);
    c.drawImage(grid,0,0,540,455);
    const phase=time*1.16;
    wire(phase);
    flow(phase);
  }
  function resize() {
    const s = Math.min(2.5,Math.max(1.25,devicePixelRatio*host.clientWidth/540));
    if(canvas.width===Math.round(540*s) && canvas.height===Math.round(455*s))return;
    canvas.width=grid.width=Math.round(540*s);
    canvas.height=grid.height=Math.round(455*s);
    c.setTransform(canvas.width/540,0,0,canvas.height/455,0,0);
    drawGrid();
    ink=c.createLinearGradient(0,10,0,433);
    ink.addColorStop(0,'#00676560');ink.addColorStop(.43,'#006863bb');
    ink.addColorStop(.65,'#0064639e');ink.addColorStop(1,'#02706a53');
    draw();
  }
  function tick(now) {
    if(last===null)last=now;
    const elapsed = now-last;
    if (elapsed>=32) {
      last=now;
      time+=Math.min(elapsed,100)/1000;
      draw();
    }
    raf=requestAnimationFrame(tick);
  }
  function schedule() {
    if (raf!==null) cancelAnimationFrame(raf);
    raf=last=null;
    if(playing && active && !document.hidden) raf=requestAnimationFrame(tick);
  }
  function updateButton() {
    const label = playing ? ['Pause','暂停'] : ['Play','播放'];
    const symbol = playing ? 'M4 3h3v10H4zM9 3h3v10H9z' : 'M4 2l10 6-10 6z';
    button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="currentColor"><path d="'+symbol+'"/></svg>'+
      '<span lang="en">'+label[0]+'</span><span lang="zh-CN">'+label[1]+'</span>';
  }
  button.addEventListener('click',()=>{
    playing=!playing;
    try { sessionStorage.setItem('bw-flow',playing?'playing':'paused'); } catch {}
    updateButton(); schedule();
  });
  motion.addEventListener('change',e=>{
    if(e.matches){playing=false;updateButton();schedule();}
  });
  document.addEventListener('visibilitychange',schedule);
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry])=>{
    active=entry.isIntersecting; schedule();
  }).observe(host);
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(host);
  else window.addEventListener('resize',resize);
  updateButton(); resize(); schedule();
})();
