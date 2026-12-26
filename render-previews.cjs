// Run from the project root with Node and Playwright to refresh poster previews.
const {writeFileSync}=require('node:fs');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:3,reducedMotion:'reduce'});
    await page.goto(pathToFileURL(resolve('index.html')).href);
    await page.evaluate(()=>{ loadArt(); return document.fonts.ready; });
    await page.waitForFunction(()=>typeof scene==="function");
    // Compose at thumbnail scale using selected parts of each poster.
    const bounds=[
      [12,127,518,464], [0,60,552,582], [15,32,575,545], [260,40,335,270],
      [20,9,491,474], [44,52,538,399], [24,97,470,470], [105,150,310,330]
    ];
    await page.addStyleTag({content:`
      body,html {background:transparent!important}
      body > :not(#proof) {display:none!important}
      #proof {position:relative; height:76px; z-index:0}
      #proof svg {width:100%;height:100%}
    `});
    for (const dark of [false,true]) for (const [i,bound] of bounds.entries()) {
      if (process.argv.length > 2 && !process.argv.slice(2).includes(String(i))) continue;
      const name=await page.evaluate(({i,bound,dark})=>{
        document.documentElement.dataset.theme=dark?'dark':'light';
        const proof=document.querySelector('#proof')||document.body.appendChild(document.createElement('div'));
        proof.id='proof';
        proof.className='drawing';
        proof.style.width=(76*bound[2]/bound[3])+'px';
        proof.innerHTML=scene(stations[i],i,true);
        const svg=proof.querySelector('svg');
        if(!svg) return stations[i].id;
        svg.setAttribute('viewBox',bound.join(' '));
        svg.querySelector('rect[width="100%"]')?.remove();
        svg.querySelectorAll('text').forEach(t=>t.remove());
        if(i===3) {
          const range=svg.querySelector('g[clip-path="url(#range)"]');
          range.insertAdjacentHTML('afterbegin',dot(399,132,83,red,red));
          range.style.setProperty('--line','#141311');
        }

        for (const el of svg.querySelectorAll('path,circle,ellipse,rect')) {
          if(el.closest('defs') || el.getAttribute('stroke')==='none') continue;
          const w=Number(el.getAttribute('stroke-width')||1);
          if([2,3,5,6,7].includes(i) || w<.7) continue;
          el.setAttribute('stroke-width',Math.max(w,[5,4,1,0,3,2.8,3,1][i]));
        }
        return stations[i].id;
      },{i,bound,dark});
      const png=await page.locator('#proof').screenshot({omitBackground:true});
      const data=await page.evaluate(async src=>{
        const img=new Image();
        img.src=src;
        await img.decode();
        const canvas=document.createElement('canvas');
        canvas.width=img.width;
        canvas.height=img.height;
        canvas.getContext('2d').drawImage(img,0,0);
        return canvas.toDataURL('image/webp',.96).split(',')[1];
      },'data:image/png;base64,'+png.toString('base64'));
      writeFileSync('assets/preview-'+name+(dark?'-dark':'')+'.webp',Buffer.from(data,'base64'));
    }
  } finally {await browser.close()}
})();
