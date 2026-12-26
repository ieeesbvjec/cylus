// Drafting tools. Local coordinates follow each reference plate, so the
// illustration, its construction lines, and its labels scale as a unit.
const black='#141311', red='#cf0610', paper='#fbf5eb';
const line=(d,c=black,w=1,attrs='')=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" ${attrs}/>`;
const fill=(d,c=black,stroke='none',w=1)=>`<path d="${d}" fill="${c}" stroke="${stroke}" stroke-width="${w}"/>`;
const dot=(x,y,r,c=paper,stroke=black)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${stroke}"/>`;
const ellipse=(x,y,rx,ry,c='none',stroke=black)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" stroke="${stroke}"/>`;
const box=(x,y,w,h,c=paper,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`;
const note=(x,y,str,size=14,c=black)=>`<text x="${x}" y="${y}" fill="${c}" stroke="none" font-size="${size}">${str.replaceAll('<','&lt;')}</text>`;
const group=(transform,body)=>`<g transform="${transform}">${body}</g>`;
const at=(x,y,body,a=0)=>group(`translate(${x} ${y}) rotate(${a})`,body);
const fade=(amount,body)=>`<g opacity="${amount}">${body}</g>`;
const radial=(n,body)=>repeat(n,i=>group('rotate('+360*i/n+')',body));
const dashed='stroke-dasharray="3 4"';
const hatch=(d)=>line(d,'#3a302c',.6,'stroke-dasharray="1 2"');
const tick=(x,y,c=black,r=6)=>line(`M${x-r} ${y}h${r*2}M${x} ${y-r}v${r*2}`,c,.7);
const target=(x,y,c=black)=>tick(x,y,c,10)+dot(x,y,5,'none',c);
function dimension(x,y,len,label='',angle=0) {
  return at(x,y,line(`M0 -8V8M0 0h${len}m0 -8v16`,black,.65)+
    fill(`M0 0l6 -2v4ZM${len} 0l-6 -2v4Z`)+
    (label?note(len/2-label.length*3.5,-7,label,13):''),angle);
}
function figure(x,y,i,subtitle=''){
  return at(x,y,box(0,-13,8,8,'none')+line('M0 -13h8v8h-8Z',red,.8)+
    note(22,0,'FIG. 0'+(i+1),21)+line('M22 9h112')+box(132,7,4,4,red)+
    note(22,33,subtitle,13));
}
function gradient(id,colors,attrs=''){
  return `<linearGradient id="${id}" ${attrs}>${colors.split(' ').map((color,i,a)=>
    `<stop offset="${i/(a.length-1)}" stop-color="#${color}"/>`).join('')}</linearGradient>`;
}
const silver='11131a 4c5256 eef5ff ffffff 8a949e 192027 040607 fbfafa ffffff 79787c 252629 111111 d8e4ef';
function chromeRing(i){
  const id='silver'+i;
  return `<div class="ring" aria-hidden="true"><svg viewBox="0 0 126 116">
    <defs>${gradient(id,silver,'x2=".55" y2=".72"')}${gradient(id+'b','1a1a1a c5c8c9 fff 98989a 313539 090b11 cdd7e4 fff','x2=".2" y2="1"')}</defs>
    <g transform="rotate(-39 63 58)">
      <path fill="url(#${id}b)" fill-rule="evenodd" stroke="#444" stroke-width=".7"
        d="M-1 48C2 -5 124 -5 127 48V64C123 120 1 120 0 64ZM32 55C35 22 93 22 94 55C89 78 38 78 32 55"/>
      <path fill="url(#${id})" fill-rule="evenodd" stroke="#333" stroke-width=".6"
        d="M0 47C0 -6 126 -7 126 47C124 99 2 100 0 47ZM32 47C35 19 91 19 94 47C90 74 36 74 32 47"/>
      <path d="M3 53C13 93 112 95 124 53M4 37Q20 7 68 9M34 46Q43 18 84 32M3 67C16 107 110 114 125 65" fill="none" stroke="#fff" stroke-width="1.4"/>
      <path d="M5 45Q8 31 26 40L33 50Q29 68 13 61Z" fill="#fff" opacity=".68"/>
    </g></svg></div>`;
}
function scene(s,i,preview=false){
  if(i===3 && PAITHALMALA_PHOTO) return `<img src="${PAITHALMALA_PHOTO}" alt="Paithalmala">`;
  const width=[680,690,600,630,513,600,518,518][i], height=[680,680,680,692,688,445,674,674][i];
  const art=[microphone,bench,laptop,hills,treasure,arena,campsite,deck][i](s,preview);
  const id='draft'+i;
  return `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="${(i===2 || i===5 || i===6) ? 'xMidYMid meet' : 'none'}" aria-hidden="true"
    stroke="${black}" stroke-linejoin="round" fill="none">
    <defs><pattern id="${id}" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M0 40V0H40" stroke="#574123" stroke-opacity=".14" stroke-width=".6"/>
      <path d="M0 20H40M20 0V40" stroke="#574123" stroke-opacity=".07" stroke-width=".45"/>
    </pattern>
    <clipPath id="view${i}"><rect width="${width}" height="${height}"/></clipPath></defs>
    <rect width="100%" height="100%" fill="url(#${id})" stroke="none"/>
    ${art}</svg>`;
}

function microphone(s,preview){
  const grid=hatch('M22 166H200M24 503H165M122 78V628M6 328H671M420 216H664M406 580H666M185 8V640M400 3V602M36 602H168M637 0V663M36 577H245M161 574V636')+
    dimension(52,132,132,'Ø 48.0')+dimension(22,503,337,'Ø 48.0',-90)+dimension(660,580,364,'A / A',-90)+dimension(161,626,139)+
    tick(637,68,red,17)+tick(380,439)+tick(624,525,red)+target(418,376,red)+box(581,145,47,25)+note(590,163,'A-01',16);
  const sound=repeat(9,i=>{
    const r=48+i*24;
    return line(`M184 ${328-r*.94}a${r} ${r} 0 0 1 0 ${r*1.88}`,i===4?red:black,.85);
  })+line('M213 170A168 168 0 0 1 248 451',red,9);
  const traces=repeat(2,k=>group(k?'translate(0 656) scale(1 -1)':'translate(0)',repeat(11,i=>{
    const y=320-i*6.5,x=322+i*1.35,end=480-i*11.8;
    const elbow=403-i*3.7;
    const top=k?[198,188,174,156,173,145,93,78,166,200,176][i]:[143,84,44,105,67,120,175,98,129,193,182][i];
    const turn=y-(end-elbow);
    const c=i===4?red:black;
    return line(`M${x} ${y}h${elbow-x}L${end} ${turn}V${top+34}l${i%3===2?5:0} -13V${top}`,c,i%3?1.25:.7)+
      dot(x,y,2.8,paper,c)+dot(end+(i%3===2?5:0),top,3,paper,c)+dot(end+(i%3===2?5:0),top,.9,c,c);
  })));
  const wave=line('M400 328H663',black,.8)+repeat(21,i=>line('M'+(420+i*12)+' 322v12',black,.5))+
    line('M420 328'+repeat(135,i=>{
      const v=Math.sin(i*.85)*Math.cos(i*.37);
      return 'L'+(421+i*1.72).toFixed(1)+' '+(328+v*(6+Math.sin(i*.16)**6*(113-1.2*Math.abs(i-80)))).toFixed(1);
    }),black,1.45)+line('M448 328h12l5 -22 4 49 11 -63 8 43 6 -12 5 5h16',red,1.45);
  const grill='<defs><clipPath id="grille"><path d="M78 305V220a44 46 0 0 1 88 0V305Z"/></clipPath>'+
    gradient('aluminium','111 777 fff eee fff aaa 666 fff 141414')+'</defs>'+
    fill('M76 303V219a46 47 0 0 1 92 0V303Z',paper,black,1.6)+
    '<g clip-path="url(#grille)">'+repeat(29,i=>{
      const u=(i-14)/14,x=122+48*Math.sin(u*1.55);
      return line(`M${x} 312V221Q${x} 178 ${122+u*22} 163`,black,1.65)+
        line(`M71 ${166+i*5}q51 ${22-i*.62} 102 0`,black,1.9);
    })+repeat(43,i=>line(`M70 ${130+i*5}l106 72`,black,.45))+'</g>';
  const metal='url(#aluminium)';
  const body=box(110,462,23,105,metal)+box(103,485,37,21,metal,2)+line('M103 505h37',red,2)+
    box(76,558,91,18,metal,5)+box(76,569,91,8,paper)+line('M43 579H213M84 565h73')+
    fill('M55 327V394C55 493 189 493 189 394V327H183V394C183 483 61 483 61 394V327Z',metal,black,2)+
    fill('M77 287H167V392Q165 439 122 442Q79 439 77 392Z',metal,black,2)+
    box(97,430,49,10,metal)+box(110,440,25,10,metal)+
    grill+box(75,300,94,19,metal,2)+box(74,318,96,5,metal)+
    box(78,420,87,7,metal,3)+box(86,428,72,4,metal)+
    repeat(2,k=>group(k?'translate(244 0) scale(-1 1)':'translate(0)',line('M51 330L90 418L64 374L100 326V411L80 381M58 327L104 409M72 328L85 415M81 322L65 375L104 420M59 330L104 398M74 327L78 415M51 330L77 387',black,1.4)+dot(55,330,4)+dot(85,418,3)))+
    ellipse(122,375,90,9,metal)+box(33,373,178,5,metal,2)+box(118,369,8,30,metal)+dot(122,401,6)+line('M95 414H149M60 563H190',black,.8);
  if(preview) return sound+body+line('M325 334h40l21 -67 29 134 35 -178 19 120 15 -21h33',black,9);
  return grid+figure(54,70,0,s.caption)+sound+traces+wave+body+fill("M316 492H486V566H316Z",paper)+
    note(335,523,'/ ',21,red)+note(355,523,'SIGNAL / NOISE',18)+line('M351 532H470')+note(352,551,'— 48 kHz',14)+note(352,568,'— 24 BIT',13);
}

function bench(s,preview){
  const gear=(x,y,scale)=>group(`translate(${x} ${y}) scale(${scale})`,repeat(3,j=>at(0,3-j*1.5,
    radial(17,box(-3,-34,6,10))+dot(0,0,28)+dot(0,0,21)+dot(0,0,15)+dot(0,0,6)+radial(6,dot(0,-18,1.6,black)))));
  const chip=box(-24,-24,48,48,black)+box(-20,-20,40,40,paper,2)+dot(-13,-13,2)+
    radial(4,repeat(9,i=>box(-18+4*i,-30,1.7,7,black)));
  const board=group('translate(308 188) rotate(-32) skewX(8)',box(-3,3,181,290,paper,6)+box(0,0,181,290,paper,6)+box(5,5,171,280)+
    repeat(4,i=>dot(12+157*(i%2),12+266*(i>>1),4))+
    repeat(12,i=>{
      const x=i*11+25;
      return line(`M${x} 32v45l${38-i*7} 38v45l${i*7-38} 38v58M${x+3} 32v39l${38-i*7} 38v55l${i*7-38} 38v44`,black,.72)+
        dot(x,32,2)+dot(x,256,2);
    })+repeat(8,i=>at(15+20*i,16,box(0,0,14,8)+box(3,2,8,4,black)))+
    repeat(28,i=>at(i%2?10:158,38+16*Math.floor(i/2),box(0,0,10,6)+line('M3 0V6M7 0V6')))+
    repeat(8,i=>at(32+i*16,275,box(-5,-4,10,8)+line('M-3 -4V4M3 -4V4M-4 7H3')))+
    repeat(14,i=>at(32+(i%2)*103,82+Math.floor(i/2)*14,box(0,0,12,6)+line('M3 0V6M9 0V6M0 9h13')+dot(16,3,1.5)))+
    at(87,128,chip)+group('translate(65 221) scale(.7)',chip)+group('translate(136 227) scale(.55)',chip)+
    group('translate(48 56) scale(.43)',chip)+group('translate(130 48) scale(.4)',chip));
  const iron=line('M567 36C619 -10 632 0 641 46S671 125 712 110',black,6)+
    line('M567 35C619 -11 632 -1 641 45S671 124 712 109',paper,2,dashed)+
    at(568,34,box(-11,-14,22,38,black,6)+box(-15,7,30,135,'url(#iron)',11)+
      box(-17,115,34,14,'url(#iron)',4)+box(-9,132,18,29,'url(#iron)',3)+
      box(-7,163,14,75,'url(#iron)',2)+repeat(6,i=>line('M-10 '+(135+i*4)+'h20'))+
      fill('M-6 238L0 275L6 238Z','url(#iron)',black,1.8),39);
  const notebook=group('translate(24 195) rotate(-16) scale(1.025 1.055)',dimension(2,436,297,'NOTEBOOK / GRID')+
    repeat(6,i=>box(-5+i,14-i*3,290,402,paper,16))+
    box(6,4,279,390,paper,12)+box(9,6,270,382,'url(#pages)',10)+
    repeat(17,i=>at(8,24+i*21,dot(0,0,5,black)+line('M1 2C-28 -12 -27 11 -13 12',black,6)+line('M1 2C-28 -12 -27 11 -13 12',paper,2)))+
    line('M123 54L94 75L121 96M162 54L188 75L162 96M155 43L129 108',black,7)+
    repeat(14,i=>{
      const x=49+(i%4)*8,y=123+10*i;
      return line(`M${x} ${y}h${22+i%3*14}m7 0h${12+3*(i%8)}m5 0h${20+i*31%70}`,i===5||i===11?red:black,4);
    })+line('M36 322H142M50 277V356M36 320l18 3 9 -26 9 51 11 -43 14 23 15 -32 13 27h16M161 279H210V299H231V341H190V318H155V287H169M158 312H231M204 299v43',black,1.5)+
    dot(190,317,4)+dot(231,341,4)+line('M144 260V355M30 357H251',black,.7,dashed)+
    fill('M39 411v38l14 -13 13 13v-38Z',red,black));
  if(preview) return '<defs>'+gradient('iron',silver)+'</defs>'+notebook+at(439,302,group('scale(2.3)',chip),13)+iron;
  return '<defs>'+gradient('iron',silver)+'<pattern id="pages" patternUnits="userSpaceOnUse" width="9" height="9"><circle cx="1" cy="1" r=".5" fill="#736652" stroke="none"/></pattern></defs>'+
    hatch('M0 473L580 245M82 583L593 417M117 49V573M0 417L580 203M0 250L532 85M610 0L320 351M422 237L677 237M528 421H677')+
    dimension(658,422,185,'PCB',-90)+figure(78,64,1,s.caption)+
    dot(340,89,58,'none','#999')+target(340,89)+line('M270 89H417M340 15V168',black,.6,dashed)+
    line('M426 78c-14 -19 12 -26 16 -7C459 117 338 94 360 141C376 176 410 144 386 131S356 154 369 159',black,3)+
    at(472,494,box(0,5,35,26,black)+box(0,0,35,26)+box(4,3,27,20)+repeat(7,k=>line('M'+k*5+' 26v5')),-37)+
    at(518,521,box(-3,0,6,36,'url(#iron)')+repeat(10,i=>line('M-4 '+(i*3+4)+'l8 -3'))+ellipse(0,0,8,4,paper),-35)+
    note(425,417,'PCB',13)+note(425,432,'REV 1.0',12)+gear(580,188,1)+gear(618,240,.78)+board+iron+notebook+
    at(584,465,fill('M-47 0L0 -31L48 0L0 29Z',paper,black,2)+dot(0,0,17)+ellipse(0,-8,13,7,paper)+box(-9,-33,18,25,'url(#iron)')+box(-4,-57,8,25,'url(#iron)',4))+
    note(424,620,'/ ',20,red)+note(448,620,'BENCH / TEST / REPEAT',17)+line('M440 630H610');
}

// An axonometric build station. The lid and keyboard share the hinge axis.
function laptop(s,preview) {
  const alloy='#c8cbd0', ink='#12151b', white='#fffaf0', accent='#ff3631';
  const defs='<defs>'+gradient('case-metal','737983 e4e4e0 fffdf6 b7b9bd f8f8f3 a2a4ac')+
    gradient('key-deck','e7e7e4 a4a7b0 e8e8e6 fffffb c2c5c8','x2=".85" y2=".35"')+
    gradient('terminal-bg','242730 101218 0b0e14','x2=".75" y2=".9"')+
    '<pattern id="laptop-shadow" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 4L4 0" stroke="currentColor" stroke-width=".8"/></pattern></defs>';
  const construction=fade(.65,hatch('M6 174L504 18M7 437L591 254M60 587L596 419M29 114V503M455 18V543M577 370V580M179 511V623'))+
    figure(30,47,2)+target(561,42,red)+
    dimension(26,454,170,'',46)+dimension(195,593,398,'',-17.43)+
    line('M202 110L233 53H348M503 347L537 278H591',black,.9)+
    dot(233,53,3,red,'none')+note(245,44,'DISPLAY',13)+
    note(535,268,'I/O',14)+target(29,174)+target(577,424,red);
  const lid=group('matrix(.94 -.295 .1 .95 29 175)',
    box(-4,4,428,265,ink,13)+box(0,0,426,263,'url(#case-metal)',12)+
    box(3,3,420,258,ink,10)+box(12,14,402,228,'url(#terminal-bg)',4)+
    dot(213,8,2.3,'#4c555d',ink)+dot(214,7.5,.8,white,'none')+
    line('M13 46H413M54 46V214','#697480',.7)+
    [accent,alloy,white].map((c,i)=>dot(30+i*14,30,4,c,'none')).join('')+
    note(120,35,'cylus / night-build.js',13,alloy)+line('M385 27h16M385 33h11',white,1)+
    repeat(6,i=>note(27,69+25*i,'0'+(i+1),12,'#7e8594'))+
    note(70,71,'const',17,accent)+note(132,71,'team = await',17,white)+
    note(92,96,'connect();',17,'#a5d9f3')+
    note(70,146,'while',17,accent)+note(132,146,'(night) {',17,white)+
    note(92,171,'team.build();',17,'#ffd59a')+note(70,196,'}',17,white)+
    '<rect class="cursor" x="89" y="182" width="9" height="16" fill="#ff3631" stroke="none"/>'+
    line('M13 211H413','#545763',.8)+note(27,231,'>_',14,accent)+note(58,230,'main',13,alloy)+
    note(355,230,'UTF-8',12,alloy)+
    line('M312 101l-28 25 28 25M363 101l28 25-28 25',white,9)+line('M350 83l-25 86',accent,10)+
    fill('M267 14H401L250 242H116Z','#ffffff09')+
    line('M182 253H242','#73757c',2));
  // Keep a fixed pitch across rows, including the return key and space bar.
  const keys=repeat(6,row=>{
    const sizes=[[1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],[1,1,1,1,1,1,1,1,1,1,1,1,1,2],
      [1.5,1,1,1,1,1,1,1,1,1,1,1,1,1.5],[1.75,1,1,1,1,1,1,1,1,1,1,1,2.25],
      [2.5,1,1,1,1,1,1,1,1,1,1,2.5],[1,1,1,1.5,6,1.5,1,1,1]][row];
    let x=33;
    return sizes.map((size,k)=>{
      const w=size*24-3, hot=(row===0 && !k)||(row===3 && k===12);
      const cap=at(x,20+row*22,box(0,2,w,19,'#08090d',3)+box(0,0,w,18,hot?'#ed1519':'#23262d',3)+
        line('M3 2h'+(w-6),'#ffffff63',.9)+
        (hot && row===3 ? line('M36 5v6H16l4 -4m-4 4 4 4',white,1.6):line('M6 8h'+(size>1?9:4),alloy,1.4)));
      x+=24*size;
      return cap;
    }).join('');
  });
  const base=fill('M55 422L455 296L577 424V435Q577 440 569 443L185 565Q179 567 172 560L57 440Q54 437 55 422Z','url(#case-metal)',ink,1.7)+
    fill('M55 422L177 550L177 563L58 440Z','#646773',ink)+
    line('M77 451l12 13M95 470l7 7M135 512l14 15',ink,5)+
    line('M179 552L574 427',ink,1)+line('M339 503l75 -24',ink,4)+
    group('matrix(.94 -.295 .514 .54 55 422)',
      box(0,0,426,237,'url(#key-deck)',9)+box(27,15,372,139,'#797e86',7)+keys+
      repeat(2,i=>repeat(28,j=>line('M'+(i?404:9)+' '+(22+j*4.5)+'h13','#4e5358',1.2,dashed)))+
      box(140,163,146,68,'#cccfd3',5)+line('M140 169Q140 163 146 163H280Q286 163 286 169V226Q286 231 280 231H146Q140 231 140 226Z','#626775',1.4)+
      at(338,180,box(0,0,56,33,ink,3)+note(6,22,'</>',18,white)+fill('M39 30L49 3H55L45 30Z',red),-8)+
      box(25,0,376,9,ink,2));
  const cord='M89 465C43 477 1 502 47 552S137 548 96 604C68 642 175 674 260 630';
  if(preview) return defs+lid+base+group('matrix(.94 -.295 .1 .95 29 175)',
    repeat(4,i=>box(72+i%2*22,69+i*32,160-i*19,11,i%2?white:accent,3)));
  return defs+construction+fill('M51 454L436 330L576 454L155 590Z','url(#laptop-shadow)')+
    line(cord,ink,8)+line(cord,'#f44034',5)+line(cord,'#ff9780',1)+
    at(260,630,box(-5,-6,35,12,ink,2)+box(27,-4,16,8,'url(#case-metal)')+line('M0 -6V6M5 -6V6',alloy),-28)+
    lid+base+note(346,614,'BUILD',18)+note(412,614,'/',18,red)+note(437,614,'BREAK',18)+
    note(505,614,'/',18,red)+note(529,614,'SHIP',18)+line('M346 626H575')+tick(575,626,red);
}

// Ridgelines follow hand-plotted peaks. Offset contours converge on the
// summit and spread into the valleys, with separate folds for each slope.
function hills(s){
  const palette=['#c2cbbb','#d7dbc9','#a4b3a1','#81957f','#455f53','#627760','#273f37'];
  const profiles=[
    [210,190,150,134,108,145,174,187,220,235,205,198,178],
    [228,187,165,183,217,243,268,250,253,213,242,226,203],
    [381,350,330,299,265,278,238,254,269,261,233,248,251],
    [438,393,359,314,301,286,292,303,306,285,247,271,255],
    [534,510,466,415,361,338,298,239,220,197,250,318,337],
    [587,542,509,474,428,411,357,304,345,386,429,462,500],
    [608,587,545,539,492,457,413,394,411,469,495,521,561]
  ];
  const ridge=(j,profile)=>{
    const points=Array.from({length:211},(_,i)=>{
      const u=i*12/210,k=Math.min(11,Math.floor(u)),t=u-k;
      const y=profile[k]+(profile[k+1]-profile[k])*t+
        3*Math.sin(i*.37+j)+1.8*Math.sin(i*.87)+1.3*Math.sin(i*2.1+j)+.65*Math.sin(i*17);
      return Math.round(y);
    });
    const outline='M0 '+points[0]+repeat(210,i=>'L'+(i+1)*3+' '+points[i+1]);
    const grooves=repeat(j<4?42:91,n=>{
      const t=n/76;
      const d=repeat(108,k=>{
        const u=Math.min(210,k*2);
        const x=u*3+t*17*Math.sin(k*.14+j+t*1.8)+6*t*Math.sin(k*.4)+2*Math.sin(k*.61+n*.25);
        const y=points[u]+n*(j<4?2.7:3.1)+t*(14*Math.sin(k*.32+t*3)+23*Math.cos(k*.13+j))+2*Math.sin(k*.42+n*.19)+1.1*Math.sin(n*k*.87);
        return (k?'L':'M')+Math.round(x)+' '+Math.round(y);
      });
      return line(d,n%4===0?'#182e23':'#f9f1d7',n%6===0?1:.6);
    });
    const trees=j<3?'':repeat(3,r=>{
      let d='';
      for(let u=0;u<=210;u++){
        const x=u*3;
        if(j===4 && x>337&&x<510 || j===6&&x<385 || j===5&&x>293&&x<355) continue;
        const h=2+Math.sin(13*u+r)**2*7;
        const y=points[u]+6+r*6-h;
        d+='M'+x+' '+Math.round(y)+'l-3 6 2 -1 -5 7 4 -2 -5 8 13 1 -5 -7 4 1 -4 -7 2 1Z';
      }
      return fade(.33,fill(d,'#122e29'));
    });
    const light=j<3?'#f6eed7':j===6?'#81937b':'#adb192';
    const shadow=j<3?'#8c9e92':'#142e2b';
    const tones=gradient('ridge'+j,[light,light,palette[j],shadow,palette[j],light,shadow,shadow,palette[j]].map(c=>c.slice(1)).join(' '),'x1=".2" y1=".5" x2=".93" y2=".2"');
    return `<defs>${tones}</defs><g class="contourSet" style="--lag:${j*50}ms">${fill(outline+'V650H0Z',palette[j],'#4a5d4e',.6)}
      ${fade(j<3?.3:.65,fill(outline+'V650H0Z','url(#ridge'+j+')'))}
      ${fade(.29,grooves)}${trees}</g>`;
  };
  const layers=profiles.map((p,j)=>ridge(j,p)).join('');
  const path='M41 583Q154 577 190 550C220 518 225 532 277 488S360 438 330 429S279 424 311 408S386 367 394 355S341 330 372 319S465 286 455 271S398 267 420 248L462 197';
  const hiker=dot(2,-30,3.8,black)+fill('M-4 -25L4 -26L7 -14L4 -11L6 -2L9 0L3 0L0 -10L-4 1H-9L-6 -3L-4 -13Z')+
    box(-8,-24,6,12,black,2)+line('M2 -22L9 -14L13 -17M12 -17L10 -1',black,1.6);
  const summit=at(460,196,line('M0 0V-74',black,3)+dot(0,-74,2,black)+fill('M0 -71L48 -60L23 -51L0 -47Z',red)+fill('M0 -71Q24 -75 28 -64V-48Q17 -54 0 -44Z'))+
    line('M478 204L527 139H613M593 140V469M582 462H604',black,.8)+
    note(528,129,s.caption.split('/ ')[1],16)+note(500,182,'▲ ELEV. APPROX.',12)+note(516,198,'1,372 M',15)+target(609,116,red);
  return `<defs><linearGradient id="mist"><stop stop-color="white"/><stop offset=".3" stop-color="white" stop-opacity="0"/></linearGradient>
      <clipPath id="range"><path d="M135 1H630V646H0V581L135 478Z"/></clipPath></defs>
    <g clip-path="url(#range)">${layers}
      ${fill('M0 0H630V646H0Z','url(#mist)')}
      ${fade(.5,line(path,'#efd8ab',6))}${line(path,red,2.6,'stroke-dasharray="6 4" class="trail"')}
      ${[[311,408],[394,355],[372,319],[420,248],[455,271]].map(([x,y])=>dot(x,y,2.6,paper,red)).join('')}
      ${repeat(5,i=>at(190+i*22,550-i*16,hiker,i%2?12:4))}</g>
    ${note(170,77,'FIG. 04',16)}${line('M170 84H230L251 111M135 0V674M135 646H607',black,.75)}
    ${summit}${dimension(137,668,426)}${note(234,686,info.coordinates,13)}${tick(135,0)}${tick(592,0)}`;
}

function treasure(s,preview){
  const trees=repeat(8,i=>at(i*27,0,line('M0 15V4M-5 1L0 8L5 -2',black,.7)+
    repeat(3,j=>dot(-5+j*5,4*Math.cos(j*4),7,'none','#716c60'))));
  const block=(x,y,w,h,angle=0)=>at(x,y,box(0,6,w,h,black)+box(0,0,w,h)+
    line(`M${w+6} 1V${h+10}H-4V-4H${w+6}Z`,black,.45,dashed),angle);
  const campus=at(164,132,
    line('M-18 -110L-31 440M-24 -110L-37 440M-51 -110L-64 440M-58 -110L-72 440M-95 80H-54M-88 105H-54M-60 340H370M-60 367H350',black,1.8)+
    line('M13 -79V-11H238L410 16M18 -86V-16H244L412 8M29 26H223Q256 26 255 48V131Q256 163 216 163H34Q1 163 1 137V43Q1 26 29 26ZM8 176H101Q126 176 126 198V317H12Q2 317 2 299V194Z',black,.9)+
    line('M-150 73H-96V-99H-140M-64 116H-168M-78 326H-160V148H-80M165 381H-70M144 328V191Q144 178 157 178H220Q267 178 267 119V39L415 60',black,.7)+
    repeat(8,i=>line('M'+(130+i*3)+' 36v18M'+(141+i*3)+' 94v39',black,.55))+
    line('M5 8H233L387 33M5 16H231L385 41M15 169H239M118 178V324M4 331H277M-2 190H114M94 197V309M218 72V155',black,.6)+
    block(31,45,62,74)+block(38,117,58,13)+block(112,62,33,38)+block(161,45,63,23)+block(188,74,20,45)+block(165,91,20,30)+
    block(101,97,26,39)+block(30,202,51,97)+block(158,212,29,41)+block(187,254,40,19)+block(168,287,45,22)+
    at(267,12,group('scale(.57)',trees),12)+at(259,166,group('scale(.63)',trees),78)+at(141,180,group('scale(.47)',trees),79)+at(43,-44,trees)+at(-89,204,trees,90)+at(155,371,trees)+at(44,144,group('scale(.55)',trees))+
    repeat(6,i=>group(`translate(${3*i} ${3*i})`,line('M396 41C309 4 281 27 289 85C297 143 233 158 255 220S353 284 313 351Q367 367 398 278',black,.5)))+
    line('M-113 197H-83M-107 202V272H-153M-113 222H-153M-113 246H-153M32 397H113V444H208V390M39 404H106V450H214',black,.8),31);
  const pins=[[167,143],[108,263],[209,334],[360,275],[232,522]];
  const trail=line('M167 143L108 263L209 334Q368 444 360 275Q405 330 332 390L232 522',red,3.6,'stroke-linecap="round" stroke-dasharray="1 5" class="trail"')+
    pins.map(([x,y],i)=>at(x,y,fill('M-15 -22L0 0L15 -22Z',red,black)+dot(0,-22,16)+dot(0,2,4,red)+note(-8,-16,'0'+(i+1),16))).join('')+
    at(49,337,note(0,0,'CHECKPOINT',11),-60)+note(170,163,'START',13)+note(241,543,'FINISH',12);
  const compass=at(402,111,dot(0,0,42)+radial(4,fill('M0 -46L7 0H-7Z',black)+fill('M0 -46V0H-7Z',paper,black,.6)+fill('M-25 -25L0 -5V0L-5 0Z'))+fill('M0 -39L7 0H0Z',red)+note(-4,-51,'N')+note(-4,61,'S')+note(49,5,'E')+note(-59,5,'W'));
  const card=at(368,455,fade(.17,box(5,5,120,198,black,6))+box(0,0,120,198,paper,6)+
    line('M0 21H120M19 1V21M15 114H102M15 121H102M15 129H86M15 137H57M7 160H113')+
    tick(10,10,red)+note(33,42,'Clue 01',15)+note(43,103,'?',74)+
    note(15,185,s.caption,16)+line('M91 149l8 -10',red,2),10);
  if(preview) return fill('M40 106L160 55L287 109L423 51V408L287 466L160 412L40 463Z',paper,black,7)+
    line('M160 55V412M287 109V466M42 164L420 328M45 346L400 202',black,4)+
    line('M91 339L195 186L309 293L408 122',red,14,'stroke-dasharray="12 9"')+
    dot(91,339,15,red)+dot(195,186,15,red)+dot(309,293,15,red)+
    group('translate(-400 -94) scale(2)',compass);
  return '<defs><clipPath id="town"><rect x="15" y="46" width="453" height="582"/></clipPath></defs>'+
    hatch('M15 18V670M469 19V665M0 46H489M0 626H487')+
    dimension(15,29,454)+dimension(492,625,579,'',-90)+
    '<g clip-path="url(#town)">'+campus+'</g>'+compass+trail+card+
    tick(0,46)+tick(0,626)+note(42,67,'FIG. 05',18)+line('M29 65l8 -10',red,2)+line('M32 77H109');
}

function arena(s,preview){
  const graphite='#101119', bright='#fffdfa', scarlet='#ed0b17';
  const defs='<defs>'+
    gradient('pad-shell','b0b3b6 fffffc e4e3df fcfaf3 cacbd0 83858b','x2=".22" y2="1"')+
    gradient('pad-edge','14151c 444751 050609 20232b 030506 44454e 101217')+
    gradient('pad-rubber','545766 24242d 12121b 06080d','x2=".32" y2="1"')+
    gradient('pad-red','ff5240 ee0816 c0000c 860318','x2=".3" y2="1"')+
    '<pattern id="pad-dots" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".95" stroke="none" fill="#050507"/></pattern></defs>';
  const grip='M-118 -94C-172 -108 -202 -71 -215 -13C-230 44 -244 141 -215 159C-166 191 -139 78 -100 65Q-81 77 -53 65H53Q81 77 100 65C139 78 166 191 215 159C244 141 230 44 215 -13C202 -71 172 -108 118 -94Q0 -82 -118 -94Z';
  const shoulder=fill('M103 -82L110 -102Q163 -116 183 -88L191 -64Z','url(#pad-rubber)',graphite,2)+
    line('M116 -99Q165 -108 179 -87','#97999e',2);
  const edge=fill('M176 -72Q226 -18 221 122Q219 155 198 158C240 72 156 31 107 50L190 -13Z','#656871')+
    fill('M217 61Q231 140 204 157Q176 167 142 96Z','url(#pad-dots)')+
    line('M113 59Q166 43 198 82Q214 102 210 132','#31323b',1.4)+
    line('M164 -74Q199 -54 201 2','#fff',3);
  const mirror=body=>body+group('scale(-1 1)',body);
  const body=mirror(shoulder)+at(0,11,fill(grip,'url(#pad-edge)',graphite,3))+
    fill(grip,'url(#pad-shell)',graphite,2.6)+mirror(edge)+
    line('M-179 -69Q-163 -93 -122 -89Q0 -75 122 -89Q163 -93 179 -69',bright,3);
  const cross='M-14 -44H14V-14H44V14H14V44H-14V14H-44V-14H-14Z';
  const dpad=at(-136,-14,dot(0,0,61,'#ffffff75','#92949c')+dot(0,0,53,'#b1b2b5',bright)+
    at(0,3,fill(cross,graphite,graphite,5))+fill(cross,'url(#pad-rubber)',graphite,1.5)+
    radial(4,fill('M-6 -30L0 -37L6 -30Z',bright)+line('M-11 -42H11','#b7b8bb',1.4))+
    dot(0,0,10,'#080a0f','#494a4e'));
  const buttons=at(136,-14,dot(0,0,61,'#ffffff6e','#a6a6ac')+
    ['Y','B','A','X'].map((key,i)=>at([0,36,0,-36][i],[-36,0,36,0][i],
      dot(0,2,20,'#777780',bright)+dot(0,1,18,'#660011',graphite)+
      dot(0,-3,17,'url(#pad-red)',graphite)+line('M-13 -10Q-6 -21 7 -16','#ffb190',1.6)+
      note(-5,-0.5,key,16,bright))).join(''));
  const stick=dot(0,0,45,'#d2d1ce','#8d8c92')+dot(0,0,41,'url(#pad-edge)',bright)+
    dot(0,0,36,'#07080c','#565560')+dot(0,-5,32,'url(#pad-rubber)',graphite)+
    dot(0,-8,29,'url(#pad-rubber)','#777980')+dot(0,-8,22,'#171820','#090a10')+
    dot(0,-8,21,'url(#pad-dots)','#51525d')+at(0,-8,radial(36,line('M0 -25v-2','#979ba3',1)));
  const hub=fill('M-79 -76H79L67 -40Q63 -29 52 -29H-52Q-63 -29 -67 -40Z','url(#pad-rubber)',graphite,2)+
    line('M-72 -71H72',scarlet,3)+
    repeat(3,i=>fill(`M${i*12-20} -43l12 -17h8l-12 17Z`,i===2?scarlet:bright))+
    mirror(at(48,-8,box(-11,-4,22,8,graphite,4)+line('M-6 -1H6','#888a95'),-18))+
    repeat(3,j=>repeat(5,i=>dot(i*7-14,7*j-9,1.7,graphite,'none')))+
    dot(0,36,13,graphite,'#7d7d80')+line('M-4 31a7 7 0 1 0 8 0M0 28V36',bright,1.7);
  const pad=at(305,214,body+dpad+buttons+at(-66,42,stick)+at(66,42,stick)+hub,-14);
  if(preview) return defs+pad;
  const cable='M281 132C247 43 368 78 376 37C384 -4 226 3 226 51S73 45 76 110';
  const grid=hatch('M26 88H572M60 30V405M533 34V408M25 397H569M300 20V419')+
    figure(24,33,5,s.caption)+target(533,88,red)+target(60,397)+
    note(471,390,'A / B / X / Y',15)+line('M572 397H456L420 319');
  return defs+grid+at(294,217, dot(0,0,162,scarlet,'none')+dot(0,0,162,'url(#pad-dots)','none')+
    radial(72,line('M0 -170v-6',black,1)))+
    fill('M5 296L589 41L403 142ZM182 392L571 174L540 213Z',black)+
    fill('M14 250L222 141L165 184ZM341 364L591 207L501 286Z',scarlet)+
    line(cable,black,8)+line(cable,'#92939b',1.6)+
    at(76,106,box(-9,0,18,24,graphite,2)+box(-7,24,14,16,'#c2c5c8')+line('M-4 34h2M2 34h2',graphite,3),-16)+pad+
    dimension(209,427,347,'THE ARENA');
}

// Night landscape framed by the same drafting marks as the other plates.
function campsite(s,preview) {
  const night='#101422', gold='#ffd492', coal='#1e1519';
  const defs='<defs><clipPath id="camp-view"><circle cx="259" cy="332" r="229"/></clipPath>'+
    gradient('twilight','0c101c 1d2339 65424c f1814a ffc46d','x2="0" y2="1"')+
    gradient('camp-wood','ffab45 9a401e 472024 201419 100f17','x2="0" y2="1"')+
    gradient('camp-flame','ff3921 f3540e ff9a0d ffed88','x2="0" y2="1"')+
    '<radialGradient id="camp-glow"><stop stop-color="#ffbe4f"/><stop offset=".43" stop-color="#ff6d18" stop-opacity=".58"/><stop offset="1" stop-color="#f33b12" stop-opacity="0"/></radialGradient>'+
    '<pattern id="camp-grain" patternUnits="userSpaceOnUse" width="4" height="4"><circle cx="1" cy="1" r=".6" fill="#ffdebb" stroke="none"/></pattern></defs>';
  const sky=box(20,90,480,320,'url(#twilight)')+
    repeat(98,i=>{
      const x=35+i*127%450, y=100+i*i*13%206;
      return i%13 ? dot(x,y,.5+i%4*.25,'#ffebcd','none') : at(x,y,fill('M0 -6L1 -1L5 0L1 1L0 6L-1 1L-5 0L-1 -1Z',gold));
    })+
    fill('M166 163A31 31 0 1 0 204 205A32 32 0 0 1 166 163Z','#fff2c8')+
    line('M293 210l86 -57M303 212l35 -23','#ffe8b8',.9)+dot(293,210,1.7,gold,'none')+
    fill('M0 299L70 265L105 283L168 243L189 264L201 258L228 283L282 251L305 266L365 220L424 279L455 248L518 288V446H0Z','#623e49')+
    fill('M365 220L345 255L361 249L324 303L382 265L397 280L375 248L392 257ZM168 243L140 281L167 266L161 293L189 264Z','#bd6860')+
    fill('M0 250L132 333L160 301L212 343L312 315L408 268L518 309V430H0Z','#342438')+
    fill('M0 320Q108 302 211 382L401 319L518 337V600H0Z','#151420');
  function pine(x,y,h,c) {
    const branches=repeat(9,i=>{
      const top=-100+i*9, w=4+i*2.3;
      return fill(`M0 ${top}l${w} 19 -${w*.52} -4 3 5 -${w*.48+3} -4 -${w*.64} 4 2 -6 -${w*.36+2} 4Z`,c);
    });
    return group(`translate(${x} ${y}) scale(${h/100})`,box(-1.3,-80,2.6,80,c)+branches);
  }
  const woods=repeat(35,i=>pine(18+i*14,361+13*Math.sin(i*.61),50+33*Math.cos(i*2.4),'#252032'))+
    repeat(17,i=>pine(20+i*30,398+13*Math.cos(i*5),64+52*Math.sin(i*8),night))+
    pine(68,436,235,night)+pine(111,411,155,night)+pine(451,446,233,night)+pine(410,412,163,night)+
    fill('M21 391Q250 357 507 398V590H21Z',night)+
    repeat(41,i=>line(`M${65+(109*i)%355} ${405+i*37%109}l${3+i%7*2} -1`,'#e78a4b',1,'opacity=".48"'));
  const tent=at(95,399,
    fill('M-8 0L38 -55L106 -47L129 -4L64 7Z','#ec631f',coal,2)+
    fill('M38 -55L64 7L-8 0Z','#ffb83f',coal,1.4)+
    fill('M38 -47L43 4L11 2Z',coal)+fill('M38 -47L59 5L43 4Z','#ffe791')+
    line('M-22 3L38 -55L98 11M89 -49L113 -2M57 -52L81 5',gold,.8));
  const landscape='<g clip-path="url(#camp-view)">'+sky+woods+tent+
    fade(.19,box(10,103,500,460,'url(#camp-grain)'))+dot(259,409,179,'url(#camp-glow)','none')+'</g>';
  const log=box(-116,-19,232,38,'url(#camp-wood)',6)+
    repeat(14,i=>line(`M${-105+i*31%172} ${i*17%31-15}l${15+i%6*4} -2 5 2`,i%3?coal:'#ff9b48',1.5))+
    ellipse(112,0,11,19,'#e4964b',coal)+ellipse(112,0,7,14,'#c46a33',coal)+ellipse(112,0,3,8,'#653027',coal);
  const hearth=ellipse(259,497,144,18,'#100e18','none')+
    at(259,466,group('scale(-1 1)',log),-18)+at(259,466,log,18)+
    repeat(10,i=>at(116+i*31,499+21*Math.sin(i*.35),
      fill('M-21 6L-17 -6L-4 -13L11 -11L19 -2L21 6L3 9Z','#332430','#110f17',1.4)+
      fill('M-17 -6L-4 -13L11 -11L-2 -6L-9 2Z','#ad6441')+fill('M-9 2L-2 -6L11 -11L19 -2L10 -5Z','#754034'),9*Math.sin(i*5)));
  const blaze=at(259,457,
    fill('M-4 8C-62 9 -104 -33 -81 -109Q-78 -79 -51 -67C-87 -133 -25 -140 -48 -203C-24 -191 -12 -165 -17 -144C15 -180 12 -222 -4 -251C64 -197 52 -144 29 -102C58 -118 65 -144 63 -166C103 -116 62 -80 70 -62Q83 -77 87 -99C105 -28 59 9 -4 8Z','url(#camp-flame)')+
    fill('M-8 7Q-70 0 -67 -64L-35 -39C-58 -86 -22 -103 -31 -153Q-11 -143 -12 -110Q31 -154 23 -189C61 -128 -5 -94 13 -62Q52 -85 61 -112C69 -70 39 -54 55 -37L72 -60Q61 10 -8 7Z','#ffbc22')+
    fill('M-5 7Q-57 -5 -39 -61L-24 -37C-31 -86 5 -94 4 -131Q25 -110 13 -81Q-2 -51 9 -39L38 -80Q58 -6 -5 7Z','#fff0a4')+
    fill('M-4 4Q-25 0 -15 -44L-3 -28L13 -62Q9 -37 23 -30Q28 0 -4 4Z','#fffcdf')+
    line('M-46 -184C-30 -137 -77 -129 -49 -81M12 -222Q48 -175 24 -136M70 -142Q78 -114 58 -84','#ffce45',2));
  const sparks=repeat(22,i=>{
    const x=259+(i%2?1:-1)*(25+i*47%67), y=407-i*6.7;
    return `<path class="ember" style="animation-delay:-${i*.37}s" d="M${x} ${y}q-5 -5 3 -${6+i%6}Z" fill="${i%3?'#ff8334':gold}" stroke="none"/>`;
  });
  if(preview) return defs+landscape+dot(259,332,229,'none',black)+hearth+blaze;
  return defs+hatch('M259 44V624M5 332H513M30 75V590M488 75V590M5 103H513M5 561H513')+
    figure(34,46,6,s.caption)+at(469,51,line('M0 -6V26')+fill('M0 -12L6 4L0 1L-6 4Z',red)+note(-4,-18,'N',13))+
    dot(259,332,238,'none',black)+at(259,332,radial(72,line('M0 -241v-5',black,.8)))+
    landscape+dot(259,332,229,'none',black)+hearth+'<g class="camp-flame">'+blaze+'</g>'+sparks+
    target(259,94,red)+target(21,332)+target(497,332)+
    line('M31 608H132L186 519M487 608H397L349 491')+
    dot(186,519,3,red,'none')+dot(349,491,3,red,'none')+
    note(31,600,'FIRE RING',16)+note(414,600,'LOG STACK',16)+dimension(31,643,456,'THE CIRCLE');
}

function deck(s,preview){
  const defs='<defs>'+gradient('groove','171618 070709 101012 4d4946 101011 030304 151416','x2=".83" y2=".62"')+
    gradient('mirror',silver,'gradientUnits="userSpaceOnUse" x1="40" y1="107" x2="397" y2="224"')+
    gradient('sphere','282628 ede8df 373432 121314 908f88 eee 19191a','x2="1" y2=".4"')+
    '<clipPath id="vinyl-edge"><path d="M90 260L240 288Q374 413 455 324V470H90Z"/></clipPath><clipPath id="globe"><circle r="60"/></clipPath></defs>';
  // Project mirror facets onto a sphere, including the foreshortened edge.
  const facets=repeat(18,row=>repeat(22,col=>{
    const u=col-11,v=row-9;
    function project(a,b) {
      const lat=b*Math.PI/18, lon=a*Math.PI/22;
      return [60*Math.sin(lon)*Math.cos(lat),60*Math.sin(lat)+4*Math.cos(lon)*Math.cos(lat)]
        .map(n=>n.toFixed(2)).join(' ');
    }
    const light=Math.exp(-((u-3)**2+(v+3)**2)/8);
    const val=Math.min(255,Math.round(17+light*248+95*Math.sin(u*2.36+v*.47)**6+103*Math.cos(u*.8-v*1.51)**8));
    return fill('M'+project(u,v)+'L'+project(u+1,v)+'L'+project(u+1,v+1)+'L'+project(u,v+1)+'Z',
      'rgb('+val+','+val+','+val+')','#faf7ef',.68);
  }));
  const globe=at(258,157,dot(0,0,61,'url(#sphere)')+facets+dot(0,0,60,'none','#fff8'));

  // Each stripe follows the twist of the polished tube. Reflections bunch
  // up at the inside bend and fan out again at the front of the record.
  const shades=['#14100f','#e7dcd2','#403937','#171413','#0b0909','#1e1819','#403a37','#b2a8a3','#ebe9e6','#fff','#f7f5ef','#d5cbc1','#706864','#251d1b','#070706','#120e0f','#292122','#090503','#9c9190','#fff','#171514'];
  const chrome=shades.map((c,k)=>{
    const t=k/20;
    const d=`M361 277C241 ${233-t*28} ${151+t*28} ${92+t*84} ${69+t*42} ${169+t*17}
      C${-5+t*95} ${261-t*41} ${155+t*47} ${301-t*38} ${231+t*22} ${377-t*51}
      C${314+t*29} ${461-t*49} ${433-t*12} ${447-t*51} ${449-t*12} ${326+t*15}`;
    const glimmer=gradient('metalStripe'+k,c.slice(1)+' '+(k%6===0?'ffffff':'362e2b')+' '+c.slice(1)+' '+(k%5===0?'ede2d8':'1e1917')+' '+c.slice(1)+' ffffff '+c.slice(1)+' 0e0908 '+c.slice(1)+' '+(k%5===0?'f8ede2':'302825'),'x2="1" y2=".08"');
    return '<defs>'+glimmer+'</defs>'+line(d,'url(#metalStripe'+k+')',4.1);
  }).join('');
  const sheen=repeat(3,k=>at(0,0,repeat(60,i=>{
    const theta=(i-30)*.009;
    const p=r=>[r*Math.cos(theta),r*Math.sin(theta)].join(' ');
    return fade(.31*Math.exp(-((i-30)**2)/213),fill('M'+p(40)+'L'+p(113)+'L'+[113*Math.cos(theta+.011),113*Math.sin(theta+.011)].join(' ')+'Z','#fff'));
  }),[-37,142,176][k]));
  const vinyl=at(338,296,dot(0,0,114,'url(#groove)')+sheen+
    repeat(61,i=>dot(0,0,42+i*1.14,'none',i%5?'#14141444':'#f4efe629'))+
    dot(0,0,39,paper,'#842015')+dot(0,0,34,paper,'#ab8371')+dot(0,0,5,black,red));
  const eq=repeat(39,i=>line(`M${82+i*8} 485v-${Math.round(13+Math.sin(i*.69)**2*43+64*Math.exp(-(((i-17)/4)**2)))}`,i>11&&i<23?red:black,6,`class="eq" stroke-dasharray="2 2" style="animation-delay:-${i*.16}s"`));
  const platter=ellipse(0,0,71,30,paper)+ellipse(0,0,68,27)+ellipse(0,0,58,24)+ellipse(0,0,23,9)+dot(0,0,3,black)+
    line('M-78 0H76M0 -32V36M65 -27L39 12L52 18M68 -27L41 11',black,1.2)+
    dot(-66,24,6)+dot(-52,24,4)+dot(64,-25,4);
  const mixer=at(57,489,box(-1,84,395,22,paper,3)+line('M0 98H392M14 107v5h39v-5M333 107v5h39v-5',black,2)+
    fill('M37 0H355L394 85H0Z',paper,black,1.5)+at(85,43,platter)+at(305,43,platter)+
    repeat(2,k=>at(40+k*217,9,repeat(8,j=>box(12*j,0,8,4,black))+repeat(7,j=>dot(14*j,68,2,black))))+
    repeat(4,i=>line('M'+(51+i*83)+' 92h50',black,2))+

    repeat(6,i=>at(166+i*12,8,line('M0 26V68')+box(-3,30+(i*13)%29,6,5,black)+repeat(3,j=>dot(0,j*9,3)))));
  // Thumbnail: the faceted mirror ball itself, with light beams from its rim.
  if(preview) return defs+
    line('M259 237V177','#141311',3)+dot(259,172,5,'#141311','none')+
    at(259,337,dot(0,0,100,'url(#sphere)')+group('scale(1.65)',facets)+
      '<circle r="100" fill="none" stroke="#f2e8d8" stroke-width="2.4"/>')+
    line('M330 266L395 205',red,9)+line('M188 266L120 195',red,9,'opacity=".85"')+
    line('M348 428L405 470',red,7,'opacity=".7"')+
    at(409,277,fill('M0 -9L2.8 -2.8 9 0 2.8 2.8 0 9-2.8 2.8-9 0-2.8 -2.8Z','#f2e8d8'))+
    at(135,220,fill('M0 -9L2.8 -2.8 9 0 2.8 2.8 0 9-2.8 2.8-9 0-2.8 -2.8Z','#f2e8d8'))+
    at(300,455,fill('M0 -8L2.5 -2.5 8 0 2.5 2.5 0 8-2.5 2.5-8 0-2.5 -2.5Z','#f2e8d8'));
  return defs+line('M259 3V157M0 387H488M254 391V617',black,.7,dashed)+
    line('M303 261L518 37M324 271L518 90',red,2)+line('M349 269L518 145',red,.8)+
    note(322,64,'FIG. 08',19)+line('M321 74H467M324 80L298 104')+note(319,92,s.caption,13)+dimension(44,111,151,'∞ LOOP')+dimension(471,484,295,'',-90)+
    eq+chrome+globe+vinyl+'<g clip-path="url(#vinyl-edge)">'+chrome+'</g>'+
    '<defs><radialGradient id="glint"><stop stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient></defs>'+
    line('M303 401Q407 455 446 333','#fff9',1.5)+line('M313 383Q392 437 441 342','#d3a390',.8)+
    at(238,351,ellipse(0,0,49,10,'url(#glint)','none')+ellipse(0,0,5,39,'url(#glint)','none'),40)+mixer+
    note(74,366,'TURNTABLE — L',12)+note(74,392,'TURNTABLE — R',12)+note(383,440,'EQ — 16 BAND',12)+note(386,472,'BEAM / L',12)+
    line('M77 371H141L164 404M77 399H127L153 420M435 447H374L351 471M432 477H394',black,.7)+
    dimension(71,631,360)+note(319,652,'MIRROR BALL',14)+target(259,37);
}
