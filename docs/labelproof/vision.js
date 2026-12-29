'use strict';
/* A dedicated, disposable Web Worker runs recognition. No pixels are sent to a server. */
(() => {
  const program = String.raw`
    let engine;
    self.onmessage = async ({data}) => {
      try {
        if(data.configure){
          engine = await createOCREngine({wasmBinary:data.wasm});
          engine.loadModel(data.model);
          engine.setVariable('user_defined_dpi', '150');
          self.postMessage({ready:true});
          return;
        }
        engine.setVariable('tessedit_pageseg_mode',String(data.mode || 11));
        engine.loadImage(data.pixels);
        const lines=engine.getTextBoxes('line');
        const words=engine.getTextBoxes('word');
        engine.clearImage();
        self.postMessage({lines,words});
      } catch(err) {
        self.postMessage({error:String(err.message || err)});
      }
    };`;
  let worker, loading, workerURL;
  function loadBundle(){
    if(window.LABEL_OCR)return Promise.resolve();
    return new Promise((ok,fail)=>{
      const s=document.createElement('script');
      s.src='ocr/engine.js';
      s.onload=()=>window.LABEL_OCR?ok():fail(new Error('资源不完整'));
      s.onerror=()=>{s.remove();fail(new Error('未能读取 OCR 资源，请检查网络或使用完整离线包。'))};
      document.head.append(s);
    });
  }
  function bytes(encoded){
    const text=atob(encoded),out=new Uint8Array(text.length);
    for(let i=0;i<text.length;i++)out[i]=text.charCodeAt(i);
    return out;
  }
  function close(){
    if(worker)worker.terminate();
    if(workerURL)URL.revokeObjectURL(workerURL);
    worker=workerURL=loading=null;
  }
  function run(message,transfer=[]){
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{close();reject(new Error('本次识别用时过长，请换一张更清晰的照片。'))},30000);
      worker.onmessage=({data})=>{
        clearTimeout(timer);
        if(data.error)reject(new Error(data.error));else resolve(data);
      };
      worker.onerror=e=>{clearTimeout(timer);close();reject(new Error(e.message||'当前浏览器不支持本地识别。'))};
      worker.postMessage(message,transfer);
    });
  }
  async function ready(){
    if(!loading)loading=(async()=>{
      await loadBundle();
      const {model,wasm,code}=window.LABEL_OCR;
      workerURL=URL.createObjectURL(new Blob([code,'\n',program],{type:'text/javascript'}));
      worker=new Worker(workerURL);
      const w=bytes(wasm),m=bytes(model);
      return run({configure:true,wasm:w,model:m},[w.buffer,m.buffer]);
    })().catch(e=>{close();throw e});
    await loading;
  }
  async function scan(img,area=[0,0,1,1],side=1150,mode=11){
    await ready();
    const [x,y,w,h]=area, cw=img.naturalWidth||img.width,ch=img.naturalHeight||img.height;
    const scale=Math.min(side/Math.max(cw*w,ch*h),2);
    const canvas=document.createElement('canvas');
    const width=canvas.width=Math.max(1,Math.round(cw*w*scale));
    const height=canvas.height=Math.max(1,Math.round(ch*h*scale));
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,width,height);
    ctx.drawImage(img,x*cw,y*ch,cw*w,ch*h,0,0,width,height);
    const pixels=ctx.getImageData(0,0,width,height);
    const output=await run({pixels,mode},[pixels.data.buffer]);
    for(const list of [output.lines,output.words]){
      for(const item of list){
        const box=item.rect;
        item.box=[x+w*box.left/width,y+h*box.top/height,w*(box.right-box.left)/width,h*(box.bottom-box.top)/height].map(n=>+n.toFixed(5));
        delete item.rect;
        item.text=item.text.trim();
        item.confidence=+item.confidence.toFixed(4);
      }
    }
    return output;
  }
  window.LabelVision={scan,close,ready};
})();
