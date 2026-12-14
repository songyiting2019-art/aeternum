import {houses,doorPoint} from './settlement.js';
import {stations,decks} from './districts.js';
import {destinations} from './layout.js';

// Each household has its own trade, room schedule and furnishing plan.
// Strings after the trade are the inhabited floors, from street to attic.
const register=[
  ['湖畔咖啡馆','cafe','roast'],
  ['钟表工坊','clock','draft','stars'],
  ['麦穗面包房','bread','supper','nursery'],
  ['山谷制琴室','music','sleep'],
  ['蓝釉花铺','floral','sunroom'],
  ['黄铜灯具店','light','read','tailor'],
  ['桥边旅舍','host','twin','read'],
  ['小溪洗衣房','wash','sleep'],
  ['活字印坊','press','draft'],
  ['柳岸茶舍','tea','music'],
  ['蜂蜜小屋','honey','supper'],
  ['木偶作坊','toys','tailor','sleep'],
  ['苹果酒坊','cider','host'],
  ['椴树药房','herbal'],
  ['赤陶窑屋','clay','draft'],
  ['山泉磨坊','grain'],
  ['梅子厨房','jam'],
  ['广场书店','books','read'],
  ['墨水铺','ink','draft','twin'],
  ['钟楼档案室','archive','stars'],
  ['缎带帽店','hat','tailor'],
  ['船模工坊','ship','read'],
  ['珊瑚玻璃坊','glass','floral'],
  ['帆匠小屋','sail'],
  ['渔网织房','net'],
  ['玫瑰画室','art','sunroom','sleep'],
  ['云锦织坊','loom','nursery'],
  ['观景旅馆','lodge','twin'],
  ['松林天文台','stars','books','sleep'],
  ['云杉木工房','wood','supper'],
  ['紫罗兰香铺','scent','sunroom'],
  ['测绘师之家','map'],
  ['东站裁缝铺','tailor','hat'],
  ['山风暖炉屋','fire','music'],
  ['月湾船屋','oar'],
  ['西站邮局','post'],
  ['信号员小屋','signal']
];
export const homes=houses.map((h,i)=>{
  const [name,...rooms]=register[i];
  if(rooms.length!==h.levels)throw Error('楼层和房间数量不符 '+name);
  const wing=h.porch?.sign&&h.porch.steps>=6?h.porch.sign:0;
  const sign=wing?-wing:h.shop?1:i%2?1:-1;
  const stair={x:sign*(h.w/2-1.78),z:h.shop?-5.43:-h.d+1.81,sign};
  const id=h.shop||'house'+i,front=doorPoint(h,0,0);
  const goal={...doorPoint(h,0,-(h.shop?2.83:2.55)),id,name,yaw:-h.yaw,pitch:-.045};
  return {...h,id,name,rooms,goal,front,wing,stair};
});
export const homeById=new Map(homes.map(h=>[h.id,h]));
export const floorRise=n=>n?4.642+3.42*(n-1):0;
export const local=(h,x,z)=>({
  u:(x-h.x)*h.cos-(z-h.z)*h.sin,v:(x-h.x)*h.sin+(z-h.z)*h.cos-h.d/2
});
export const belfry={id:'tower',name:'钟楼机芯室',x:22,z:26.174,yaw:0,pitch:.132};
// A town guide brings you to the booking hall. Only boarding takes
// you the last few metres to the edge of the platform.
export const stopsForWalk=stations.map((s,i)=>({
  id:s.id,name:s.name,...s.at(0,9.472),yaw:-s.yaw+(i?-.594:.594),pitch:.145
}));
export const landmarks=[...decks.map(({id,name,x,z,u,v,yaw,pitch})=>({id,name,x:x+u,z:z+v,yaw,pitch})),
  ...stopsForWalk,belfry];
export const sights=[...destinations,...landmarks];
export const addresses=[...sights,...homes.filter(h=>!h.shop).map(h=>h.goal)];
export const places={steps:'东坡石阶',lane:'工匠街',quay:'湖岸长廊',gate:'古堡前庭',bridge:'溪谷石桥',
  viaduct:'果园溪桥',orchard:'果园坡道',highLane:'云杉岭',bellLane:'钟楼后巷',fisher:'织网巷',cape:'月湾石阶',willow:'垂柳小径'};
for(const {id,name} of addresses)places[id]=name;
