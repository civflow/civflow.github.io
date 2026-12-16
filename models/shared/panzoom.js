// Mouse-wheel zoom and drag-to-pan for every <canvas> on a model page. Double-click resets.
(function(){
  const S=new WeakMap();
  const st=c=>{let s=S.get(c);if(!s){s={k:1,x:0,y:0};S.set(c,s);}return s;};
  function wrap(c){
    if(c.parentNode.classList.contains('pz'))return c.parentNode;
    const w=document.createElement('div');w.className='pz';c.parentNode.insertBefore(w,c);w.appendChild(c);
    const h=document.createElement('div');h.className='pz-hint';h.textContent='Scroll to zoom · drag to move · double-click to reset';w.appendChild(h);
    return w;}
  function apply(c){const s=st(c);const w=c.offsetWidth,h=c.offsetHeight;
    s.x=Math.min(0,Math.max(w*(1-s.k),s.x));s.y=Math.min(0,Math.max(h*(1-s.k),s.y));
    c.style.transformOrigin='0 0';c.style.transform=s.k===1?'':`translate(${s.x}px,${s.y}px) scale(${s.k})`;
    c.style.cursor=s.k>1?'grab':'zoom-in';c.parentNode.classList.toggle('zoomed',s.k>1);}
  const local=(c,e)=>{const r=c.parentNode.getBoundingClientRect();return [e.clientX-r.left-c.offsetLeft,e.clientY-r.top-c.offsetTop];};
  const css=document.createElement('style');
  css.textContent='.pz{position:relative;overflow:hidden}.pz canvas{cursor:zoom-in;touch-action:pan-y}.pz-hint{position:absolute;right:8px;bottom:8px;background:rgba(27,39,46,.78);color:#fff;font:600 11px Inter,system-ui,sans-serif;padding:4px 9px;border-radius:10px;pointer-events:none;opacity:0;transition:opacity .3s}.pz:hover .pz-hint{opacity:1}.pz.zoomed:hover .pz-hint{opacity:.55}@media(hover:none){.pz-hint{display:none}}';
  document.head.appendChild(css);
  document.addEventListener('mouseover',e=>{if(e.target.tagName==='CANVAS'){wrap(e.target);if(!S.has(e.target))apply(e.target);}});
  document.addEventListener('wheel',e=>{const c=e.target;if(c.tagName!=='CANVAS')return;e.preventDefault();wrap(c);
    const s=st(c),[mx,my]=local(c,e),k=Math.min(8,Math.max(1,s.k*Math.exp(-e.deltaY*0.0015)));
    s.x=mx-(mx-s.x)*k/s.k;s.y=my-(my-s.y)*k/s.k;s.k=k;apply(c);},{passive:false});
  let drag=null;
  document.addEventListener('pointerdown',e=>{const c=e.target;if(c.tagName!=='CANVAS'||e.pointerType!=='mouse'||e.button!==0)return;
    const s=st(c);if(s.k===1)return;e.preventDefault();drag={c,x:e.clientX,y:e.clientY,sx:s.x,sy:s.y};c.style.cursor='grabbing';});
  addEventListener('pointermove',e=>{if(!drag)return;const s=st(drag.c);s.x=drag.sx+e.clientX-drag.x;s.y=drag.sy+e.clientY-drag.y;apply(drag.c);drag.c.style.cursor='grabbing';});
  addEventListener('pointerup',()=>{if(drag){apply(drag.c);drag=null;}});
  document.addEventListener('dblclick',e=>{const c=e.target;if(c.tagName!=='CANVAS')return;const s=st(c);s.k=1;s.x=s.y=0;apply(c);});
  addEventListener('resize',()=>document.querySelectorAll('canvas').forEach(c=>{if(S.has(c))apply(c);}));
})();
