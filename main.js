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
for (const button of document.querySelectorAll('[data-panel]')) {
  button.onclick = () => {
    const id = button.dataset.panel;
    if (location.hash === '#'+id) {
      document.getElementById(id).scrollIntoView();
      showEvent();
    }
    else location.hash = id;
  };
}
function showEvent() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target?.matches('.eventlist details')) return;
  target.open = true;
  document.getElementById('events').scrollIntoView();
}
window.addEventListener('hashchange',showEvent);
showEvent();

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

// Parametric line drawings for the four events and workshop plates.
const repeat = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
const path = d => '<path d="'+d+'"/>';
const ink = shapes => '<g fill="none" stroke="currentColor" stroke-width="1.6">'+shapes+'</g>';
const sun = (x,y,r) => '<circle fill="#df0000" cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
const orbit = (n,rx,ry,step) => repeat(n,i=>'<ellipse cx="250" cy="170" rx="'+rx+'" ry="'+ry+'" transform="rotate('+i*step+' 250 170)"/>');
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
const figures = [
  ()=>sun(345,130,78)+ink(orbit(38,187,66,2.3)),
  ()=>terrain(500,340),
  ()=>sun(250,170,95)+ink(repeat(32,i=>'<rect x="145" y="65" width="210" height="210" transform="rotate('+i*2.8+' 250 170) scale(1)"/>')+path('M250 0V340M40 170H460')),
  ()=>sun(250,170,120)+ink(repeat(85,i=>{const x=i*5+40,r=12+Math.sin(i*.11)**2*90+28*Math.cos(i*.4)**2;return path('M'+x+' '+(170-r)+'v'+r*2)})),
  ()=>sun(320,135,80)+ink(repeat(24,i=>path('M35 '+(270-i*3)+' Q145 '+(310-i*13)+' 235 '+(155+i*4)+' T465 '+(45+i*4)))),
  ()=>sun(250,170,56)+ink(orbit(20,148,63,9)),
  ()=>sun(175,188,96)+ink(repeat(32,i=>path('M'+(66+6*i)+' 286l132 -230h110l-132 230Z')))
];
function illustrate(i) {
  document.querySelector('figure svg').innerHTML=figures[i]();
  document.getElementById('fig').textContent='0'+(i+1);
}
document.querySelectorAll('.eventlist details').forEach((item,i)=>{
  item.ontoggle=()=>{if(item.open) illustrate(i)};
  if(item.open) illustrate(i);
});
document.querySelectorAll('.tracks svg').forEach((svg,i)=>svg.innerHTML=figures[i+4]());
document.getElementById('ridge').innerHTML=terrain(1200,300);
