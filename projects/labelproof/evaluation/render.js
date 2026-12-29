/* Synthetic test cards. Text, look and scale are fixed before the measured run. */
window.drawTestCard = data => {
  const canvas=document.createElement('canvas');
  const w=canvas.width=1200,h=canvas.height=960,ctx=canvas.getContext('2d');
  ctx.fillStyle='#c6ded8';
  ctx.fillRect(0,0,w,h);
  const surface=data.surface;
  const text=['MORI',data.ml+' mL',data.pack+' PACK',data.color.toUpperCase()];
  function box(a,b,width,height,fill,r=0) {
    ctx.fillStyle=fill;
    ctx.beginPath();ctx.roundRect(a,b,width,height,r);ctx.fill();
  }
  if(surface==='shelf'){
    for(let row=0;row<3;row++){
      for(let col=0;col<6;col++){
        box(28+200*col,20+row*325,128,260,['#bd744c','#b88439','#46a9a2'][col%3],18);
        box(52+200*col,row*325,80,70,'#152741',12);
      }
      box(0,290+325*row,1200,38,'#687b83');
    }
  }
  if(surface==='wrap'||surface==='compact'){
    box(50,138,410,765,'#d96b3c',135);
    box(115,80,280,164,'#0d4243',58);
    box(565,115,511,773,'#c09d67',18);
    box(560,611,523,277,'#16766c',12);
  }
  const settings={
    card: [602,477,700,810,100,151,'#faf5e6','#1a1e26','Arial'],
    wrap: [822,364,478,457,58,89,'#fff8e9','#202020','Arial'],
    shelf:[652,462,555,390,48,75,'#fcf5d9','#171717','Georgia'],
    compact:[829,384,285,245,27,41,'#eae5d5','#48454a','Arial']
  };
  const [x,y,width,height,size,dy,bg,fg,font]=settings[surface];
  ctx.save();ctx.translate(x,y);ctx.rotate(data.tilt*Math.PI/180);
  box(-width/2,-height/2,width,height,bg,9);
  ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold '+size+'px '+font;
  text.forEach((s,i)=>ctx.fillText(s,0,(i-1.5)*dy,width-35));
  ctx.restore();
  return canvas;
};
