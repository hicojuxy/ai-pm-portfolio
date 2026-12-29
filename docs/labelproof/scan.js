'use strict';
/* One full-image attempt, one optional recovery pass, never discard counterevidence. */
(() => {
  function clean(lines){return lines.filter(x=>x.text && /[a-z0-9]/i.test(x.text));}
  function grade(lines) {
    const parsed=LabelCore.parse(lines);
    return {facts:parsed.facts,ready:parsed.ready,low:LabelCore.keys.filter(k=>parsed.fields[k].low),
      ambiguous:LabelCore.keys.filter(k=>parsed.fields[k].ambiguous),caution:parsed.caution};
  }
  async function measure(img,progress=()=>{}){
    progress('whole');
    const first=clean((await LabelVision.scan(img)).lines);
    const whole=grade(first);
    let area=null,extra=[];
    if(!whole.ready){
      const proposal=LabelZone.suggest(img);
      if(proposal && proposal[2]*proposal[3]<.95){
        area=proposal.map(x=>+x.toFixed(6));
        progress('area');
        extra=clean((await LabelVision.scan(img,area,770,11)).lines);
      }
    }
    const lines=[...first,...extra];
    return {first,extra,whole,area,assisted:grade(lines),lines};
  }
  window.LabelScan={clean,grade,measure};
})();
