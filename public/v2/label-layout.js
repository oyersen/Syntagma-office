// Screen-space placement; no DOM, WebGL or workflow side effects.
export function placeLabels(items,width,height,{labelWidth=124,labelHeight=30,padding=5,gap=4}={}){
 const w=Math.min(labelWidth,width-2*padding),h=labelHeight;
 const result=new Map(items.map(i=>[i.id,null]));
 if(w<24||height<h+2*padding)return result;
 const occupied=[];
 const order=items.filter(i=>Number.isFinite(i.x)&&Number.isFinite(i.y)&&i.x>=0&&i.x<=width&&i.y>=0&&i.y<=height).sort((a,b)=>(b.priority||0)-(a.priority||0)||a.y-b.y||String(a.id).localeCompare(String(b.id)));
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 for(const i of order){
  const x=clamp(i.x-w/2,padding,width-padding-w),y=clamp(i.y-h,padding,height-padding-h);
  const candidates=[[0,0],[0,-h-gap],[0,h+gap],[0,-2*(h+gap)],[0,2*(h+gap)],[-w-gap,0],[w+gap,0],[-w-gap,-h-gap],[w+gap,-h-gap],[-w-gap,h+gap],[w+gap,h+gap]];
  for(const [dx,dy] of candidates){
   const r={x:clamp(x+dx,padding,width-padding-w),y:clamp(y+dy,padding,height-padding-h),w,h};
   if(occupied.some(o=>r.x<o.x+o.w+gap&&r.x+r.w+gap>o.x&&r.y<o.y+o.h+gap&&r.y+r.h+gap>o.y))continue;
   occupied.push(r);result.set(i.id,r);break;
  }
 }
 return result;
}
