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

// Project a branching bundle of helical streamlines onto the hero canvas.
(() => {
  const host = document.querySelector('.art');
  if (!host) return;
  const canvas = document.createElement('canvas');
  host.append(canvas);
  const c = canvas.getContext('2d');
  const {PI,sin,cos} = Math;
  const tau=2*PI;
  const mix=(x,y,t)=>x+(y-x)*t;
  function line(x,y,X,Y) { c.beginPath(); c.moveTo(x,y); c.lineTo(X,Y); c.stroke(); }
  function arc(x,y,r,ry=r,angle=0) {
    c.beginPath(); c.ellipse(x,y,r,ry,angle,0,tau); c.stroke();
  }
  function plot() {
    const s=Math.min(3,Math.max(1.55,devicePixelRatio*host.clientWidth/540));
    canvas.width=540*s; canvas.height=455*s;
    c.scale(s,s);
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
    // Each cross section is split into two daughter vessels at the fork.
    function curve(side,t,angle) {
      const u=Math.max(0,(t-.52)/.48), f=u*u*(3-2*u);
      const turn=angle+1.1*sin(t*PI*1.43)-.62*t;
      const neck=52+24*sin(PI*t*1.6)**2-13*Math.exp(-(((t-.48)*7)**2));
      const x=319-66*t-27*sin(t*PI*1.42)+side*(f*119+u*34)-33*u;
      const y=32+366*t+(side===1?-44:16)*f;
      const rad=mix(neck,side===1?32:37,Math.min(1,u*3.9));
      const theta=side*(PI*.5+cos(angle)*PI*.5);
      const a=mix(angle,theta+angle+1.3,Math.min(1,u*2.9))+turn-angle;
      const tilt=mix(.2+.35*cos(t*PI*2.4),side===1?-.86:.86,Math.min(1,u*3.2));
      return [x+rad*(cos(a)*cos(tilt)-.39*sin(a)*sin(tilt)),
              y+rad*(cos(a)*sin(tilt)+.39*sin(a)*cos(tilt))];
    }
    function section(side,t) {
      c.beginPath();
      for(let j=0;j<=100;j++) {
        const [x,y]=curve(side,t,tau*j/100);
        if(j===0)c.moveTo(x,y);else c.lineTo(x,y);
      }
      c.closePath();c.stroke();
    }
    for(let side of [1,-1]){
      for(let i=0;i<106;i++){
        const a=tau*i/106;
        c.beginPath();
        for(let j=0;j<=170;j++) {
          const t=j/170;
          const [x,y]=curve(side,t,a);
          if(!j)c.moveTo(x,y);else c.lineTo(x,y);
        }
        c.lineWidth=i%5===0?1.15:.68;
        const g=c.createLinearGradient(0,10,0,433);
        const dark=i%3===0?'6,80,82':'0,120,115';
        g.addColorStop(0,'rgba('+dark+',.24)');g.addColorStop(.44,'rgba('+dark+',.52)');
        g.addColorStop(.68,'rgba('+dark+',.54)');g.addColorStop(1,'rgba('+dark+',.19)');
        c.strokeStyle=g;c.stroke();
      }
      c.lineWidth=.52;c.strokeStyle='#0d777650';
      for(let k=(side===1?0:42);k<=80;k++)section(side,k/80);
      c.lineWidth=1.1;c.strokeStyle='#076b6a99';section(side,1);if(side===1)section(side,0);
    }
  }
  plot();
  if ('ResizeObserver' in window) new ResizeObserver(plot).observe(host);
})();
