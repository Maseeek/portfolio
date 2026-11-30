#!/usr/bin/env node
// Builds the static blog: public/blog/index.html and public/blog/<slug>.html.
// Sources: content/case-studies/*.md (case studies) and content/blogs/*.md (articles, also written by the admin CMS).
// Styling, header, Umbra theme toggle, and transitions mirror public/05-the-full-portfolio.html.
// Run with `npm run blog`; `npm run build` runs it first.
import { readFile, writeFile, readdir, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import { micromark } from "micromark";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.join(ROOT, "public", "blog");
const SITE = "https://maciekgeneja.me";
const HERE = path.join(ROOT, "scripts", "blog");

const rawCss = await readFile(path.join(HERE, "blog.css"), "utf8");
const minifyCss = (s) =>
  s
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s*\n\s*/g, "")
    .trim();
const cssIndex = minifyCss(rawCss.replace(/\/\* @post \*\/[\s\S]*?\/\* @end \*\//g, ""));
const cssPost = minifyCss(rawCss.replace(/\/\* @index \*\/[\s\S]*?\/\* @end \*\//g, ""));
const imageSizes = JSON.parse(await readFile(path.join(HERE, "images.json"), "utf8"));

const GROUPS = [
  ["products", "Live products", "Apps you can open and use today."],
  ["projects", "Projects", "Hardware, hackathons and team builds."],
  ["coursework", "Coursework", "University modules and where things started."],
];

const esc = (s) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const slugify = (s) =>
  s.toLowerCase().replace(/&[a-z]+;/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const abs = (u) => (u && u.startsWith("/") ? SITE + u : u);

const icon = {
  arrowUpRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>',
  arrowLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6"/></svg>',
  github: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/></svg>',
  githubSolid: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>',
  linkedinSolid: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>',
  xSolid: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/></svg>',
  umbra: '<svg class="theme-ico" viewBox="0 0 24 24" aria-hidden="true"><defs><mask id="tm-phase" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#000"/><g class="tm-flip"><path d="M12 3.5A8.5 8.5 0 0 0 12 20.5Z" fill="#fff"/><ellipse class="tm-add" cx="12" cy="12" rx="8.5" ry="8.5" fill="#fff"/><ellipse class="tm-sub" cx="12" cy="12" rx="8.5" ry="8.5" fill="#000"/></g></mask><mask id="tm-shadow" maskUnits="userSpaceOnUse" x="-24" y="-24" width="72" height="72"><rect x="-24" y="-24" width="72" height="72" fill="#fff"/><circle class="tm-cut" cx="12" cy="12" r="8.5" fill="#000"/></mask></defs><circle class="tm-corona" cx="12" cy="12" r="5.6" fill="none" stroke-width="1"/><g stroke="#f59e0b" stroke-width="2" stroke-linecap="round"><g transform="rotate(0 12 12)"><line class="tm-ray" x1="12" y1="1.6" x2="12" y2="3.9"/></g><g transform="rotate(45 12 12)"><line class="tm-ray" x1="12" y1="1.6" x2="12" y2="3.9"/></g><g transform="rotate(90 12 12)"><line class="tm-ray" x1="12" y1="1.6" x2="12" y2="3.9"/></g><g transform="rotate(135 12 12)"><line class="tm-ray" x1="12" y1="1.6" x2="12" y2="3.9"/></g><g transform="rotate(180 12 12)"><line class="tm-ray" x1="12" y1="1.6" x2="12" y2="3.9"/></g><g transform="rotate(225 12 12)"><line class="tm-ray" x1="12" y1="1.6" x2="12" y2="3.9"/></g><g transform="rotate(270 12 12)"><line class="tm-ray" x1="12" y1="1.6" x2="12" y2="3.9"/></g><g transform="rotate(315 12 12)"><line class="tm-ray" x1="12" y1="1.6" x2="12" y2="3.9"/></g></g><g mask="url(#tm-shadow)"><circle class="tm-sun" cx="12" cy="12" r="8.5" fill="#f59e0b"/></g><g class="tm-moon"><circle class="tm-shine" cx="12" cy="12" r="8.5" fill="#8aa0c0"/><g mask="url(#tm-phase)"><circle cx="12" cy="12" r="8.5" fill="currentColor"/><g class="tm-cflip"><g class="tm-craters" fill="#0d1118"><circle cx="6.7" cy="9.6" r="1.15"/><circle cx="7.6" cy="14.7" r=".8"/><circle cx="5.2" cy="12.9" r=".55"/></g></g></g></g></svg>',
};

// Shared minimal inline JS: Umbra theme toggle + circular wipe + localStorage sync, sticky hairline,
// socials rail warm tooltips, scroll reveals, plus page-specific helpers (filters on index; read-bar/TOC/code-copy on posts).
function makeRuntimeJs(isPost) {
  const pageExtra = isPost
    ? `const bar=document.querySelector('.read-bar'),mc=document.getElementById('m-read-clip');if(bar||mc){let rf=0;const sy=()=>{rf=0;const p=Math.min(1,Math.max(0,scrollY/Math.max(1,d.scrollHeight-innerHeight)));if(bar)bar.style.transform='scaleX('+p.toFixed(4)+')';if(mc)mc.setAttribute('width',(2.7+24.6*p).toFixed(2));};addEventListener('scroll',()=>{if(!rf)rf=requestAnimationFrame(sy);},{passive:true});addEventListener('resize',()=>{if(!rf)rf=requestAnimationFrame(sy);},{passive:true});sy();}
const tl=[...document.querySelectorAll('.toc a[href^="#"]')];if(tl.length&&'IntersectionObserver' in window){const hs=tl.map(a=>document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);let ac=null;const sa=id=>{if(ac===id)return;ac=id;tl.forEach(a=>{if(a.getAttribute('href')==='#'+id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});};const io=new IntersectionObserver(es=>{const v=es.filter(e=>e.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top);if(v.length)sa(v[0].target.id);},{rootMargin:'-14% 0px -70% 0px'});hs.forEach(h=>io.observe(h));if(hs[0])sa(hs[0].id);}
document.querySelectorAll('.prose pre').forEach(pre=>{const c=pre.querySelector('code');if(!c)return;const b=document.createElement('button');b.type='button';b.className='code-copy';b.textContent='Copy';b.setAttribute('aria-label','Copy code');let t;b.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(c.textContent||'');}catch{return;}clearTimeout(t);b.dataset.copied='';b.textContent='Copied';t=setTimeout(()=>{delete b.dataset.copied;b.textContent='Copy';},1800);});pre.appendChild(b);});`
    : `const fb=[...document.querySelectorAll('[data-filter]')];if(fb.length){const gs=[...document.querySelectorAll('[data-group]')];fb.forEach(b=>b.addEventListener('click',()=>{const f=b.dataset.filter;fb.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));gs.forEach(g=>{const s=f==='all'||g.dataset.group===f;g.hidden=!s;if(s)g.classList.add('in');});}));}`;
  return `(()=>{const d=document.documentElement,btn=document.querySelector('[data-theme-toggle]'),q=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)'),RM=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)');let man=false;try{if(localStorage.getItem('mg-theme'))man=true;}catch{}
const ti=(()=>{const svg=btn&&btn.querySelector('.theme-ico');if(!svg||!svg.animate)return{busy:false,mount(){},play(){return Promise.resolve()}};const $=s=>svg.querySelector(s),$$=s=>[...svg.querySelectorAll(s)],EO='cubic-bezier(.23,1,.32,1)',EIO='cubic-bezier(.77,0,.175,1)',PK='translate(-14px,14px)',GN='drop-shadow(0 0 3px rgba(245,158,11,.4))',GF='drop-shadow(0 0 3px rgba(245,158,11,0))',DW=Array.from({length:9},(_,i)=>{const t=i/8;return 'oklch('+(.714+.055*t).toFixed(3)+' '+(.143+.022*t).toFixed(3)+' '+(254.6+175.5*t).toFixed(1)+')';}),eio=(()=>{const cx=2.31,bx=-4.095,ax=2.785,X=t=>((ax*t+bx)*t+cx)*t,dX=t=>(3*ax*t+2*bx)*t+cx,Y=t=>(-2*t+3)*t*t;return x=>{if(x<=0)return 0;if(x>=1)return 1;let t=x;for(let i=0;i<8;i++){const e=X(t)-x;if(Math.abs(e)<1e-5)break;const s=dX(t);if(Math.abs(s)<1e-6)break;t-=e/s;}return Y(Math.min(1,Math.max(0,t)));};})(),A=(el,kf,o)=>el.animate(kf,Object.assign({fill:'both',easing:'linear'},o)),T=(el,tf,op)=>{if(tf!=null)el.style.transform=tf;if(op!=null)el.style.opacity=op;};function tn(t=Date.now()){const r=Math.PI/180,c=(t/864e5+2440587.5-2451545)/36525,D=297.8501921+445267.1114034*c,M=357.5291092+35999.0502909*c,Mp=134.9633964+477198.8675055*c,i=180-D%360-6.289*Math.sin(Mp*r)+2.1*Math.sin(M*r)-1.274*Math.sin((2*D-Mp)*r)-.658*Math.sin(2*D*r)-.214*Math.sin(2*Mp*r)-.11*Math.sin(D*r),f=(1+Math.cos(i*r))/2;return{k:2*f-1,flip:((D%360)+360)%360<180,shine:.2+.14*(1-f)};}let m=tn(),busy=false;const kA=(fr,to,dl,du)=>{const ad=[],sb=[];for(let i=0;i<=28;i++){const k=fr+(to-fr)*eio(i/28);ad.push({transform:'scaleX('+Math.max(k,0).toFixed(4)+')'});sb.push({transform:'scaleX('+Math.max(-k,0).toFixed(4)+')'});}return[A($('.tm-add'),ad,{delay:dl,duration:du}),A($('.tm-sub'),sb,{delay:dl,duration:du})];};function mount(md){m=tn();const sn=md!=='dark',fl=m.flip?'scaleX(-1)':'none';T($('.tm-sun'),'scale(.53)',sn?1:0);T($('.tm-cut'),sn?PK:'none');T($('.tm-moon'),sn?PK:'none',sn?0:1);T($('.tm-flip'),fl);T($('.tm-cflip'),fl);T($('.tm-add'),'scaleX('+(sn?1:Math.max(m.k,0))+')');T($('.tm-sub'),'scaleX('+(sn?0:Math.max(-m.k,0))+')');T($('.tm-shine'),null,sn?0:m.shine);T($('.tm-craters'),null,sn?0:.28);$$('.tm-ray').forEach(r=>T(r,sn?'none':'scale(.5)',sn?1:0));T($('.tm-corona'),'scale(.85)',0);svg.style.color=sn?'#f59e0b':'#60a5fa';svg.style.filter=sn?GN:GF;}async function play(nx){if(RM&&RM.matches){mount(nx);return;}busy=true;m=tn();const fl=m.flip?'scaleX(-1)':'none';T($('.tm-flip'),fl);T($('.tm-cflip'),fl);const rs=$$('.tm-ray'),sn=$('.tm-sun'),ct=$('.tm-cut'),mn=$('.tm-moon');const a=nx==='dark'?[A(sn,[{transform:'scale(.53)',opacity:1},{transform:'scale(.53)',opacity:1,offset:.52},{transform:'scale(.53)',opacity:0}],{duration:650}),A(ct,[{transform:PK},{transform:'none'}],{duration:380,easing:EIO}),A(svg,[{filter:GN},{filter:GF}],{duration:300,easing:'ease'}),...[5,4,6,3,7,2,0,1].map((idx,j)=>A(rs[idx],[{transform:'none',opacity:1},{transform:'scale(.45)',opacity:0}],{duration:200,delay:j*26,easing:EO})),A($('.tm-corona'),[{transform:'scale(.85)',opacity:0},{transform:'scale(1.12)',opacity:.88,offset:.42},{transform:'scale(1.24)',opacity:0}],{duration:360,delay:230,easing:EO}),A(mn,[{transform:'scale(.53)',opacity:0},{transform:'scale(.53)',opacity:1,offset:.01},{transform:'none',opacity:1}],{duration:480,delay:330,easing:EO}),A(svg,[{color:'#60a5fa'},{color:'#60a5fa'}],{duration:480,delay:330}),...kA(-1,m.k,390,460),A($('.tm-shine'),[{opacity:0},{opacity:m.shine}],{duration:320,delay:480,easing:'ease'}),A($('.tm-craters'),[{opacity:0},{opacity:.28}],{duration:280,delay:540,easing:'ease'})]:[...kA(m.k,1,0,420),A($('.tm-craters'),[{opacity:.28},{opacity:0}],{duration:250,easing:'ease'}),A($('.tm-shine'),[{opacity:m.shine},{opacity:0}],{duration:220,delay:250,easing:'ease'}),A(svg,DW.map(color=>({color})),{duration:580,delay:140,easing:'ease'}),A(mn,[{transform:'none',opacity:1,easing:EIO},{transform:'scale(.53)',opacity:1,offset:.999},{transform:'scale(.53)',opacity:0}],{duration:340,delay:380}),A(sn,[{opacity:0},{opacity:0,offset:.999},{opacity:1}],{duration:720}),A(ct,[{transform:PK},{transform:PK}],{duration:720}),...rs.map((r,i)=>A(r,[{transform:'scale(.5)',opacity:0},{transform:'scale(1.12)',opacity:1,offset:.6},{transform:'none',opacity:1}],{duration:300,delay:470+i*24,easing:EO})),A(svg,[{filter:GF},{filter:GN}],{duration:300,delay:450,easing:'ease'})];await Promise.all(a.map(x=>x.finished.catch(()=>{})));mount(nx);a.forEach(x=>x.cancel());busy=false;}return{mount,play,get busy(){return busy}};})();
const st=t=>{d.setAttribute('data-theme',t);ti.mount(t);};ti.mount(d.getAttribute('data-theme')==='light'?'light':'dark');
if(q&&q.addEventListener)q.addEventListener('change',e=>{if(!man)st(e.matches?'dark':'light');});
if(btn)btn.addEventListener('click',()=>{if(ti.busy)return;man=true;const nx=d.getAttribute('data-theme')==='dark'?'light':'dark';try{localStorage.setItem('mg-theme',nx);}catch{}if(document.startViewTransition&&!document.hidden&&!(RM&&RM.matches)){d.classList.add('theme-vt');const tb=btn.getBoundingClientRect(),cx=tb.left+tb.width/2,cy=tb.top+tb.height/2,rd=Math.hypot(Math.max(cx,innerWidth-cx),Math.max(cy,innerHeight-cy)),wp=()=>{try{const o={duration:520,easing:'cubic-bezier(.23,1,.32,1)',fill:'both'},cl=(x,y)=>({clipPath:['circle(0px at '+x+'px '+y+'px)','circle('+rd+'px at '+x+'px '+y+'px)']});d.animate(cl(cx,cy),{...o,pseudoElement:'::view-transition-new(root)'});d.classList.add('theme-wipe');const sh=document.querySelector('.site-head'),hr=sh&&sh.getBoundingClientRect();if(hr)d.animate(cl(cx-hr.left,cy-hr.top),{...o,pseudoElement:'::view-transition-new(site-head)'});}catch{}};const vt=document.startViewTransition(()=>{d.setAttribute('data-theme',nx);});vt.ready.then(()=>ti.play(nx),()=>ti.mount(nx));vt.ready.then(wp,()=>{});vt.finished.finally(()=>{d.classList.remove('theme-vt','theme-wipe');});}else st(nx);});
const rl=document.querySelector('.rail');if(rl){let wt,ct;rl.addEventListener('pointerover',e=>{clearTimeout(ct);if(e.target.closest('a')&&!wt)wt=setTimeout(()=>rl.setAttribute('data-warm',''),450);});rl.addEventListener('pointerleave',()=>{clearTimeout(wt);wt=null;ct=setTimeout(()=>rl.removeAttribute('data-warm'),300);});}
const hd=document.querySelector('.site-head');if(hd&&'IntersectionObserver' in window){const s=document.createElement('div');s.setAttribute('aria-hidden','true');s.style.cssText='position:absolute;top:0;left:0;width:1px;height:1px;pointer-events:none';document.body.prepend(s);new IntersectionObserver(([e])=>hd.toggleAttribute('data-scrolled',!e.isIntersecting)).observe(s);}
${pageExtra}
if('IntersectionObserver' in window){const ro=new IntersectionObserver(es=>{let n=0;es.forEach(en=>{if(!en.isIntersecting)return;const el=en.target,dl=Math.min(n++,4)*60;if(dl){el.style.transitionDelay=dl+'ms';setTimeout(()=>{el.style.transitionDelay='';},dl+650);}el.classList.add('in');ro.unobserve(el);});},{threshold:0,rootMargin:'0px 0px -6% 0px'});document.querySelectorAll('.reveal').forEach(el=>ro.observe(el));}else document.querySelectorAll('.reveal').forEach(el=>el.classList.add('in'));})();`;
}

async function load(dir, type) {
  const full = path.join(ROOT, dir);
  let files = [];
  try {
    files = (await readdir(full)).filter((f) => f.endsWith(".md"));
  } catch {
    return [];
  }
  const items = [];
  for (const f of files) {
    const { data, content } = matter(await readFile(path.join(full, f), "utf8"));
    if (data.published === false) continue;
    if (!data.slug || !data.title) throw new Error(`${dir}/${f}: frontmatter needs slug and title`);
    if (!/^[a-z0-9-]+$/.test(data.slug)) throw new Error(`${dir}/${f}: slug must be lowercase letters, digits and dashes`);
    items.push({ ...data, type, body: content });
  }
  return items;
}

const SIZES = {
  hero: "(max-width: 640px) calc(100vw - 36px), (max-width: 900px) calc(100vw - 56px), min(1200px, calc(100vw - 96px))",
  prose: "(max-width: 640px) calc(100vw - 36px), 720px",
  feature: "(max-width: 1000px) calc(100vw - 36px), 640px",
};

function preloadTag(src, sizes) {
  if (!src) return "";
  const size = imageSizes[src];
  const small = src.replace(/\.webp$/, "-800.webp");
  if (size && small !== src && imageSizes[small]) {
    return `<link rel="preload" as="image" imagesrcset="${small} 800w, ${src} ${size[0]}w" imagesizes="${sizes}" fetchpriority="high">\n`;
  }
  return `<link rel="preload" as="image" href="${src}" fetchpriority="high">\n`;
}

function figure(src, alt, caption, { eager = false, sizes = SIZES.prose } = {}) {
  const size = imageSizes[src];
  const dims = size ? ` width="${size[0]}" height="${size[1]}"` : "";
  const small = src.replace(/\.webp$/, "-800.webp");
  const srcset = size && small !== src && imageSizes[small] ? ` srcset="${small} 800w, ${src} ${size[0]}w" sizes="${sizes}"` : "";
  const loading = eager ? ' fetchpriority="high"' : ' loading="lazy"';
  const cap = caption ? `<figcaption>${caption}</figcaption>` : "";
  return `<img src="${src}"${srcset} alt="${alt}"${dims}${loading} decoding="async">${cap}`;
}

function renderBody(md) {
  let html = micromark(md, { allowDangerousHtml: true });
  const toc = [];
  const used = new Set();
  html = html.replace(/<h1>([\s\S]*?)<\/h1>/g, "<h2>$1</h2>");
  html = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_, inner) => {
    const text = inner.replace(/<[^>]+>/g, "");
    let id = slugify(text) || "section";
    while (used.has(id)) id += "-2";
    used.add(id);
    toc.push({ id, text });
    return `<h2 id="${id}">${inner}</h2>`;
  });
  html = html.replace(
    /<p><img src="([^"]+)" alt="([^"]*)"(?: title="([^"]*)")? \/><\/p>/g,
    (_, src, alt, cap) => `<figure>${figure(src, alt, cap)}</figure>`,
  );
  html = html.replace(/<a href="(https?:\/\/[^"]+)"/g, '<a href="$1" target="_blank" rel="noopener noreferrer"');
  const words = html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  return { html, toc, minutes: Math.max(1, Math.round(words / 220)) };
}

const themeBoot = `<script>(function(){var d=document.documentElement;d.classList.add('js');var s=null;try{s=localStorage.getItem('mg-theme');}catch(e){}var dark=s?s==='dark':(!window.matchMedia||window.matchMedia('(prefers-color-scheme: dark)').matches);d.setAttribute('data-theme',dark?'dark':'light');})()</script>`;

const head = ({ title, description, url, image, preloadImg, type, jsonld, isPost = false }) => `<!doctype html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0d1118" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/icon.svg?v=2" type="image/svg+xml">
<link rel="shortcut icon" href="/favicon.ico?v=2">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2">
${preloadImg || ""}<meta property="og:type" content="${type}">
<meta property="og:site_name" content="Maciek Geneja">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${abs(image || "/og-card.png")}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@maseeek">
<meta name="twitter:creator" content="@maseeek">
${themeBoot}
<style>${isPost ? cssPost : cssIndex}</style>
<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, "\\u003c")}</script>
</head>
<body>`;

const header = (current, isPost = false) => `<a class="skip" href="#main">Skip to content</a>
<header class="site-head">
  <nav class="nav wrap" aria-label="Main navigation">
    <a class="brand" href="/" aria-label="Maciek Geneja, back to the portfolio">
      <svg class="brand-m" viewBox="0 0 30 30" fill="none" aria-hidden="true">${
        isPost
          ? `<defs><clipPath id="m-read-mask" clipPathUnits="userSpaceOnUse"><rect id="m-read-clip" x="0" y="0" width="2.7" height="30"/></clipPath></defs><path class="m-base" d="M4 24V7l11 12L26 7v17" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><g clip-path="url(#m-read-mask)"><path d="M4 24V7l11 12L26 7v17" stroke="var(--accent)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g>`
          : `<path d="M4 24V7l11 12L26 7v17" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`
      }</svg>
      <span>Maciek Geneja</span>
    </a>
    <div class="nav-links">
      <a class="wide" href="/#placement">Experience</a>
      <a class="wide" href="/#work">Work</a>
      <a href="/blog" aria-current="${current}">Writing</a>
      <a class="wide" href="/#about">About</a>
      <div class="nav-actions">
        <div class="rail" aria-label="Elsewhere">
          <a href="https://github.com/Maseeek" target="_blank" rel="noopener noreferrer" aria-label="GitHub (@Maseeek)" data-tip="GitHub · @Maseeek">${icon.githubSolid}</a>
          <a href="https://www.linkedin.com/in/maciekgeneja" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn (in/maciekgeneja)" data-tip="LinkedIn · in/maciekgeneja">${icon.linkedinSolid}</a>
          <a href="https://x.com/maseeek" target="_blank" rel="noopener noreferrer" aria-label="X (@maseeek)" data-tip="X · @maseeek">${icon.xSolid}</a>
        </div>
        <button class="theme-btn" type="button" data-theme-toggle aria-label="Toggle light and dark theme" title="Toggle theme">${icon.umbra}</button>
        <a class="nav-contact" href="/#contact">Let's talk</a>
      </div>
    </div>
  </nav>${isPost ? '\n  <div class="read-bar" aria-hidden="true"></div>' : ""}
</header>`;

const cta = `<section class="cta wrap reveal" aria-labelledby="cta-title">
  <div>
    <p class="availability"><i class="dot" aria-hidden="true"></i>Open to ML, systems &amp; software engineering roles</p>
    <h2 id="cta-title">Want the longer version?</h2>
    <p>Happy to walk through the architecture, trade-offs, or what I'd build differently next time.</p>
  </div>
  <div class="cta-actions">
    <a class="pill primary" href="/#contact">Let's talk</a>
    <a class="pill" href="mailto:maciekgeneja@gmail.com">Email me</a>
  </div>
</section>`;

const footer = (isPost = false) => `<footer class="site-foot wrap">
  <p>© ${new Date().getFullYear()} Maciek Geneja · Loughborough, UK</p>
  <div class="socials">
    <a href="/">Portfolio</a>
    <a href="/blog">Writing</a>
    <a href="mailto:maciekgeneja@gmail.com">Email</a>
    <a href="https://www.linkedin.com/in/maciekgeneja" target="_blank" rel="noopener noreferrer">LinkedIn</a>
    <a href="https://github.com/Maseeek" target="_blank" rel="noopener noreferrer">GitHub</a>
    <a href="https://wa.me/447383557416" target="_blank" rel="noopener noreferrer">Reach out on WhatsApp</a>
  </div>
</footer>
<script>${makeRuntimeJs(isPost)}</script>
</body>
</html>
`;

const author = { "@type": "Person", name: "Maciek Geneja", url: SITE };

function pagerLink(item, cls, label) {
  if (!item) return "";
  return `<a class="${cls}" href="/blog/${item.slug}"><small>${label}</small><strong>${esc(item.title)}</strong><span>${esc(item.card || item.summary)}</span></a>`;
}

function renderPost(item, prev, next) {
  const { html, toc, minutes } = renderBody(item.body);
  const isArticle = item.type === "article";
  const url = `${SITE}/blog/${item.slug}`;
  const image = item.image || item.coverImage;
  const eyebrow = isArticle
    ? `<b>Article</b>${item.publishedAt ? ` · ${fmtDate(item.publishedAt)}` : ""} · ${minutes} min read`
    : `<b>Case study</b>${item.year ? ` · ${esc(item.year)}` : ""}${item.kind ? ` · ${esc(item.kind)}` : ""}`;
  const actions = [
    item.live && `<a class="pill primary" href="${esc(item.live)}" target="_blank" rel="noopener noreferrer">${esc(item.liveLabel || "Open the live app")} ${icon.arrowUpRight}</a>`,
    item.repo && `<a class="pill" href="${esc(item.repo)}" target="_blank" rel="noopener noreferrer">${icon.github} ${esc(item.repoLabel || "Source on GitHub")}</a>`,
  ].filter(Boolean);
  const facts = (item.facts || []).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`);
  if (!isArticle) facts.push(`<div><dt>Read</dt><dd>${minutes} min</dd></div>`);
  const chips = item.stack || item.tags || [];
  const tocHtml =
    toc.length > 2
      ? `<nav class="toc" aria-label="On this page"><p class="eyebrow">On this page</p><ol>${toc.map((t) => `<li><a href="#${t.id}">${t.text}</a></li>`).join("")}</ol></nav>`
      : "<div></div>";
  const jsonld = {
    "@context": "https://schema.org",
    "@type": isArticle ? "BlogPosting" : "TechArticle",
    headline: item.title,
    description: item.summary,
    url,
    author,
    ...(image ? { image: abs(image) } : {}),
    ...(item.publishedAt ? { datePublished: new Date(item.publishedAt).toISOString() } : {}),
  };
  return `${head({
    title: `${item.title} · ${isArticle ? "Article" : "Case study"} · Maciek Geneja`,
    description: item.summary,
    url,
    image,
    preloadImg: preloadTag(image, SIZES.hero),
    type: "article",
    jsonld,
    isPost: true,
  })}
${header("true", true)}
<main id="main">
<article class="post wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/blog">${icon.arrowLeft} All writing</a></nav>
  <header class="post-head">
    <p class="eyebrow hero-stagger">${eyebrow}</p>
    <h1 class="post-title${item.title.length > 32 ? " long" : ""} hero-stagger">${esc(item.title)}</h1>
    ${item.tagline ? `<p class="post-tagline hero-stagger">${esc(item.tagline)}</p>` : ""}
    <p class="lede hero-stagger">${esc(item.summary)}</p>
    ${actions.length ? `<div class="post-actions hero-stagger">${actions.join("")}</div>` : ""}
  </header>
  ${image ? `<figure class="post-hero">${figure(image, esc(item.imageAlt || ""), "", { eager: true, sizes: SIZES.hero })}</figure>` : ""}
  ${facts.length ? `<dl class="facts">${facts.join("")}</dl>` : ""}
  ${chips.length ? `<div class="stack"><p class="eyebrow">${isArticle ? "Topics" : "Stack"}</p><ul class="chips">${chips.map((c) => `<li>${esc(c)}</li>`).join("")}</ul></div>` : ""}
  <div class="post-body">
    ${tocHtml}
    <div class="prose">${html}</div>
  </div>
  ${prev || next ? `<nav class="pager reveal" aria-label="More ${isArticle ? "articles" : "case studies"}">${pagerLink(prev, "prev", "← Previous")}${pagerLink(next, "next", "Next →")}</nav>` : ""}
</article>
${cta}
</main>
${footer(true)}`;
}

function renderIndex(articles, studies) {
  const total = articles.length + studies.length;
  const featureCards = articles
    .map((a, i) => {
      const img = a.coverImage || a.image;
      const { minutes } = renderBody(a.body);
      return `<a class="feature" href="/blog/${a.slug}">
      ${img ? `<div class="feature-media">${figure(img, esc(a.imageAlt || a.title), "", { eager: i === 0, sizes: SIZES.feature })}</div>` : ""}
      <div class="feature-copy">
        <p class="eyebrow"><b>Featured article</b>${a.publishedAt ? ` · ${fmtDate(a.publishedAt)}` : ""}</p>
        <h3>${esc(a.title)}</h3>
        <p>${esc(a.summary)}</p>
        <div class="feature-foot">
          <span class="meta">${minutes} min read${a.tags?.length ? ` · ${a.tags.slice(0, 3).map(esc).join(" · ")}` : ""}</span>
          <span class="read-cue">Read article ${icon.arrowUpRight}</span>
        </div>
      </div>
    </a>`;
    })
    .join("\n");

  const filterList = [
    ["all", "All", total],
    ...(articles.length ? [["articles", "Articles", articles.length]] : []),
    ...GROUPS.map(([key, name]) => [key, name, studies.filter((s) => s.group === key).length]).filter(([, , n]) => n > 0),
  ];
  const filtersHtml = `<div class="blog-filters hero-stagger" role="group" aria-label="Filter writing by category">${filterList
    .map(
      ([key, label, count], idx) =>
        `<button type="button" data-filter="${key}" aria-pressed="${idx === 0 ? "true" : "false"}">${label} <span>${count}</span></button>`,
    )
    .join("")}</div>`;

  let secIndex = 1;
  const articlesSection = articles.length
    ? `<section class="group" data-group="articles" aria-labelledby="g-articles">
    <div class="group-head">
      <div><p class="eyebrow"><span class="sec-num">${String(secIndex++).padStart(2, "0")}</span> · Technical notes</p><h2 id="g-articles">Articles</h2></div>
      <p>Longer architecture &amp; systems write-ups.</p>
    </div>
    ${featureCards}
  </section>`
    : "";

  const groups = GROUPS.map(([key, name, blurb]) => {
    const items = studies.filter((s) => s.group === key);
    if (!items.length) return "";
    const num = String(secIndex++).padStart(2, "0");
    return `<section class="group reveal" data-group="${key}" aria-labelledby="g-${key}">
    <div class="group-head">
      <div><p class="eyebrow"><span class="sec-num">${num}</span> · Case studies</p><h2 id="g-${key}">${name}</h2></div>
      <p>${blurb}</p>
    </div>
    <ul class="cards">${items
      .map((s) => {
        const { minutes } = renderBody(s.body);
        return `<li><a class="card" href="/blog/${s.slug}">
        <div class="card-top"><h3>${esc(s.title)}</h3>${icon.arrowUpRight}</div>
        <p class="card-sub">${esc(s.card)}</p>
        <p class="card-meta">${[s.year, `${minutes} min`, (s.stack || []).slice(0, 2).join(" · ")].filter(Boolean).map(esc).join(" · ")}</p>
      </a></li>`;
      })
      .join("")}</ul>
  </section>`;
  }).join("\n");

  const firstImg = articles[0] && (articles[0].coverImage || articles[0].image);
  const description = "Case studies and articles by Maciek Geneja: how the projects on the portfolio were built, and what I learned building them.";
  return `${head({
    title: "Writing · Maciek Geneja",
    description,
    url: `${SITE}/blog`,
    preloadImg: preloadTag(firstImg, SIZES.feature),
    type: "website",
    jsonld: { "@context": "https://schema.org", "@type": "Blog", name: "Writing · Maciek Geneja", url: `${SITE}/blog`, author },
  })}
${header("page", false)}
<main id="main">
<div class="wrap">
  <header class="index-head">
    <p class="eyebrow hero-stagger"><b>Writing</b> · ${total} pieces</p>
    <h1 class="hero-stagger">Case studies<br>and <span class="accent-word">notes.</span></h1>
    <p class="lede hero-stagger">How I built the projects on my portfolio: the architecture, the trade-offs, and the parts that didn't work the first time.</p>
    ${filtersHtml}
  </header>
  ${articlesSection}
  ${groups}
</div>
${cta}
</main>
${footer(false)}`;
}

const studies = (await load("content/case-studies", "case-study")).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
const articles = (await load("content/blogs", "article")).sort(
  (a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0),
);
const slugs = new Set();
for (const item of [...studies, ...articles]) {
  if (slugs.has(item.slug)) throw new Error(`Duplicate slug: ${item.slug}`);
  slugs.add(item.slug);
  if (item.type === "case-study" && !GROUPS.some(([k]) => k === item.group))
    throw new Error(`${item.slug}: group must be one of ${GROUPS.map(([k]) => k).join(", ")}`);
}

await mkdir(OUT, { recursive: true });
for (const f of await readdir(OUT)) if (f.endsWith(".html") || f === "blog.js") await rm(path.join(OUT, f));

const write = (name, html) => writeFile(path.join(OUT, name), html);
await write("index.html", renderIndex(articles, studies));
const ordered = GROUPS.flatMap(([k]) => studies.filter((s) => s.group === k));
for (const [i, s] of ordered.entries()) await write(`${s.slug}.html`, renderPost(s, ordered[i - 1], ordered[i + 1]));
for (const [i, a] of articles.entries()) await write(`${a.slug}.html`, renderPost(a, articles[i - 1], articles[i + 1]));
console.log(`blog: wrote ${1 + studies.length + articles.length} pages to public/blog`);
