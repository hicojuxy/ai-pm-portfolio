/* All names, amounts, exchange rates and times are fixtures. No shop is queried. */
function exampleMarket(){
  const rows=[
    ['A01','海岬商店','USD',8.90,3,0,7,10.90],
    ['A02','澄河百货','USD',10.20,0,0,5,10.60],
    ['A03','枫桥户外','EUR',9.20,.60,.80,3,10.10],
    ['A04','南岸生活','CNY',68,8.50,0,1,null],
    ['A05','港湾双瓶','USD',18,0,0,7,20,{pack:2}],
    ['A06','云杉小店','USD',8.30,null,0,2,9],
    ['A07','竹林商店','CNY',60,3,0,32,68],
    ['A08','北岛百货','EUR',6.50,0,0,3,6.80,{stock:false}],
    ['A09','原野商店','USD',7.50,0,0,4,7.80,{ml:350}],
    ['A10','远山户外','CNY',57,0,0,1,58,{model:'FJORA M2'}],
    ['A11','湾区商店','EUR',8.20,0,0,3,8.10,{color:'蓝色'}],
    ['A12','溪边百货','CNY',62,2,0,4,66,{verified:false}]
  ];
  const target={model:'FJORA M1',ml:500,color:'橙色',pack:1};
  const offers=rows.map(([id,seller,currency,price,freight,coupon,age,previous,extra])=>({
    ...target,id,seller,currency,price,freight,coupon,age,previous,stock:true,verified:true,...extra}));
  return {target,settings:{usd:7.20,eur:7.80,member:false,allowPacks:false,hours:24},offers};
}
if(typeof window!=='undefined')window.exampleMarket=exampleMarket;
if(typeof module!=='undefined')module.exports=exampleMarket;
