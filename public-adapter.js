// Read-only public data adapter. All requests stay within the hosted static site.
window.PUBLIC_READONLY=true;
const originalFetch=window.fetch.bind(window);
const base=new URL('./data/',document.baseURI);
const cache=new Map();
async function readPublic(name){
 if(!cache.has(name))cache.set(name,originalFetch(new URL(name,base)).then(async r=>{let data=r.ok?await r.json():null;return {ok:r.ok,json:async()=>data}}));
 return cache.get(name);
}
window.fetch=async function(input,options){
 let str=String(input);
 if(str==='/api/state')return readPublic('state.json');
 if(str.startsWith('/api/catalog?')){
  let q=new URLSearchParams(str.split('?')[1]).get('q')?.toLowerCase()||'';
  let r=await readPublic('catalog.json'),list=await r.json();window.PUBLIC_CATALOG=list;
  return {ok:true,json:async()=>({results:list.filter(x=>x.name.toLowerCase().includes(q)||x.code.includes(q))})};
 }
 if(str.startsWith('/api/auto?')){
  let code=new URLSearchParams(str.split('?')[1]).get('code');
  if(!/^\d{6}$/.test(code||''))return {ok:false,json:async()=>({error:'代码无效'})};
  let r=await readPublic(code+'.json');
  return r.ok?r:{ok:false,json:async()=>({error:'该公司暂无可用章程索引'})};
 }
 return originalFetch(input,options);
};
readPublic('catalog.json').then(r=>r.json()).then(list=>{window.PUBLIC_CATALOG=list;if(typeof render==='function'&&typeof state!=='undefined'&&state&&page==='home')render()});
