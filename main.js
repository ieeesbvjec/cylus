const nav = document.querySelector('nav');
const indicator = nav.querySelector('.indicator');
const home = nav.querySelector('.home');
function underline(button) {
  indicator.style.transform = `translateX(${button.offsetLeft}px)`;
  indicator.style.width = `${button.offsetWidth}px`;
}

for (const button of nav.querySelectorAll('button')) {
  button.addEventListener('pointerenter', () => underline(button));
  button.addEventListener('focus', () => underline(button));
}
nav.addEventListener('pointerleave', () => underline(home));
nav.addEventListener('focusout', () => underline(home));
new ResizeObserver(() => underline(home)).observe(home);


home.onclick = () => {
  location.hash = 'home';
  home.scrollIntoView({block:'nearest'});
  window.scrollTo(0,0);
};
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-panel]');
  if (!button) return;

  const id=button.dataset.panel;
  if(location.hash==='#'+id) reveal(id);
  else location.hash=id;
});
const compact = matchMedia('(max-width: 1024px), (orientation: portrait)');
for (const toggle of document.querySelectorAll('.hamburger')) {
  const links = document.getElementById(toggle.getAttribute('aria-controls'));
  const close = () => toggle.setAttribute('aria-expanded','false');
  toggle.onclick = () => toggle.setAttribute('aria-expanded',toggle.getAttribute('aria-expanded') !== 'true');
  document.addEventListener('click', e => {
    if (!toggle.contains(e.target)) close();
  });
  document.addEventListener('focusin', e => {
    if (!toggle.contains(e.target) && !links.contains(e.target)) close();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      close();
      toggle.focus();
    }
  });
  compact.addEventListener('change',close);
}

const days = document.querySelectorAll('.days button');
for (const day of days) day.onclick = () => {
  for (const item of days) {
    item.setAttribute('aria-pressed',item===day);
    document.getElementById(item.getAttribute('aria-controls')).hidden = item!==day;
  }
};

// Parametric line drawings for the workshop plates and field guide.
const repeat = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
const path = d => '<path d="'+d+'"/>';
const ink = shapes => '<g fill="none" stroke="currentColor" stroke-width="1.6">'+shapes+'</g>';
const sun = (x,y,r) => '<circle fill="#df0000" cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
function terrain(w,h) {
  return sun(.69*w,h*.37,h*.31)+ink(repeat(43,i=>{
    const z=i/42;
    let d='';
    for(let j=0;j<=200;j++){
      const x=j/200;
      const peak=(c,b)=>Math.exp(-(((x-c)/b)**2));
      const hills=.43*peak(.26+.16*z,.13)+.56*peak(.68-.14*z,.15)+.08*Math.sin(21*x+4*z)+.035*Math.sin(53*x-7*z);
      d+=(j?'L':'M')+(x*w)+' '+(h*(.70+.42*z-(1-z)*hills)).toFixed(1);
    }
    return path(d);
  }));
}
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const number = i => '0'+(i+1);
const link = i => '#station-'+stations[i].id;
for (const node of all('[data-info]')) node.innerHTML=info[node.dataset.info];
for (const key of ['date','venue']) {
  $('.'+key+' > span').textContent=info[key]==='TBA'?'To be announced':'';
}
$('.coordinates span:last-child').innerHTML=info.coordinates.replace(' / ','<br>');
for (const a of all('[href^="mailto:"]')) a.href=a.href.replace('mailto:','mailto:'+info.email);
$('#contact a').prepend(info.email);

info.days.forEach((day,i)=>{
  $('#day'+(i+1)).innerHTML=day.map(item=>`<li><small>${info.time}</small>${typeof item==='number'?
    `<a href="${link(item)}">${stations[item].name} ↗</a>`:item}</li>`).join('');
});
$('.activities').innerHTML=[0,3,6,3].map((i,j)=>{
  const [tag,name]=j===3?['04',stations[i].id]:acts[j].split(' — ');
  return `<button data-panel="${link(i).slice(1)}"><b>${tag}</b><span>/</span>${name}</button>`;
}).join('');
// The poster pairs have different lettering proportions. Values are measured
// cap boxes on the 1280 × 800 and 900 × 800 reference sheets.
const lettering = [
  [[503,113],[287,113,125]],
  [[529,134]],
  [[407,163]],
  [[405,147],[217,36,164]],
  [[344,94],[263,115,103]],
  [[344,82],[258,112,92]],
  [[377,137]],
  [[245,115],[383,113,125]]
];
function posterTitle(s,i) {
  const spec=lettering[i];
  const [width]=spec[0], last=spec.at(-1);
  const height=last[1]+(last[2]||0);
  const lines=spec.map(([w,h,offset=0],j)=>{
    const shear = (i===3 || i===2) ? .145 : .185;
    const length=w-shear*h;
    const trek=i===3&&j===1;
    const text=trek?'<tspan fill="var(--red)">/ </tspan>'+s.title[j]:
      s.title[j].replace(' + ','<tspan fill="var(--red)" font-size=".88em"> + </tspan>');
    return `<text transform="translate(0 ${offset+h}) skewX(-${Math.atan(shear)*180/Math.PI})" font-size="${h/.86}"
      textLength="${length}" lengthAdjust="spacingAndGlyphs" letter-spacing="${trek?'.15em':'.004em'}">${text}</text>`;
  }).join('');
  return `<div class="plate-title" aria-hidden="true"><svg viewBox="0 0 ${Math.max(width,last[0])} ${height}" preserveAspectRatio="none" aria-hidden="true">${lines}</svg></div>`;
}

const chipIcons={
  calendar:'M2 5H22V22H2ZM2 10H22M7 2V8M17 2V8M6 14H10M14 14H18M6 18H10',
  mic:'M9 5a3 3 0 0 1 6 0v8a3 3 0 0 1 -6 0ZM5 11v2a7 7 0 0 0 14 0v-2M12 20V23M8 23H16',
  chat:'M3 4H21V17H12L7 21V17H3ZM7 10h1m3 0h1m3 0h1',
  hand:'M7 13V5q1 -3 3 0v6V3q1.5 -3 3 0v8V4q1 -3 3 0v8V7q2 -2 3 0v9q-3 12 -11 4L2 11q1 -3 5 2Z',
  laptop:'M4 5H20V17H4ZM4 17L1 20H23L20 17M11 18h2',
  layers:'M2 7L12 2L22 7L12 12ZM2 12L12 17L22 12M2 17L12 22L22 17',
  team:'M8 12a4 4 0 1 0 -.1 0M1 21v-2a7 7 0 0 1 14 0v2M15 5a4 4 0 1 1 0 7q7 0 7 9',
  clock:'M12 2a10 10 0 1 0 .1 0M12 6v6l4 3',
  code:'M7 6L1 12L7 18M17 6L23 12L17 18M15 2L9 22',
  hill:'M1 20L9 4L17 20ZM12 10L16 5L23 20H17M6 11L9 12L11 10',
  route:'M7 4a3 3 0 1 1 -6 0a3 3 0 1 1 6 0M23 4a3 3 0 1 1 -6 0a3 3 0 1 1 6 0M16 19a3 3 0 1 1 -6 0a3 3 0 1 1 6 0M4 7L11 17M15 17L20 7',
  pack:'M4 21V10q0 -6 8 -6t8 6v11ZM9 4V1h6v3M8 21v-9h8v9M9 15h6M1 12v7M23 12v7',
  pin:'M12 22Q-3 6 12 2Q27 6 12 22ZM15 9a3 3 0 1 0 -6 0a3 3 0 1 0 6 0',
  target:'M12 4a8 8 0 1 0 .1 0M12 1v7m0 8v7M1 12h7m8 0h7',
  levels:'M3 21V10H6V21ZM10 21V3H13V21ZM17 21V7H20V21Z',
  game:'M3 5h18v14H3ZM6 12h6M9 9v6m6 -2h1m1 -3h1',
  moon:'M11 2A10 10 0 1 0 22 15A10 10 0 0 1 11 2Z',
  music:'M8 18V5L20 2V15M8 8L20 5M8 18a3 3 0 1 0 -6 0a3 3 0 1 0 6 0M20 15a3 3 0 1 0 -6 0a3 3 0 1 0 6 0',
  flame:'M12 1C12 8 1 9 6 19Q12 26 18 19Q23 13 17 8L16 12Q16 5 12 1ZM12 13Q5 22 14 21Q17 20 12 13Z',
  disc:'M12 2a10 10 0 1 0 .1 0M12 8a4 4 0 1 0 .1 0M5 12q1 -5 6 -7',
  star:'M12 1Q13 11 22 12Q13 13 12 23Q11 13 2 12Q11 11 12 1Z'
};
const ieeeMark='<span class="mark">IEEE</span>';
function masthead(i) {
  if(i<2) return `<div class="mast">
    <a class="signature" href="#home">${ieeeMark}<span>CYLUS <i></i><small>IEEE Student Branch VJEC</small></span></a>
    <div class="quick"><a href="#about">About</a> / <a href="#events" aria-current="location">Events</a> / <a href="#schedule">Schedule</a> / <a href="#contact">Contact</a></div>
    </div>`;
  if(i<4) return `<div class="mast"><a href="#home"><b>CYLUS</b> <em>/</em> — IEEE</a><span>CYLUS — ACTS</span></div>`;
  if(i<6) return '';
  return `<div class="mast"><a class="signature" href="#home">${ieeeMark}<span>C Y L U S <em>/</em><small>College event — Act III</small></span></a>
    <span>CYLUS <em>/</em> IEEE — Sections 07—08</span></div>`;
}

function stationBody(s,i) {
  const buttons=i===5?`<div class="tiles" role="group" aria-label="Move the red tile">${repeat(18,k=>
    `<button aria-label="Tile ${k+1}" aria-pressed="${k===7}"></button>`)}</div>`:'';
  const icons=s.icons.split(' ');
  const chips=s.chips.map((chip,j)=>`<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${chipIcons[icons[j]]}"/></svg>${chip}</li>`).join('');
  const next=i<7?`<a class="next" href="${link(i+1)}" aria-label="Next station, ${stations[i+1].name}">→</a>`:'';
  const footer=i<4?`<span>16:9 &nbsp; — &nbsp; Section ${number(i)}</span>`:i<6?'<a href="#home">CYLUS <em>/</em> IEEE</a>':
    i===6?`<a href="${link(i+1)}">08 / ${stations[i+1].name} →</a>`:
    '<a href="#schedule">See the programme ↓</a><a href="#tickets">Get tickets ↗</a>';
  return `<div class="pour">
    <div class="station pair-${Math.floor(i/2)+1}">
    <div class="registration" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    ${masthead(i)}
    <div class="tag"><strong>${number(i)}</strong><span>/</span>${s.name}</div>
    <div class="act">${acts[s.act]}</div>
    <div class="theme">${s.theme}</div>
    ${posterTitle(s,i)}
    <p class="hook">${s.hook}</p>
    <ul class="chips">${chips}</ul>
    <div class="drawing" data-scene="${i}">${buttons}</div>
    <div class="under">
      <a class="explore" href="#${s.id}-info">
        ${i>=6?'Explore':s.cue}${i<2?'<span>→</span>':''}
      </a>
      ${i>=6?`<span>— &nbsp; ${number(i)} / 08 — Celebrate</span>`:''}
      ${next}
    </div>
    <div class="folio">${footer}</div>
    </div>
    ${eventInfo(s,i)}
    <i class="meniscus" aria-hidden="true"></i>
    </div>`;
}
$('.panels').innerHTML=stations.map((s,i)=>`
  <article class="event-unit" id="station-${s.id}">
    ${eventRow(s,i)}
    <div class="station-body" id="${s.id}-body"></div>
  </article>`).join('');

function eventRow(s,i) {
  const [act,action]=acts[s.act].split(" — ");
  return `<h3 class="row-heading">
    <button type="button" class="event-toggle" aria-expanded="false" aria-controls="${s.id}-body" aria-label="${s.name}">
      <span class="row-number">${number(i)}</span>
      <span class="row-sketch" aria-hidden="true"><img data-event="${s.id}" alt="" decoding="async"></span>
      <span class="row-title">${s.name}</span>
      <span class="row-theme">${s.theme}</span>
      <span class="row-act"><b>${act}</b> / ${action}</span>
      <span class="sign" aria-hidden="true"></span>
    </button>
  </h3>`;
}

function eventInfo(s,i) {
  const [destination,caption]=related[i];
  const extra=[info.speakers,info.workshops,info.hackathon,info.logistics,info.hunt,'','',info.prom][i];
  return `<div class="event-info" id="${s.id}-info">
    <div class="info-title"><span>${number(i)} / ${s.theme}</span><strong>${s.name}</strong></div>
    <div class="info-description">
      <p>${s.description}</p>
      ${s.id === 'hackathon' ? '<p class="hack-partner"><svg class="iedc-mark" aria-hidden="true" viewBox="0 0 2000 880" width="180" height="80"><image href="assets/iedc-vjec.png?v=hd" width="1414" height="2000" transform="translate(0 1220) rotate(-90)"/></svg><span>In collaboration with <strong>IEDC VJEC</strong></span></p>' : ''}
      ${extra?`<p>${extra}</p>`:''}
      <div class="info-links">
        <a href="#${destination}">${caption} ↗</a>
        ${destination!=='tickets'?'<a href="#tickets">Tickets ↗</a>':''}
      </div>
    </div>
    <button type="button" class="collapse" aria-label="Collapse ${s.name}">Collapse <span aria-hidden="true">−</span></button>
  </div>`;
}

function setOpen(unit,open) {
  const body=unit.querySelector('.station-body');
  if(open && !body.firstElementChild) {
    const i=units.indexOf(unit);
    body.innerHTML=stationBody(stations[i],i);
    observer.observe(body.querySelector('.station'));
    prepare.observe(body.querySelector('.drawing'));
  }
  if(open) loadArt();
  unit.classList.toggle('open',open);
  unit.querySelector('.event-toggle').setAttribute('aria-expanded',String(open));
}
function updateControls() {
  const allOpen=units.every(unit=>unit.classList.contains('open'));
  expandAll.innerHTML=allOpen?'Collapse all <span aria-hidden="true">−</span>':'Expand all <span aria-hidden="true">+</span>';
  syncBar();
}

const units=all('.event-unit');
const expandAll=$('#expand-all');
const guideBar=$('.indexbar');
const events=$('#events');
const originalPositions=new WeakMap();

expandAll.addEventListener('click',()=>{
  const open=units.some(unit=>!unit.classList.contains('open'));
  for(const unit of units){
    originalPositions.delete(unit);
    setOpen(unit,open);
  }
  updateControls();
});

function switchPanel(unit) {
  const open=!unit.classList.contains('open');
  if(open) originalPositions.set(unit,unit.getBoundingClientRect().top);
  setOpen(unit,open);
  updateControls();
  const button=unit.querySelector('.event-toggle');
  button.focus({preventScroll:true});
  if(open) {
    unit.scrollIntoView({block:'start'});
  } else {
    // The bottom close button can be well below the viewport. Bring back the
    // row that launched the panel, keeping the neighbouring options in sight.
    const offset=Math.max(64,Math.min(originalPositions.get(unit)??innerHeight*.35,innerHeight-unit.offsetHeight));
    window.scrollBy({top:unit.getBoundingClientRect().top-offset,behavior:'instant'});
    if(location.hash===('#'+unit.id)||location.hash==='#'+unit.querySelector('.event-info').id) {
      history.replaceState(null,'','#events');
    }
  }
}
events.addEventListener('click',e=>{
  const toggle=e.target.closest('.event-toggle,.collapse');
  if(toggle) switchPanel(toggle.closest('.event-unit'));
  const tile=e.target.closest('.tiles button');
  if(tile) {
    $('.tiles [aria-pressed=true]').setAttribute('aria-pressed','false');
    tile.setAttribute('aria-pressed','true');
  }
});
events.addEventListener('keydown',e=>{
  const unit=e.target.closest('.event-unit.open');
  if(e.key==='Escape' && unit) switchPanel(unit);
});
// Warm up the artwork as the event list approaches. Deep links can request
// a panel before the list itself ever enters the viewport.
let artScript;
const queued=new Set();
function loadArt() {
  if(artScript) return;
  artScript=document.createElement('script');
  artScript.src='scenes.js';
  artScript.onload=()=>{
    queued.forEach(drawPlate);
    queued.clear();
  };
  artScript.onerror=()=>{ artScript=null; };
  document.head.append(artScript);
}
const nearEvents=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting) return;
  nearEvents.disconnect();
  for(const img of all('.row-sketch img')) img.src='assets/preview-'+img.dataset.event+'-dark.webp';
  loadArt();
},{rootMargin:'500px 0px'});
nearEvents.observe(events);

function drawPlate(target) {
  prepare.unobserve(target);
  if(target.querySelector('svg,img')) return;
  if(target.id==='ridge') {
    target.innerHTML=terrain(1200,300);
    return;
  }
  if(typeof scene!=='function') {
    queued.add(target);
    loadArt();
    return;
  }
  const i=Number(target.dataset.scene);
  if(i<2) target.insertAdjacentHTML('beforebegin',chromeRing(i));
  target.insertAdjacentHTML('afterbegin',scene(stations[i],i));
}
const prepare=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries) {
    if(isIntersecting) drawPlate(target);
  }
},{rootMargin:'85% 0px'});
prepare.observe($('#ridge'));
addEventListener('beforeprint',()=>all('.open .drawing,#ridge:empty').forEach(drawPlate));

const observer=new IntersectionObserver(entries=>{
  for (const entry of entries) {
    entry.target.classList.toggle('present',entry.isIntersecting);
    if(entry.isIntersecting) entry.target.classList.add('seen');
  }
});


// Reveal the fixed navigation once the landing has scrolled out of view.
const landing=document.querySelector('#home');
function syncBar() {
  const show=landing.getBoundingClientRect().bottom<=1;
  guideBar.classList.toggle('revealed',show);
  guideBar.inert=!show;
}
addEventListener('resize',syncBar);
addEventListener('scroll',syncBar,{passive:true});
addEventListener('pageshow',syncBar);
new ResizeObserver(syncBar).observe(landing);
syncBar();

const aliases={trek:'field',talks:'station-talks',hunt:'station-treasure-hunt',prom:'station-prom'};
function reveal(id,initial=false) {
  if(id.endsWith('-info') && !document.getElementById(id)) {
    const parent=document.getElementById('station-'+id.slice(0,-5));
    if(parent?.matches('.event-unit')) {
      setOpen(parent,true);
      updateControls();
    }
  }
  const target=document.getElementById(Object.hasOwn(aliases,id)?aliases[id]:id);
  if(!target) return;
  const unit=target.closest('.event-unit');
  if(unit && !unit.classList.contains('open')) {
    setOpen(unit,true);
    updateControls();
  }
  target.scrollIntoView({behavior:initial?'instant':'auto'});
}
addEventListener('hashchange',()=>reveal(location.hash.slice(1)));
document.addEventListener('click',e=>{
  const anchor=e.target.closest('a[href^="#"]');
  if(!anchor || !anchor.hash || anchor.hash!==location.hash) return;
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey) return;
  e.preventDefault();
  reveal(anchor.hash.slice(1));
});
if(location.hash) reveal(location.hash.slice(1),true);
