'use strict';
/* Suggest a label area for dark, high-contrast Latin lettering. Empty means manual selection. */
(() => {
  function suggest(img){
    const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
    const canvas=document.createElement('canvas'),scale=Math.min(1,760/Math.max(iw,ih));
    const w=canvas.width=Math.floor(iw*scale),h=canvas.height=Math.floor(ih*scale);
    if(w<60||h<60)return null;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='white';ctx.fillRect(0,0,w,h);
    ctx.drawImage(img,0,0,w,h);
    const p=ctx.getImageData(0,0,w,h).data,ink=new Uint8Array(w*h);
    for(let i=0,j=0;i<p.length;i+=4,j++){
      const max=Math.max(p[i],p[i+1],p[i+2]),min=Math.min(p[i],p[i+1],p[i+2]);
      if(max<98 && max-min<22)ink[j]=1;
    }
    const stack=new Int32Array(w*h),glyphs=[];
    for(let i=0;i<ink.length;i++){
      if(!ink[i])continue;
      stack[0]=i;ink[i]=0;
      let n=1,l=w,t=h,r=0,b=0,count=0;
      while(n){
        const k=stack[--n],x=k%w,y=Math.floor(k/w);
        l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);count++;
        for(const a of [k-1,k+1,k-w,k+w]){
          if(ink[a]){stack[n++]=a;ink[a]=0;}
        }
      }
      const gw=r-l+1,gh=b-t+1;
      if(gh>Math.max(7,h*.014)&&gh<h*.26&&gw>w*.003&&gw<w*.34&&count>30&&count/(gw*gh)>.15&&gw/gh<2.6){
        glyphs.push({l,r,t,b,gh,gw});
      }
    }
    if(glyphs.length>1200)return null;
    const rows=glyphs.filter(a=>glyphs.filter(b=>a!==b&&
      Math.abs((a.t+a.b)-(b.t+b.b)) < .52*Math.max(a.gh,b.gh) &&
      Math.abs(a.gh-b.gh)<.62*Math.max(a.gh,b.gh) &&
      Math.abs(a.l-b.l)<3*Math.max(a.gh,b.gh)).length>=2);
    if(rows.length<4||rows.length>400)return null;
    const margin=Math.min(32,Math.max(10,...rows.map(r=>r.gh*.38)));
    const l=Math.max(0,Math.min(...rows.map(r=>r.l))-margin)/w;
    const t=Math.max(0,Math.min(...rows.map(r=>r.t))-margin)/h;
    const r=Math.min(w,Math.max(...rows.map(r=>r.r))+margin)/w;
    const b=Math.min(h,Math.max(...rows.map(r=>r.b))+margin)/h;
    return r-l>.06&&b-t>.05?[l,t,r-l,b-t]:null;
  }
  window.LabelZone={suggest};
})();
