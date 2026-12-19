let catalogByPage={};
let catalogCompare=[], catalogAI=null, catalogEval=null, autoResult=null, autoDim='A';
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let drafts={}, state, page='home', cid='1', dim='A', track='T', filter='', chosen=['1','2'], pointId='A1-1';
const pages=[['home','◈','研究总览'],['auto','▧','自动试评'],['library','▤','企业研究库'],['evaluate','◎','治理评价'],['compare','▥','企业比较'],['ai','◇','AI治理专题'],['advice','✎','改进建议'],['lab','∿','研究实验室'],['archive','▣','研究档案']];
const fmt=x=>x==null?'—':Number(x).toFixed(1), pct=x=>x==null?'—':Math.round(x*100)+'%';
const co=()=>state.companies.find(c=>c.id===cid);
const point=id=>state.points.find(p=>p.id===id);
const tag=(s,cl='')=>'<span class="tag '+cl+'">'+esc(s)+'</span>';
const btn=(label,action,id='',cl='')=>'<button class="'+cl+'" data-act="'+action+'" data-id="'+esc(id)+'">'+esc(label)+'</button>';
function toast(s){$('toast').textContent=s;$('toast').style.display='block';clearTimeout(window.tt);window.tt=setTimeout(()=>$('toast').style.display='none',3000)}
async function api(path,data){let r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});let j=await r.json();if(!r.ok)throw Error(j.error);return j}
async function refresh(){state=await (await fetch('/api/state')).json();if(!co())cid=state.companies[0]?.id||'';render()}
function navigate(p){page=p;render()}
function bars(items,max=100){return items.map(([label,v])=>'<div class="barrow"><span>'+esc(label)+'</span><div class="bar"><b style="width:'+Math.min(100,Math.max(0,(v||0)/max*100))+'%"></b></div><strong>'+fmt(v)+'</strong></div>').join('')}
function heading(t,sub,action=''){return '<div class="heading"><div><h1>'+t+'</h1><p>'+sub+'</p></div>'+action+'</div>'}
function card(t,body){return '<section class="card"><h2>'+t+'</h2>'+body+'</section>'}
function metrics(a){return '<div class="grid metrics">'+a.map(([k,v])=>'<div class="metric"><span>'+k+'</span><b>'+v+'</b></div>').join('')+'</div>'}
function companySelect(){return '<select id="companySelect">'+state.companies.map(c=>'<option value="'+c.id+'" '+(c.id===cid?'selected':'')+'>'+esc(c.name)+(c.demo?' · 演示':'')+'</option>').join('')+'</select>'}
function table(head,rows){return '<div class="tablewrap"><table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>'}
function tr(a){return '<tr>'+a.map(x=>'<td>'+x+'</td>').join('')+'</tr>'}
function render(){
 $('nav').innerHTML=pages.map(([id,ico,n])=>'<button data-act="nav" data-id="'+id+'" class="'+(page===id?'active':'')+'"><span>'+ico+'</span>'+n+'</button>').join('');
 $('crumb').textContent=pages.find(x=>x[0]===page)[2];
 const cs=state.companies,c=co(),v=$('view'),dims=state.dimensions;
 if(window.PUBLIC_READONLY&&page==='home'){
  v.innerHTML='<div class="hero"><div class="eyebrow">SITP · 公开研究平台</div><h1>文化上市公司治理研究平台</h1><p>使用顶部搜索公司名称或证券代码，查看治理文本暂评、企业比较与改进建议。</p></div>'+
  metrics([['目录公司',window.PUBLIC_CATALOG?.length||'—'],['评价维度','7'],['二级指标','37'],['观察点','185']])+
  card('使用方式','<p>在任何页面使用顶部搜索。比较页可连续添加公司，实验室支持调整权重。</p><p class="muted">本版为公开只读研究展示。自动文本暂评需要人工核验，缺证项目不计分。</p>'+btn('浏览企业目录','nav','library','primary'));return;
 }
 if(window.PUBLIC_READONLY&&page==='library'){
  let list=window.PUBLIC_CATALOG||[];
  v.innerHTML=heading('企业研究库','搜索公司或从目录进入治理评价。')+card('公司目录',table(['公司','代码','材料','操作'],list.map(x=>tr([esc(x.name),esc(x.code),x.documents.length+' 份',btn('查看评价','publicEval',x.code)]))));return;
 }
 if(window.PUBLIC_READONLY&&((page==='evaluate'&&!catalogEval)||(page==='ai'&&!catalogAI)||(page==='advice'&&!catalogByPage.advice)||(page==='lab'&&!catalogByPage.lab)||(page==='archive'&&!catalogByPage.archive)||(page==='compare'&&!catalogCompare.length))){
  v.innerHTML=heading(pages.find(x=>x[0]===page)[2],'请使用顶部搜索公司名称或证券代码。')+'<div class="notice">搜索后选择公司，结果将在当前页面显示。</div>';return;
 }

 if(page==='home'){
 let real=cs.filter(x=>!x.demo),docs=real.flatMap(x=>x.docs),industries={};real.forEach(x=>industries[x.industry]=(industries[x.industry]||0)+1);
 let completed=real.filter(x=>x.summary.T.complete).length;
 let ai=real.filter(x=>x.T['G6-1']?.status==='scored');
 v.innerHTML='<div class="hero"><div class="eyebrow">SITP · 研究工作台</div><h1>文化上市公司治理研究平台</h1><p>基于公开治理文本，追溯评价证据，比较治理安排，探索 AI 参与规则生成时的责任分配。</p></div>'+
 '<section class="card"><h2>查找公司</h2><div class="actions"><input id="quickSearch" placeholder="输入公司名称或证券代码"><button type="button" class="primary" data-act="quickSearch">搜索档案</button></div><div id="quickResults"></div><small>搜索本地材料目录中的公司名称或证券代码，点击即可生成文本试评。</small></section>'+
 metrics([['正式企业档案',real.length],['已导入材料',docs.length],['完成制度评价',completed],['观察点体系','185']])+
 '<div class="grid two">'+card('企业行业分布',real.length?bars(Object.entries(industries),Math.max(...Object.values(industries))):'<div class="empty">导入真实企业后显示行业分布</div>')+
 card('评价框架 · 七个维度',bars(Object.entries(dims).map(([k,n])=>[k+' '+n,state.weights[k]]),20))+'</div>'+
 card('研究档案', '<p class="muted">演示档案仅用于体验，正式统计不计入演示数据。</p>'+table(['企业','行业','制度得分','证据评分覆盖','操作'],cs.map(x=>tr([esc(x.name)+(x.demo?tag('演示','warn'):''),esc(x.industry),fmt(x.summary.T.score)+(x.summary.T.complete?'':tag('暂评','warn')),pct(x.summary.T.coverage),btn('查看评价','eval',x.id)]))))+
 card('研究进度','<p>指标体系已载入 · 7个维度 / 37项指标 / 185个观察点</p><p class="muted">制度评分与运行评分分别记录。公开披露不充分时，不计算完整综合指数。</p>'+btn('进入企业研究库','nav','library','primary'));
 }else if(page==='auto'||(page==='evaluate'&&catalogEval)){
 let a=page==='evaluate'?catalogEval:autoResult;
 if(!a){v.innerHTML=heading('自动文本试评','请通过顶部搜索公司名称或代码。');return}
 v.innerHTML=heading(esc(a.name)+' · '+esc(a.code),'章程文本自动试评 · 仅供研究核查',btn('返回搜索','nav','home'))+
 '<div class="notice warn">此结果由关键词和条款文字匹配生成，属于启发式暂评。匹配可能误判，未检索到的观察点不计分。不能作为正式治理评级或违法认定。未计算实际运行分与完整 CGI。</div>'+
 metrics([['文本暂评分',fmt(a.score)],['可暂评观察点覆盖',pct(a.coverage)],['关联材料',a.files.length],['评价范围','制度文本']])+
 '<div class="grid two">'+card('七维文本暂评',bars(Object.entries(state.dimensions).map(([k,n])=>[k+' '+n,a.dimensions[k]])))+
 card('关联资料',a.files.map(f=>'<div class="point"><span>'+esc(f.name)+'</span>'+tag(f.kind)+'</div>').join(''))+'</div>'+
 card('观察点与原文线索','<div class="chips">'+Object.keys(state.dimensions).map(k=>btn(k,'autoDim',k,k===autoDim?'active':'')).join('')+'</div><div class="notice">仅按有暂评分的观察点计算二级指标的临时均值，再按指标权重汇总。缺证与未核验会影响可比性。</div>'+
 state.points.filter(p=>p.dimension===autoDim).map(p=>{let r=a.points[p.id];return '<div class="point"><div><b>'+p.id+' · '+esc(p.text)+'</b><small>'+esc(r.status)+' · q '+(r.q??'—')+'</small><details><summary>查看证据与说明</summary><p>'+esc(r.location||'无定位')+'</p><div class="evidence">'+esc(r.evidence||'暂无')+'</div><p>'+esc(r.reason)+'</p></details></div></div>'}).join(''));
 }else if(page==='library'){
 v.innerHTML=heading('企业研究库','管理企业档案与年度公开材料。',btn('新增企业','new','','primary'))+
 '<section class="card"><div class="filters"><input id="search" placeholder="搜索名称、代码或行业" value="'+esc(filter)+'"></div><div id="libraryRows"></div></section>';libraryRows();
 $('search').oninput=e=>{filter=e.target.value;libraryRows()};
 }else if(page==='evaluate'){
 if(!c){v.innerHTML=heading('治理评价','请先新增企业');return}
 let s=c.summary,t=s.T,r=s.R;
 v.innerHTML=heading('企业治理评价','顶部搜索公司名称或代码，或逐项核查已建档企业。',companySelect())+
 (c.demo?'<div class="notice warn">当前为虚构演示企业，评分不代表真实公司。</div>':'')+
 metrics([['制度分 T'+(t.complete?'':' · 暂评'),fmt(t.score)],['制度评分覆盖',pct(t.coverage)],['运行分 R',r.complete?fmt(r.score):'待补证'],['综合指数 CGI',fmt(s.cgi)]])+
 '<div class="grid two">'+card('制度维度评分',bars(Object.entries(dims).map(([k,n])=>[k+' '+n,t.dims[k]])))+
 card('材料与证据','<p class="muted">导入可复制文本的 PDF、DOCX 或 TXT。扫描件需先识别文字。</p>'+c.docs.map(d=>'<div class="point"><span>'+esc(d.name)+'<small>'+esc(d.kind)+' · '+esc(d.date)+'</small></span></div>').join('')+btn('导入材料','upload','','primary')+' '+btn('生成评分草案','draft','',''))+'</div>'+
 card('分层评分','<div class="chips">'+Object.keys(dims).map(k=>btn(k+' '+dims[k],'dim',k,k===dim?'active':'')).join('')+'</div><div class="actions"><label>评价轨道</label><select id="track"><option value="T" '+(track==='T'?'selected':'')+'>制度设计 T</option><option value="R" '+(track==='R'?'selected':'')+'>实际运行 R</option></select></div>'+
 state.points.filter(p=>p.dimension===dim).filter((p,i)=>i%5===0).map(p=>'<div class="point"><div><b>'+p.indicator+' · '+esc(p.name)+'</b><small>权重 '+p.weight+' 分</small></div>'+btn('展开观察点','indicator',p.indicator)+'</div><div id="ind'+p.indicator+'"></div>').join(''))+
 '<div class="notice">暂评分只汇总已完成全部适用观察点的二级指标，不能直接用于正式排名。覆盖率按已评分观察点计算。</div>';
 $('track').onchange=e=>{track=e.target.value;render()};
 }else if(page==='compare'){
 if(catalogCompare.length){
  let selected=catalogCompare.map(a=>({id:a.code,name:a.name,demo:false,summary:{T:{dims:a.dimensions,score:a.score,coverage:a.coverage,complete:false}}}));
  v.innerHTML=heading('企业横向比较','使用顶部搜索添加公司，可连续添加多家。')+
  '<div class="notice warn">以下为章程文字匹配暂评，覆盖率不同会影响可比性。请核对原文后再作正式比较。</div>'+
  card('比较名单','<div class="chips">'+selected.map(c=>btn(c.name+' ×','removeCompare',c.id)).join('')+'</div>')+
  card('七维治理轮廓',radar(selected))+
  card('七维得分与覆盖率',table(['维度',...selected.map(c=>esc(c.name))],Object.entries(dims).map(([k,n])=>tr([k+' '+n,...selected.map(c=>fmt(c.summary.T.dims[k]))])).concat([tr(['暂评分覆盖',...selected.map(c=>pct(c.summary.T.coverage))])])));return;
 }
 let selected=cs.filter(x=>chosen.includes(x.id));
 v.innerHTML=heading('企业横向比较','使用顶部搜索添加公司，或选择已建档企业。')+
 card('选择企业','<div class="chips">'+cs.map(x=>btn(x.name,'toggle',x.id,chosen.includes(x.id)?'active':'')).join('')+'</div>')+
 card('七维治理轮廓',radar(selected))+
 card('七维比较',selected.length?table(['维度',...selected.map(x=>esc(x.name))],Object.entries(dims).map(([k,n])=>tr([k+' '+n,...selected.map(x=>fmt(x.summary.T.dims[k]))]))):'<div class="empty">请选择企业</div>')+
 card('证据覆盖',table(['企业','评分覆盖','结果状态'],selected.map(x=>tr([esc(x.name),pct(x.summary.T.coverage),x.summary.T.complete?'完整':'暂评'])))+'<p class="muted">资料与适用范围不同会影响可比性，演示企业不可作为真实研究结论。</p>');
 }else if(page==='advice'&&catalogByPage.advice){
 let a=catalogByPage.advice;
 let rows=state.points.filter(p=>a.points[p.id].q===null||a.points[p.id].q<1);
 v.innerHTML=heading('治理改进建议 · '+esc(a.name),'根据章程线索生成待核查建议。继续使用顶部搜索切换公司。')+
 '<div class="notice warn">以下为文本试评提示，建议先核对配套制度和适用性。缺少公开证据不等于治理缺陷或违法。</div>'+
 card('待核查与改进方向',rows.map(p=>{let r=a.points[p.id];return '<div class="point"><div><b>'+p.id+' · '+esc(p.text)+'</b><small>'+esc(r.status)+' · '+esc(r.location||'待补证')+'</small><p>'+esc(suggestion(p))+'</p><details><summary>查看原文线索</summary><div class="evidence">'+esc(r.evidence||'暂无')+'</div></details></div></div>'}).join(''))+
 btn('导出建议草案','exportCatalog','advice','primary');return;
 }else if(page==='ai'||page==='advice'){
 if(page==='ai'&&catalogAI){
  let a=catalogAI;
  let relevant=state.points.filter(p=>p.indicator==='G6'||p.id==='G2-4');
  v.innerHTML=heading('AI治理专题 · '+esc(a.name),'顶部搜索公司名称或代码，切换专题分析。')+
  '<div class="notice warn">仅检索章程中数字治理、AI内容和授权相关线索。未找到不代表企业未使用AI；应用、决策和规则生成需分别核验。</div>'+
  card('相关观察点',relevant.map(p=>{let r=a.points[p.id];return '<div class="point"><div><b>'+p.id+' · '+esc(p.text)+'</b><small>'+esc(r.status)+' · '+esc(r.location||'待补证')+'</small><details><summary>查看条款线索</summary><div class="evidence">'+esc(r.evidence||'暂无')+'</div></details></div></div>'}).join(''));
  return;
 }
 if(!c){v.innerHTML=heading('研究分析','请先新增企业');return}
 let subset=state.points.filter(p=>p.indicator==='G6'||p.id==='G2-4');
 if(page==='ai'){
 v.innerHTML=heading('AI治理专题','顶部搜索公司名称或代码，查看相关观察点。',companySelect())+
 '<div class="notice">AI应用、AI辅助决策和AI生成规则需要分别核验。以下展示原指标中的相关观察点。</div>'+
 card('专题观察',subset.map(p=>{let r=c.T[p.id];return '<div class="point"><div><b>'+p.id+' · '+esc(p.text)+'</b><small>'+esc(r?.reason||'待核验')+'</small></div>'+btn('查看 / 评分','score',p.id)+'</div>'}).join(''));
 }else{
 let rows=state.points.filter(p=>{let r=c.T[p.id];return r&&((r.status==='scored'&&r.q<1)||r.status==='missing')});
 v.innerHTML=heading('治理改进建议','基于已记录的观察点生成待核查清单。',companySelect())+
 '<div class="notice">建议为研究辅助草案。未披露不代表违法，具体载体与措施须结合企业实际核验。</div>'+
 card('待完善与待补证事项',rows.length?rows.map(p=>'<div class="point"><div><b>'+p.id+' · '+esc(p.text)+'</b><small>'+esc(c.T[p.id].reason)+'</small><p>'+esc(suggestion(p))+'</p></div>'+btn('查看依据','score',p.id)+'</div>').join(''):'<div class="empty">暂无已记录的问题，请先开展评价。</div>')+
 btn('导出评价报告','export',c.id,'primary');
 }
 }else if(page==='lab'){
 let lab=catalogByPage.lab;
 v.innerHTML=heading('研究实验室'+(lab?' · '+esc(lab.name):''),'在保留原始评分的前提下探索权重变化。',lab?'':companySelect())+
 (lab?'<div class="notice warn">使用所选公司的章程文字暂评。权重实验仅用于探索，覆盖率 '+pct(lab.coverage)+'。</div>':'')+
 card('权重实验','<p class="muted">调整维度权重后自动归一化，计算制度维度加权分。缺少维度分时仅作暂评。</p>'+
 Object.entries(dims).map(([k,n])=>'<div class="barrow"><span>'+k+' '+n+'</span><input type="range" min="0" max="40" value="'+state.weights[k]+'" data-weight="'+k+'"><b id="w'+k+'">'+state.weights[k]+'</b></div>').join('')+
 '<div id="labResult" class="notice"></div>'+btn('恢复默认','resetWeights'))+card('敏感性观察','<div id="sensitivity" class="notice"></div><p class="muted">逐一将维度权重上下调整20%，其余维度保持原权重并重新归一化。使用制度轨数据。</p>');
 document.querySelectorAll('[data-weight]').forEach(x=>x.oninput=()=>{$('w'+x.dataset.weight).textContent=x.value;labCalc()});labCalc();
 }else if(page==='archive'){
 let arch=catalogByPage.archive;
 if(arch){
  v.innerHTML=heading('研究档案 · '+esc(arch.name),'公司公开材料目录与文本试评摘要。')+
  metrics([['关联材料',arch.files.length],['文本暂评分',fmt(arch.score)],['暂评覆盖',pct(arch.coverage)],['代码',esc(arch.code)]])+
  card('材料目录',arch.files.map(f=>'<div class="point">'+esc(f.name)+tag(f.kind)+'</div>').join(''))+
  card('记录状态','<p>当前为实时文本试评。人工复核记录需在企业研究库建立档案后保存。</p>'+btn('导出试评草案','exportCatalog','archive','primary'));return;
 }
 v.innerHTML=heading('研究档案','查看人工评分修改记录及版本依据。',companySelect())+
 card('评分修订记录',c?.history.length?table(['时间','观察点','轨道','变更'],c.history.slice().reverse().map(h=>tr([esc(h.time),h.point,h.track,esc(h.previous?.q??'未评分')+' → '+esc(h.new.q??h.new.status)]))):'<div class="empty">暂无人工修订记录</div>')+
 card('指标来源','<p>指标体系 v1.0 · 7维 / 37项 / 185点</p><p class="muted">来源：评分体系（终）李佳荫 宋奕雯 陈鸿宇.docx。使用前请确认署名及授权。</p>'+btn('导出报告','export',cid));
 }
 if(catalogByPage[page]&&['home','library'].includes(page)){
  let a=catalogByPage[page];v.innerHTML=card('已搜索 · '+esc(a.name),'<p>证券代码 '+esc(a.code)+' · 文本暂评分 '+fmt(a.score)+' · 覆盖 '+pct(a.coverage)+'</p>'+btn('查看治理评价','openCatalog',a.code,'primary'))+v.innerHTML;
 }
 document.querySelectorAll('#companySelect').forEach(x=>x.onchange=e=>{cid=e.target.value;render()});
}
function radar(list){
 if(!list.length)return '<div class="empty">请选择企业</div>';
 const colors=['#087d79','#3265a7','#b86d28','#8755a5','#b94c63'];
 const keys=Object.keys(state.dimensions),cx=200,cy=155,r=105;
 const pos=(i,v)=>[cx+Math.sin(i*2*Math.PI/7)*r*v,cy-Math.cos(i*2*Math.PI/7)*r*v];
 let svg='<svg viewBox="0 0 400 310" style="width:min(100%,480px);display:block;margin:auto" role="img" aria-label="七维治理评分雷达图">';
 for(let level=1;level<=4;level++)svg+='<polygon points="'+keys.map((_,i)=>pos(i,level/4).join(',')).join(' ')+'" fill="none" stroke="#dce4eb"/>';
 keys.forEach((k,i)=>{let [x,y]=pos(i,1),[a,b]=pos(i,1.28);svg+='<line x1="'+cx+'" y1="'+cy+'" x2="'+x+'" y2="'+y+'" stroke="#dce4eb"/><text x="'+a+'" y="'+b+'" text-anchor="middle" fill="#607487" font-size="12">'+k+'</text>'});
 list.forEach((c,i)=>{if(keys.every(k=>c.summary.T.dims[k]!=null)){let pts=keys.map((k,j)=>pos(j,c.summary.T.dims[k]/100).join(',')).join(' ');svg+='<polygon points="'+pts+'" fill="'+colors[i%5]+'" fill-opacity=".09" stroke="'+colors[i%5]+'" stroke-width="2"/>'}});
 return svg+'</svg><div class="chips">'+list.map((c,i)=>'<span class="tag" style="color:'+colors[i%5]+'">● '+esc(c.name)+(c.demo?'（演示）':'')+'</span>').join('')+'</div><small>缺少任一维度得分的企业不绘制完整轮廓。暂评结果仅供探索。</small>'
}
function libraryRows(){
 let list=state.companies.filter(c=>(c.name+c.code+c.industry).toLowerCase().includes(filter.toLowerCase()));
 $('libraryRows').innerHTML=table(['企业','代码','行业','材料','操作'],list.map(c=>tr([esc(c.name)+(c.demo?tag('演示','warn'):''),esc(c.code||'—'),esc(c.industry),c.docs.length+' 份',btn('评价','eval',c.id)+(c.demo?btn('移除','deleteDemo',c.id):'')])));
}
function labCalc(){let w={},sum=0,total=0;document.querySelectorAll('[data-weight]').forEach(x=>w[x.dataset.weight]=Number(x.value));for(let k in w){let v=(catalogByPage.lab?.dimensions||co()?.summary.T.dims||{})[k];if(v!=null){sum+=w[k];total+=w[k]*v}}$('labResult').textContent='默认制度分 '+fmt(catalogByPage.lab?.score??co()?.summary.T.score)+' ｜ 实验加权分 '+fmt(sum?total/sum:null)+' ｜ 适用权重合计 '+sum;
 let box=$('sensitivity');if(box){let t=catalogByPage.lab?{dims:catalogByPage.lab.dimensions,complete:false,min:null}:co()?.summary.T,vals=[];if(t)for(let k of Object.keys(state.dimensions)){for(let f of [.8,1.2]){let den=0,num=0;for(let j of Object.keys(state.dimensions)){let v=t.dims[j],w=state.weights[j]*(j===k?f:1);if(v!=null){den+=w;num+=w*v}}if(den)vals.push(num/den)}}box.textContent=vals.length?'默认权重逐维±20%扰动，分数区间 '+fmt(Math.min(...vals))+' – '+fmt(Math.max(...vals))+'。最低完整二级指标分 '+fmt(t.min)+'。'+(t.complete?'制度轨完整，可继续核验运行轨。':'当前为暂评，区间仅供探索。'):'请先完成至少一个二级指标的评分。'}}
function modal(title,body){$('modalBody').innerHTML='<div class="modalhead"><h2>'+title+'</h2>'+btn('关闭','close')+'</div>'+body;if(!$('modal').open)$('modal').showModal()}
function newCompany(){modal('新增企业档案','<form id="newForm"><label>公司名称</label><input name="name" required class="wide"><label>证券代码</label><input name="code" class="wide"><label>文化细分行业</label><input name="industry" required class="wide"><label>所有制</label><select name="ownership"><option>未分类</option><option>国有</option><option>民营</option><option>其他</option></select><div class="actions"><button class="primary">保存档案</button></div></form>');$('newForm').onsubmit=async e=>{e.preventDefault();try{await api('company',Object.fromEntries(new FormData(e.target)));$('modal').close();await refresh();toast('企业档案已保存')}catch(err){toast(err.message)}}}
function upload(){modal('导入公开材料','<form id="uploadForm"><label>材料文件</label><input name="file" type="file" accept=".pdf,.docx,.txt,.md" required><label>材料类型</label><select name="kind"><option>章程</option><option>年报</option><option>配套制度</option></select><label>文件版本日期</label><input name="date" type="date"><p class="muted">PDF 需要安装 pypdf。文件提取为文本后保存在本地研究库。</p><div class="actions"><button class="primary">导入材料</button></div></form>');
 $('uploadForm').onsubmit=async e=>{e.preventDefault();let f=e.target.file.files[0];if(f.size>28e6){toast('文件超过28MB');return}try{let data=await new Promise((res,rej)=>{let r=new FileReader();r.onload=()=>res(r.result.split(',')[1]);r.onerror=rej;r.readAsDataURL(f)});await api('document',{company:cid,name:f.name,data,kind:e.target.kind.value,date:e.target.date.value});$('modal').close();await refresh();toast('材料已导入')}catch(err){toast(err.message)}}}
function draftView(){
 let d=drafts[cid]||{},ids=Object.keys(d),suggested=ids.filter(id=>d[id].suggested_q!=null).length;
 modal('章程评分草案 · '+esc(co().name),'<div class="notice warn">关键词检索仅提供候选证据。命中不代表满足指标。成熟度型的0.25为待验证假设，门槛、线性和平台型需核实后赋分。草案不会覆盖正式记录。</div><p>候选观察点 '+ids.length+' / 185 · 可提出初步档位 '+suggested+' 项</p>'+
 '<div class="actions">'+btn('导出草案','exportDraft')+'</div>'+
 state.points.filter(p=>d[p.id]).map(p=>'<div class="point"><div><b>'+p.id+' · '+esc(p.text)+'</b><small>'+esc(d[p.id].location)+' · '+p.type+'型 · 建议 q '+(d[p.id].suggested_q??'待核验')+'</small><p>'+esc(d[p.id].evidence.slice(0,100))+'</p></div>'+btn('核查','draftPoint',p.id)+'</div>').join('')+
 (ids.length?'':'<div class="empty">请先导入可复制文本的材料。</div>'));
}
function exportDraft(){
 let d=drafts[cid]||{},lines=['待复核评分草案：'+co().name,'关键词检索结果不等于正式评分。'];
 state.points.forEach(p=>{let r=d[p.id];lines.push(p.id+' '+p.text+'\n'+(r?'候选 '+r.location+'；建议q '+(r.suggested_q??'待核验')+'\n'+r.evidence:'未找到候选证据'))});
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lines.join('\n\n')],{type:'text/plain;charset=utf-8'}));a.download=co().name+'-待复核草案.txt';a.click();URL.revokeObjectURL(a.href)
}
function suggestion(p){
 let advice={A:'核查股东会职权、表决程序和股东救济安排。',B:'核查董事会授权边界、议事程序与履职记录。',C:'核查监督机构职责、审计沟通与整改复核机制。',D:'核查独立董事履职保障、独立性与意见记录。',E:'核查经理层授权清单、绩效责任及风险响应程序。',F:'核查信息披露、利益相关者沟通与反馈记录。',G:'结合主营业务核查文化内容、知识产权、创意权益及数字治理制度。'};
 if(p.indicator==='G6')return '核查 AI 使用边界、数据来源、人工复核责任与异常处置记录，按业务适用性完善内部流程。';
 if(p.indicator==='G2')return '核查作品权属、授权期限、素材来源及 AI 生成内容的留痕安排。';
 return advice[p.dimension]
}
function score(id){
 let p=point(id),candidate=track==='T'?drafts[cid]?.[id]:null,r=co()[track][id]||(candidate?{status:'pending',evidence:candidate.evidence,location:candidate.location,reason:candidate.reason,params:{value:candidate.suggested_q}}:{}),t=p.type==='G/R'?(track==='T'?'G':'R'):p.type;
 let opts=t==='M'?[0,1]:t==='G'?[0,.25,.5,.75,1]:null;
 let value=r.params?.value??r.q??'';
 modal(id+' · 观察点评价','<p><b>'+esc(p.text)+'</b></p><p class="muted">'+esc(p.name)+' · '+t+'型 · '+track+'轨道</p>'+
 '<form id="scoreForm"><label>评价状态</label><select name="status">'+[['pending','待复核'],['scored','已评分'],['missing','材料不足'],['na','不适用']].map(([v,n])=>'<option value="'+v+'" '+((r.status||'pending')===v?'selected':'')+'>'+n+'</option>').join('')+'</select>'+
 '<label>计分输入 '+(t==='L'?'实际覆盖量':t==='P'?'覆盖比例':t==='R'?'风险率':'')+'</label>'+
 (opts?'<select name="value">'+opts.map(v=>'<option '+(String(value)===String(v)?'selected':'')+'>'+v+'</option>').join('')+'</select>':'<input name="value" type="number" min="0" step="any" value="'+esc(value)+'">')+
 (t==='L'||t==='R'?'<label>'+(t==='L'?'满分目标 x*':'风险基准 r₀')+'</label><input name="target" type="number" min="0" step="any" value="'+esc(r.params?.target??'')+'">':'')+
 (t==='P'?'<label>最低有效水平 a / 完整目标 b</label><input name="a" type="number" step="any" value="'+esc(r.params?.a??.6)+'"> <input name="b" type="number" step="any" value="'+esc(r.params?.b??1)+'">':'')+
 '<label>证据原文</label><textarea name="evidence" placeholder="粘贴相关条款">'+esc(r.evidence||'')+'</textarea>'+
 (co().docs.length?'<label>在已导入材料中搜索</label><div class="actions"><input id="term" placeholder="输入关键词">'+btn('搜索','findEvidence')+'</div><div id="matches"></div>':'')+
 '<label>文件名及页码 / 条款编号</label><input name="location" class="wide" value="'+esc(r.location||'')+'">'+
 '<label>判断理由 / 不适用依据</label><textarea name="reason" required>'+esc(r.reason||'')+'</textarea>'+
 '<div class="notice">M：通过为1，否则0。G：原则提及0.25，主要职责0.5，职责程序责任基本齐备0.75，含监督反馈复核改进1。评分须核查证据。</div>'+
 '<div class="actions"><button class="primary">保存评价</button>'+btn('模拟修订','simulate',id)+'<div id="simulation" class="notice" style="display:none"></div></div></form>');
 $('scoreForm').onsubmit=async e=>{e.preventDefault();let f=Object.fromEntries(new FormData(e.target));try{await api('score',{company:cid,point:id,track,status:f.status,reason:f.reason,evidence:f.evidence,location:f.location,params:{value:f.value,target:f.target,a:f.a,b:f.b}});$('modal').close();await refresh();toast('评价记录已保存')}catch(err){toast(err.message)}};
}
function findEvidence(){let term=$('term').value.trim();if(!term)return;let rows=[];co().docs.forEach(d=>{let lines=d.text.split('\n');lines.forEach((line,i)=>{if(line.includes(term)&&rows.length<12)rows.push([d.name,i,line.slice(0,1000)])})});window.matches=rows;$('matches').innerHTML=rows.length?rows.map(([n,i,l],j)=>'<div class="point"><div><small>'+esc(n)+'/ 行 '+(i+1)+'</small>'+esc(l)+'</div>'+btn('引用','cite',j)+'</div>').join(''):'<div class="empty">未找到匹配文本</div>'}
function exportReport(){let c=co();if(!c)return;let lines=['文化上市公司治理评价记录',c.name+(c.demo?'（虚构演示）':''),'制度暂评分 '+fmt(c.summary.T.score),'制度评分覆盖 '+pct(c.summary.T.coverage),'运行分 '+fmt(c.summary.R.complete?c.summary.R.score:null),'综合指数 '+fmt(c.summary.cgi),'公开材料评价不代表实际治理能力。',''];for(let p of state.points){let r=c.T[p.id];if(r)lines.push(p.id+' '+p.text+' | '+r.status+' | q='+r.q+'\n'+r.reason+'\n'+r.location+'\n'+r.evidence+'\n'+(r.q!=null&&r.q<1?suggestion(p):''))}let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));a.download=c.name+'-评价记录.txt';a.click();URL.revokeObjectURL(a.href)}
let searchTimer,searchSeq=0;
async function globalLookup(){
 const input=$('globalSearch'),box=$('globalResults'),q=input.value.trim(),seq=++searchSeq;
 if(!q){box.hidden=true;return}
 box.hidden=false;box.innerHTML='<div class="empty">查询中……</div>';
 try{
  let res=await (await fetch('/api/catalog?q='+encodeURIComponent(q))).json();
  if(seq!==searchSeq)return;
  box.innerHTML=res.results.length?res.results.slice(0,30).map(c=>'<button type="button" data-act="globalPick" data-id="'+esc(c.code)+'"><b>'+esc(c.name)+'</b> <small>'+esc(c.code)+'</small></button>').join(''):'<div class="empty">未找到公司</div>';
 }catch(e){box.innerHTML='<div class="empty">查询失败，请检查本地服务</div>'}
}
$('globalSearch').addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(globalLookup,180)});
$('globalSearch').addEventListener('focus',()=>{if($('globalSearch').value)globalLookup()});
$('globalSearch').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();globalLookup()}if(e.key==='Escape')$('globalResults').hidden=true});
document.addEventListener('click',e=>{if(!e.target.closest('.global-search'))$('globalResults').hidden=true});
async function pickGlobal(id){
 $('globalResults').hidden=true;
 let target=window.PUBLIC_READONLY&&['home','library'].includes(page)?'evaluate':page;
 {
  toast('正在读取公司章程');
  let res=await fetch('/api/auto?code='+encodeURIComponent(id)),a=await res.json();if(!res.ok)throw Error(a.error);
  if(target==='compare'){
   if(!catalogCompare.some(c=>c.code===id)){if(catalogCompare.length>=5)throw Error('最多比较5家公司');catalogCompare.push(a)}
  }else if(target==='ai')catalogAI=a;
  else if(target==='evaluate')catalogEval=a;
  else if(target==='auto'){autoResult=a;autoDim='A'}
  else catalogByPage[target]=a;
  render();
 }
}
async function runAuto(id){
 toast('正在分析章程，请稍候');
 let res=await fetch('/api/auto?code='+encodeURIComponent(id)),j=await res.json();if(!res.ok)throw Error(j.error);
 autoResult=j;autoDim='A';navigate('auto');
}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='quickSearch'){e.preventDefault();document.querySelector('[data-act="quickSearch"]').click()}});
document.addEventListener('click',async e=>{let b=e.target.closest('[data-act]');if(!b)return;let a=b.dataset.act,id=b.dataset.id;try{
 if(a==='publicEval'){let res=await fetch('/api/auto?code='+encodeURIComponent(id)),v=await res.json();if(!res.ok)throw Error(v.error);catalogEval=v;navigate('evaluate')}
 else if(a==='globalPick')await pickGlobal(id);
 else if(a==='openCatalog'){catalogEval=catalogByPage[page];navigate('evaluate')}
 else if(a==='exportCatalog'){
 let d=catalogByPage[id],lines=[d.name+' · 研究草案','仅为文字匹配结果，须人工复核。'];
 state.points.forEach(p=>{let r=d.points[p.id];lines.push(p.id+' '+p.text+' ｜ q '+(r.q??'待核验')+'\n'+(r.location||'')+'\n'+(r.evidence||'')+'\n'+suggestion(p))});
 let link=document.createElement('a');link.href=URL.createObjectURL(new Blob([lines.join('\n\n')],{type:'text/plain;charset=utf-8'}));link.download=d.name+'-研究草案.txt';link.click();URL.revokeObjectURL(link.href);
 }
 else if(a==='removeCompare'){catalogCompare=catalogCompare.filter(c=>c.code!==id);render()}
 else if(a==='nav')navigate(id);
 else if(a==='eval'){cid=id;catalogEval=null;navigate('evaluate')}
 else if(a==='quickSearch'){
 let term=$('quickSearch').value.trim();
 if(!term){toast('请输入公司名称或代码');return}
 $('quickResults').innerHTML='<p>正在查询本地目录……</p>';
 let res=await (await fetch('/api/catalog?q='+encodeURIComponent(term))).json();
 if(res.results.length===1&&(res.results[0].code===term||res.results[0].name.toLowerCase()===term.toLowerCase())){await runAuto(res.results[0].code);return}
 $('quickResults').innerHTML=res.results.length?res.results.map(c=>'<div class="point"><span>'+esc(c.name)+' · '+esc(c.code)+'</span>'+btn('自动试评','autoRun',c.code,'primary')+'</div>').join(''):'<div class="empty">未找到匹配公司，请检查名称或代码。</div>';
 }
 else if(a==='autoRun'){
 await runAuto(id);
 }
 else if(a==='autoDim'){autoDim=id;render()}
 else if(a==='draft'){
 let result=await api('draft',{company:cid});drafts[cid]=result.candidates;draftView();
 }
 else if(a==='exportDraft')exportDraft();
 else if(a==='draftPoint'){$('modal').close();track='T';score(id)}
 else if(a==='close')$('modal').close();
 else if(a==='new')newCompany();
 else if(a==='upload')upload();
 else if(a==='dim'){dim=id;render()}
 else if(a==='indicator'){let box=$('ind'+id);if(box.innerHTML){box.innerHTML='';return}box.innerHTML=state.points.filter(p=>p.indicator===id).map(p=>{let r=co()[track][p.id];return '<div class="point"><div><b>'+p.id+'</b> '+esc(p.text)+'<small>'+esc(r?.status||'待评价')+' · q '+(r?.q??'—')+'</small></div>'+btn('评价','score',p.id)+'</div>'}).join('')}
 else if(a==='score'){if(page!=='evaluate')track='T';score(id)}
 else if(a==='simulate'){
 let f=Object.fromEntries(new FormData($('scoreForm')));
 let result=await api('simulate',{company:cid,point:id,track,params:{value:f.value,target:f.target,a:f.a,b:f.b}});
 let box=$('simulation');box.style.display='block';box.textContent='模拟 q = '+fmt(result.q)+' ｜ '+track+' 轨模拟分 '+fmt(result.summary[track].score)+'。仅为假设结果，未保存；资料不完整时为暂评。';
 }
 else if(a==='findEvidence')findEvidence();
 else if(a==='cite'){let [n,i,l]=window.matches[Number(id)];$('scoreForm').evidence.value=l;$('scoreForm').location.value=n+' / 行 '+(i+1)}
 else if(a==='toggle'){chosen=chosen.includes(id)?chosen.filter(x=>x!==id):[...chosen,id];render()}
 else if(a==='resetWeights')render();
 else if(a==='export')exportReport();
 else if(a==='deleteDemo'&&confirm('移除此演示档案？')){await api('delete-demo',{company:id});await refresh();toast('已移除')}
 }catch(err){toast(err.message)}
});
refresh().catch(()=>{$('view').innerHTML='<div class="notice">无法连接本地服务，请先启动 app.py。</div>'});
