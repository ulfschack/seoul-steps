export const DEFAULT_AVATAR={top:'#b19aff',pants:'#252236',skin:'#f3c5a5',hair:'#30273f',shoes:'#f9f5ff',accent:'#f2a4d5',eyeColor:'#5b503f',lipColor:'#d9789e',blushColor:'#f2a4d5',shadowColor:'#aa8cc9',hairstyle:'pony',accessory:'none',bangs:'side',topStyle:'crop',pantsStyle:'straight',shoeStyle:'sneakers',eyeSize:1,eyeSpacing:1,faceWidth:1,noseSize:1,mouthWidth:1,blush:.45,lip:.45,eyeShadow:0};
export function normalizeAvatar(value={}) {
  if(!value||typeof value!=='object')value={};
  const result={...DEFAULT_AVATAR};
  for(const key of ['top','pants','skin','hair','shoes','accent','eyeColor','lipColor','blushColor','shadowColor'])if(/^#[0-9a-f]{6}$/i.test(value[key]))result[key]=value[key];
  const choices={hairstyle:['pony','short','bun','twin','long','bob'],accessory:['none','headphones','crown','glasses'],bangs:['side','straight','none'],topStyle:['crop','tee','jacket'],pantsStyle:['straight','wide','shorts'],shoeStyle:['sneakers','boots','platform']};
  for(const [key,allowed] of Object.entries(choices))if(allowed.includes(value[key]))result[key]=value[key];
  const ranges={eyeSize:[.7,1.5],eyeSpacing:[.7,1.3],faceWidth:[.85,1.15],noseSize:[.5,1.5],mouthWidth:[.7,1.4],blush:[0,1],lip:[0,1],eyeShadow:[0,1]};
  for(const [key,[min,max]] of Object.entries(ranges))if(value[key]!==undefined&&Number.isFinite(Number(value[key])))result[key]=Math.max(min,Math.min(max,Number(value[key])));
  return result;
}
