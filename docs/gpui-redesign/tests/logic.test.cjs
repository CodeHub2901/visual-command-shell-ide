const fs=require('fs'),D=__dirname+'/../prototype/';
const read=n=>fs.readFileSync(D+n+'.dc.html','utf8');
const src=read('Prototype'); const js=src.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];
for(const n of ['ProtoBuild','ProtoDiscover','ProtoRun','ProtoLibrary','ProtoTools','ProtoPane']) new Function('DCLogic',read(n).match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1]);
let store={}; const ls={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v}};
class DCLogic{constructor(p){this.props=p||{}}setState(p,cb){const v=typeof p==='function'?p(this.state):p;if(v)this.state={...this.state,...v};cb&&cb()}}
const X=new Function('DCLogic','localStorage','navigator',js+';return{Component,readAsk,TASKS,checkScript,riskOf,CATALOG,resolveTheme,PRESETS,CFG_ALLOWED,CFG_DEFAULTS,WALL,TERMS,ACCENTS,cleanCfg}')(DCLogic,ls,{});
let fail=0;const bad=m=>{fail++;console.log('FAIL',m)};const ok=(c,m)=>c||bad(m);
const mk=()=>new X.Component({});
// binding walker over a parsed template
function holes(name,rootVals,label){
  const h=read(name); const t=h.slice(h.indexOf('</helmet>'),h.indexOf('</x-dc>'));
  const toks=[...t.matchAll(/<sc-for list="\{\{([^}]+)\}\}" as="(\w+)"[^>]*>|<\/sc-for>|<sc-if value="\{\{([^}]+)\}\}"[^>]*>|<\/sc-if>|\{\{\s*([^}]+?)\s*\}\}/g)];
  const get=(sc,p)=>p.split('.').reduce((o,k)=>o==null?undefined:o[k],sc);
  function run(i,sc,live){ while(i<toks.length){const m=toks[i];
    if(m[0]==='</sc-for>'||m[0]==='</sc-if>')return i;
    if(m[1]){const L=live?get(sc,m[1]):[]; if(live&&!Array.isArray(L))bad(label+' '+name+' list '+m[1]); let e; if(!live||!L||!L.length)e=run(i+1,sc,false); else L.forEach(x=>{e=run(i+1,{...sc,[m[2]]:x},true)}); i=e+1;continue}
    if(m[3]){const v=live?get(sc,m[3]):false; if(live&&v===undefined)bad(label+' '+name+' if '+m[3]); i=run(i+1,sc,live&&!!v)+1;continue}
    if(live&&!/^(true|false)$/.test(m[4])){const v=get(sc,m[4]); if(v===undefined||(typeof v==='number'&&isNaN(v)))bad(label+' '+name+' '+m[4])} i++ } return i}
  run(0,rootVals,true)}
const all=(c,l)=>{const v=c.renderVals();holes('Prototype',v,l);for(const[k,n]of[['showDiscover','ProtoDiscover'],['showBuild','ProtoBuild'],['showRun','ProtoRun'],['showLibrary','ProtoLibrary'],['showTools','ProtoTools']])if(v[k])holes(n,{a:v.app},l);
 if(v.app.isTerminal)v.app.tp.panes.forEach(p=>holes('ProtoPane',{p,t:v.t},l));if(v.dock.show&&v.dock.expanded)holes('ProtoPane',{p:v.dock.pane,t:v.t},l)};
// 1 every value of every setting, on every page
for(const pg of ['home','catalog','manual','build','review','terminal','history','projects','bookmarks','ai','settings','files','processes','git']){const c=mk();c.nav(pg);all(c,pg);for(const k in X.CFG_ALLOWED)for(const v of X.CFG_ALLOWED[k]){c.setCfg({[k]:v});all(c,pg+' '+k+'='+v);c.setCfg({[k]:X.CFG_DEFAULTS[k]})}}
// 2 click every settings control
{const c=mk();c.nav('settings');let n=0;const st=()=>c.renderVals().app.st;st().cols.forEach((col,i)=>col.sections.forEach((se,j)=>se.rows.forEach((r,k)=>{(r.opts||[]).forEach((o,q)=>{const R=()=>st().cols[i].sections[j].rows[k];R().opts[q].pick();n++;ok(R().opts[q].pressed==='true','press '+r.label+o.label);ok(R().opts.filter(x=>x.pressed==='true').length===1,'one '+r.label)});if(r.toggle){r.toggle();n++}})));
 console.log('controls clicked',n);
 ok(JSON.stringify(mk().state.cfg)===JSON.stringify(c.state.cfg),'persist'); c.resetCfg();ok(JSON.stringify(mk().state.cfg)===JSON.stringify(X.CFG_DEFAULTS),'reset')}
store['command-ide-prototype-settings-v1']='{"preset":"evil","opacity":3,"zoom":100}';ok(mk().state.cfg.preset==='command'&&mk().state.cfg.opacity===75,'bad saved data');store={};
// 3 behaviours
{const c=mk();c.setCfg({glass:'frosted'});ok(c.renderVals().glass.on,'glass on');c.setCfg({reduceTransp:true});ok(!c.renderVals().glass.on,'rt');c.setCfg({reduceTransp:false,preset:'contrast'});ok(!c.renderVals().glass.on,'hc');
 for(const v of ['guided','script','canvas']){c.setCfg({defView:v});c.setState({split:true});c.doNew();ok(c.state.view===v&&!c.state.split,'new '+v)}
 c.setCfg({reduceMotion:true});c.startRun('ls',{level:'Low'});ok(c.state.run.status==='done','motion')
 // Critical still gated in every theme
 for(const p of X.CFG_ALLOWED.preset){const d=mk();d.setCfg({preset:p});d.openScript('rm -rf /','x.sh','review');ok(d.renderVals().app.rv.disabled===true,'gate '+p)}}
// flows
{const click=(c,f)=>f({preventDefault(){},stopPropagation(){},currentTarget:{getBoundingClientRect:()=>({left:9,right:99,top:9,bottom:39,width:90})},target:{value:''}});
 const c=mk();const A=()=>c.renderVals().app;const T=[];
 c.openScript('sytemctl restart ngnix','x.sh');ok(c.renderVals().app.rv.disabled,'typo blocks run');let g=0;while(A().ed.problems.length&&g++<5)A().ed.problems[0].acts[0].pick();ok(c.state.override==='systemctl restart nginx','fix chain '+c.state.override);
 c.openScript('gti psuh','x.sh');ok(c.fixAll('gti psuh','bash')==='git push','fixAll '+c.fixAll('gti psuh','bash'));
 c.openScript('sy','x.sh');c.setState({acOpen:true});let v=A();ok(v.ed.popup&&v.ed.items[0].label==='systemctl','complete '+(v.ed.items[0]||{}).label);v.ed.items[0].pick();ok(c.state.override==='systemctl ','accepted '+JSON.stringify(c.state.override));c.setState({acOpen:true});ok(A().ed.popup,'subcommands');all(c,'popup');
 c.openScript('git sta','x.sh');c.setState({acOpen:false});ok(A().ed.ghost==='tus','ghost '+A().ed.ghost);
 // every dropdown: open, all bindings, pick every entry
 let menus=0,picks=0;const openAll=(pg,get)=>{const d=mk();d.nav(pg);const o=get(d.renderVals());o.forEach((fn,i)=>{const e=mk();e.nav(pg);click(e,get(e.renderVals())[i]);let r=e.renderVals();ok(r.menu.open&&r.menu.items.length,'menu '+pg+i);menus++;all(e,'menu '+pg+i);r.menu.items.forEach((it,k)=>{if(!it.isItem)return;const f=mk();f.nav(pg);click(f,get(f.renderVals())[i]);f.renderVals().menu.items[k].pick();picks++;ok(!f.state.menu,'closed');all(f,pg+' pick '+it.label)})})};
 openAll('build',v=>[v.app.b.shellMenu,v.app.b.cmpMenu,v.shellMenu,v.dock.newMenu]);openAll('terminal',v=>[v.app.tp.layoutMenu,v.app.tp.newMenu,v.app.tp.panes[0].menu]);openAll('files',v=>[v.app.fl.jump,v.app.fl.actions]);openAll('processes',v=>[v.app.pr.sortMenu]);openAll('git',v=>[v.app.gt.branchMenu,v.app.gt.more]);
 openAll('build',v=>[v.app.flow.cmpMenu,v.app.flow.actMenu]);openAll('settings',v=>v.app.st.cols.flatMap(c=>c.sections.flatMap(s=>s.rows.filter(r=>r.isSelect).map(r=>r.open))));console.log('menus',menus,'choices',picks);
 store={};
 const type=(d,id,x)=>{d.editSess(id,{input:x});d.submit(id)};const d=mk();d.nav('terminal');type(d,'t1','ls ./logs');ok(d.state.sess[0].lines.at(-1).text.includes('app.log'),'ls');type(d,'t1','cd logs');ok(d.state.sess[0].cwd==='~/srv/app/logs','cd '+d.state.sess[0].cwd);type(d,'t1','rm -rf /');ok(d.state.sess[0].lines.at(-1).kind==='card','risky held');all(d,'card');d.renderVals().app.tp.panes[0].lines.at(-1).acts[0].pick();ok(d.state.page==='review'&&d.renderVals().app.rv.disabled,'to review');
 d.nav('terminal');type(d,'t1','gti psuh');d.renderVals().app.tp.panes[0].lines.at(-1).acts[0].pick();ok(d.state.sess[0].input==='git push','term fix '+d.state.sess[0].input);d.submit('t1');ok(d.state.sess[0].lines.at(-1).kind==='card','push held');type(d,'t1','bat x');ok(d.state.sess[0].lines.at(-1).title.includes('bat'),'missing');
 for(const l of ['cols','rows','grid','single','grid']){d.setLayout(l);ok(new Set(d.state.panes).size===d.state.panes.length,'dup pane '+l);all(d,'layout '+l)}d.saveLayout();ok(mk().state.savedLayout,'layout saved');for(const x of [...d.state.sess])d.closeSess(x.id);ok(d.state.sess.length===1,'last kept');all(d,'closed');
 for(let i=0;i<9;i++)d.addSess('fish');ok(d.state.sess.length===6,'max six');
 // shells
 for(const sh of ['bash','zsh','fish','sh','nu'])for(const act of ['print','exec','trash','delete']){const e=mk();e.openGuided();e.setState(s=>({docShell:sh,g:{...s.g,action:act}}));const s=e.currentScript(),r=X.riskOf(s).level;ok(r==={print:'Low',exec:'Medium',trash:'Medium',delete:'High'}[act],sh+act+r+' '+s);ok(!X.checkScript(s,sh,[]).length,'guided ok '+sh+act+' '+s);if(act==='exec'||sh==='nu'&&act==='print')T.push(s);e.nav('review');all(e,'rev '+sh+act)}
 console.log([...new Set(T)].join('\n'));
 // critical gate in each shell, and with every help setting off
 for(const sh of ['bash','zsh','fish','sh','nu']){const e=mk();for(const k of ['ghost','check','popup','notify'])e.setCfg({[k]:false});e.openScript('rm -rf /','x.sh','review','script',sh);ok(e.renderVals().app.rv.disabled,'crit '+sh)}
 store={};{const e=mk();e.openScript('cat ./logs/app.log | grep error\nrm $f','x.sh');let n=0;while(e.renderVals().app.ed.problems.length&&n++<6)e.renderVals().app.ed.problems[0].acts[0].pick();ok(e.state.override==='grep error ./logs/app.log\nrm "$f"','lint '+e.state.override);e.openScript('zzqq','x.sh');ok(e.renderVals().app.risk.level!=='Low','unknown not low');e.setCfg({aiGhost:true});e.openScript('# find big files','x.sh');ok(e.renderVals().app.ed.ghost.includes('+100M'),'ai');all(e,'ai');e.setCfg({aiGhost:false});ok(!e.renderVals().app.ed.ghost,'ai off')}
 // deletes update files; run
 const e=mk();e.setCfg({reduceMotion:true});e.setState({fsSel:null});e.effects("gio trash './logs/app.log'",[]);e.nav('files');ok(!e.renderVals().app.fl.rows.some(r=>r.name==='app.log'),'trashed');e.effects('kill 4821',[]);e.nav('processes');ok(!e.renderVals().app.pr.rows.some(r=>r.pid===4821),'killed');
 e.nav('git');const G=()=>e.renderVals().app.gt;G().groups[1].all();e.setState(s=>({git:{...s.git,msg:"it's"}}));G().commit();ok(e.state.page==='review'&&/^git commit/.test(e.state.override),'commit '+e.state.override);all(e,'commit');e.effects(e.state.override,[]);e.nav('git');all(e,'git empty');ok(e.state.git.files.length===0,'committed');
 e.setState({hs:true,hq:'nginx'});all(e,'hs');e.setState({hs:false,keys:true});all(e,'keys');e.setState({keys:false,palette:true,pq:'sytemctl restart ngnix'});all(e,'pal');console.log('palette',e.renderVals().pal?.items?.slice(0,2).map(x=>x.label||x.title));
 for(const k of X.CATALOG){const h=mk();h.setState({selCmd:k.name});h.nav('catalog');all(h,'cat '+k.name);const u=X.checkScript(k.example,'bash',[]).filter(p=>p.kind!=='missing');ok(!u.length,'example '+k.name+JSON.stringify(u))}
}
// settings picture
{store={};const c=mk(),st=()=>c.renderVals().app.st;c.nav('settings');for(const k of ['look','frame','shell','editor','terminal','behavior','tools']){st().pic[k].pick();ok(st().pic[k].ring!=='none'&&['look','frame','shell','editor','terminal','behavior','tools'].filter(x=>st().pic[x].ring!=='none').length===1,'pic '+k);all(c,'pic '+k)}
 ok(st().cats.length===8,'8 parts');st().pic.frame.pick();ok(st().showLooks,'looks in window');const base=JSON.stringify(c.state.cfg);ok(st().noUndo,'no undo yet');for(const l of [1,2,3,0]){st().looks[l].pick();ok(st().looks.filter(x=>x.pressed==='true').length===1&&st().looks[l].pressed==='true','look '+l);all(c,'look '+l)}for(let i=0;i<4;i++)c.undoCfg();ok(JSON.stringify(c.state.cfg)===base&&st().noUndo,'undo back');c.undoCfg();
 for(const v of [70,71,72])c.setCfg({opacity:v});ok(c.state.cfgPast.length===1,'one drag one undo');c.resetCfg();c.undoCfg();ok(c.state.cfg.opacity===72,'undo reset');
 for(const [q,w] of [['bigger text','Text size'],['blur','Window style'],['dark','Mode'],['animation','Reduce motion'],['typo','Check commands as I type'],['zsh','Default shell'],['notification','Tell me when a run finishes']]){c.setState({stQ:q});ok(st().sections.some(x=>x.rows.some(r=>r.label===w)),'find '+q);all(c,'q '+q)}
 c.setState({stQ:'shellcheck'});ok(st().toolGroups.length===1&&!st().nothing,'tool search');c.setState({stQ:'zzz'});ok(st().nothing,'nothing');all(c,'none')}
// try before you choose, changed marks
{store={};const c=mk(),st=()=>c.renderVals().app.st,row=l=>st().sections.flatMap(x=>x.rows).find(r=>r.label===l);c.nav('settings');const goto=l=>{for(let i=0;i<8;i++){st().cats[i].pick();if(row(l))return}};const app0=JSON.stringify(c.renderVals().t),pic0=JSON.stringify(st().pt);
 for(const l of ['Colors','Mode','Accent','Window style','Text size','Spacing','Corners']){goto(l);row(l).opts.forEach((o,i)=>{const on=row(l).opts[i].pressed==='true';row(l).opts[i].peek();ok(JSON.stringify(c.renderVals().t)===app0,'app unchanged '+l+' '+o.label);const same=JSON.stringify(st().pt)===pic0;if(on)ok(same&&/Click the part/.test(st().caption),'current no preview '+l);else ok(st().caption.includes(o.label)&&(!same||o.label==='Dark'||l==='Accent'),'preview '+l+' '+o.label);all(c,'peek '+l+o.label);row(l).opts[i].unpeek();ok(JSON.stringify(st().pt)===pic0,'back '+l)})}
 for(let i=1;i<4;i++){st().looks[i].peek();ok(JSON.stringify(st().pt)!==pic0&&JSON.stringify(c.renderVals().t)===app0,'peek look '+i);all(c,'peek look');st().looks[i].unpeek()}
 ok(!c.state.cfgPast.length&&!st().hasChanges,'previews save nothing');goto('Colors');row('Colors').opts[3].peek();row('Colors').opts[3].pick();ok(!c.state.peek&&c.state.cfg.preset==='nord'&&st().changedText==='1 changed'&&row('Colors').changed&&st().cats[0].changed&&!st().cats[1].changed,'picked');
 c.setCfg({notify:false,codeSize:16});ok(st().changedText==='3 changed','3');st().toggleOnly();ok(st().sections.flatMap(x=>x.rows).map(r=>r.label).join()==='Colors,Code size,Tell me when a run finishes','only changed');all(c,'only');for(const l of ['Colors','Code size','Tell me when a run finishes'])row(l).reset();ok(st().allDefault&&!st().nothing&&!st().hasChanges&&JSON.stringify(c.state.cfg)===JSON.stringify(X.CFG_DEFAULTS),'reset each');all(c,'all default');st().cats[3].pick();ok(!c.state.stOnly&&st().sections.length===1,'leave');
 for(const k in X.CFG_ALLOWED)for(const v of X.CFG_ALLOWED[k])if(v!==X.CFG_DEFAULTS[k]&&k!=='zoom'){c.setCfg({[k]:v});ok(st().changedText==='1 changed','marks '+k+' '+st().changedText);c.setCfg({[k]:X.CFG_DEFAULTS[k]})}}
// home + flow
{store={};const c=mk(),A=()=>c.renderVals().app;ok(c.state.page==='home','starts home');{const sd=c.renderVals().side;ok(sd[0].items.length===1&&sd[0].items[0].label==='Home'&&!sd[0].head&&!sd[0].rule&&sd[1].label==='Discover'&&sd[1].head&&sd[1].items[0].label==='Catalog','home on top');c.setState({sideCollapsed:true});const sc=c.renderVals().side;ok(!sc[0].rule&&sc[1].rule&&!sc[1].head,'collapsed');all(c,'collapsed');c.setState({sideCollapsed:false})}
 for(const [q,w] of [['delete logs older than 30 days',{path:'./logs',name:'*.log',cmp:'+',days:'30',action:'trash'}],['find python files',{path:'.',name:'*.py',action:'print'}],['compress .log files older than 2 weeks in logs',{path:'./logs',days:'14',action:'exec'}],['remove .conf files in config',{path:'./config',name:'*.conf',action:'trash'}],['show files from last week',{cmp:'-',days:'7',action:'print'}]]){const g=X.readAsk(q);for(const k in w)ok(g&&g[k]===w[k],'ask '+q+' '+k+' '+(g&&g[k]))}
 for(const q of ['what takes up space','my program is frozen','commit my code','zzzz','hello'])ok(!X.readAsk(q),'not files: '+q);
 const top=q=>{c.setState({ask:q,askIdx:0});all(c,'ask '+q);return A().home.results[0].t};
 for(const [q,w] of [['what takes up space','See what takes up space'],['my program is frozen','Stop a stuck program'],['save my chnages','Save my changes in Git'],['is nginx running','Check if a service is running'],['ls -la','ls -la'],['rm -rf /','rm -rf /'],['gti psuh','git push'],['zzzzqq','Search the catalog for “zzzzqq”']])ok(top(q)===w,'top '+q+' -> '+top(q));
 X.TASKS.forEach(k=>{const e=mk();e.setState({ask:k.t});const r=e.renderVals().app.home.results.find(x=>x.t===k.t);ok(r||k.flow,'task '+k.t);if(r){r.go();ok(e.state.page!=='home','opens '+k.t);all(e,k.t);if(k.cmd)ok(!X.checkScript(k.cmd,'bash',[]).length,'cmd '+k.cmd)}});
 A();c.setState({ask:''});A().home.tasks[0].go();ok(c.state.page==='build'&&c.state.view==='canvas'&&A().b.showFlow,'flow opens');all(c,'flow');
 const cnt=()=>A().flow.rows.filter(r=>r.end).length;ok(A().flow.rows.length===6&&cnt()===3,'flow '+A().flow.rows.length+'/'+cnt());for(const [d,n] of [['0',4],['7',3],['16',2],['20',1],['60',0]]){A().flow.onDays({target:{value:d}});ok(cnt()===n&&A().rv.files.length===n,'days '+d+' '+cnt());all(c,'flow '+d)}
 c.setState(s=>({g:{...s.g,path:'/',action:'delete',days:'0'}}));ok(/every file on your computer/.test(A().flow.big)&&A().risk.level==='Critical','flow critical');all(c,'fc');c.setState(s=>({g:{...s.g,path:'./nope'}}));ok(A().flow.empty,'empty');all(c,'fe');c.openScript('ls | sort','a.sh','build','canvas');ok(A().b.showCanvas&&!A().b.showFlow,'blocks');all(c,'blocks')}
// tabs
{store={};for(const k of ['theme','window','shell','editor','terminal','behavior','access','tools'])for(const d of ['compact','comfortable'])for(const gl of ['solid','frosted']){const e=mk();e.nav('settings');e.setCfg({density:d,glass:gl});e.setState({stCat:k});all(e,'settings '+k);const v=e.renderVals().app.st;ok(v.cats.filter(x=>x.current==='page').length===1&&(v.sections.length||v.toolGroups.length),'cat '+k)}store={};const c=mk(),V=()=>c.renderVals();ok(V().tabs.length===3,'3 tabs');V().tabs[1].pick();ok(c.state.page==='build'&&c.state.override===null,'doc tab');all(c,'tab2');
 c.openScript('ls -la','a.sh');c.nav('review');V().tabs[0].pick();ok(c.state.page==='home'&&c.state.override===null,'tab 1 own state');all(c,'tab1');V().tabs[1].pick();ok(c.state.page==='review'&&c.state.override==='ls -la','tab 2 kept');
 V().back();ok(c.state.page==='build'&&c.state.override==='ls -la','back');c.setScript('ls -lh');V().forward();ok(c.state.page==='review'&&c.state.override==='ls -lh','forward keeps edits');V().back();V().back();ok(c.state.page==='build'&&c.state.override===null,'back to guided '+c.state.page+c.state.override);
 V().tabs[2].pick();ok(c.state.page==='terminal'&&c.state.termSel==='nginx','term tab');all(c,'tab3');c.newTab(true);ok(V().tabs.length===4&&V().noBack&&c.state.docName.startsWith('untitled'),'new tab');all(c,'new');
 V().tabs[0].close();ok(V().tabs.length===3&&c.state.tab==='n4','close other');V().tabs[2].close();ok(V().tabs.length===2,'close live');all(c,'closed');while(V().tabs.length>1)V().tabs[0].close();V().tabs[0].close();ok(V().tabs.length===1&&c.state.page==='home','last');for(let i=0;i<14;i++)c.newTab();ok(V().tabs.length===10,'max');all(c,'ten');
 for(const p of ['catalog','manual','build','review','terminal','history','projects','bookmarks','ai','settings','files','processes','git']){c.nav(p);ok(V().tabs.at(-1).label&&V().tabs.at(-1).icon&&V().pageIcon,'tab for '+p)}
 const d=mk();d.openScript('rm -rf /','x.sh','review');d.newTab();ok(V.call&&d.state.confirmedHash===null,'no confirm carried');}
// 4 contrast
const P=c=>c[0]==='#'?[...[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),1]:c.match(/[\d.]+/g).map(Number);
const over=(f,b)=>{f=P(f);b=P(b);return 'rgba('+[0,1,2].map(i=>f[i]*f[3]+b[i]*(1-f[3])).join(',')+',1)'};
const L=c=>{const[a,b,d]=P(c).slice(0,3).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*a+.7152*b+.0722*d};
const CR=(f,b)=>{const x=L(over(f,b)),y=L(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const low={};const chk=(id,f,b)=>{const r=CR(f,b);if(r<4.5&&(!(id in low)||r<low[id]))low[id]=+r.toFixed(2)};
for(const p of X.CFG_ALLOWED.preset)for(const m of ['dark','light'])for(const gl of ['solid','translucent'])for(const op of gl==='solid'?[100]:[60,75]){
 const {t,glass}=X.resolveTheme({...X.CFG_DEFAULTS,preset:p,glass:gl,opacity:op},m);const W=glass.on?['sky','sun','far','mid','near'].map(k=>X.WALL[m][k]):[t.solidWin];
 for(const w of W){const win=over(t.win,w),card=over(t.card,win),pan=over(t.panel,over(t.panel,card)),aside=over(t.card,pan),term=over(t.term,over(t.panel,card));const id=[p,m,gl+op].join('/');
  for(const[bn,b]of Object.entries({win,card,pan,aside,term,input:t.input,raised:t.raised,code:t.code,sel:t.sel}))for(const f of ['text','sub',...(['raised','sel'].includes(bn)?[]:['muted'])])chk(id+' '+f+' on '+bn,t[f],b);
  for(const f of ['text','sub'])chk(id+' lifted '+f,t[f],t.raised);
  for(const r of ['low','med','high','crit'])for(const[bn,b]of Object.entries({pan,aside,sel:t.sel})){chk(id+' '+r+' on '+bn,t[r+'Fg'],b);chk(id+' '+r+' badge on '+bn,t[r+'Fg'],over(t[r+'Bg'],b))}
  for(const f of ['cmd','flag','str','kw','comment'])chk(id+' '+f+' code',t[f],t.code);
  chk(id+' white on accent','#ffffff',t.accent);chk(id+' accentFg',t.accentFg,over(t.accentBg,card));chk(id+' muted chip',t.muted,t.chip)}}
for(const[k,v]of Object.entries(X.TERMS))for(const f of ['termText','termSub','termMuted','termErr'])chk('term '+k+f,v[f],v.termBg);
for(const k in X.ACCENTS)for(const m of ['dark','light'])chk('accent '+k+m,'#ffffff',X.ACCENTS[k][m][0]);
console.log('low contrast',Object.keys(low).length);Object.entries(low).sort((a,b)=>a[1]-b[1]).slice(0,70).forEach(e=>console.log(e[1],e[0]));
// 5 tag balance
for(const n of ['Prototype','ProtoLibrary','ProtoBuild','ProtoRun','ProtoDiscover','ProtoTools','ProtoPane']){const h=read(n);for(const g of ['div','span','button','section','sc-for','sc-if','label','svg'])ok((h.match(new RegExp('<'+g+'[\\s>]','g'))||[]).length===(h.match(new RegExp('</'+g+'>','g'))||[]).length,n+' unbalanced '+g)}
{const hue=h=>{const[r,g,b]=P(h).map(v=>v/255);const M=Math.max(r,g,b),d=M-Math.min(r,g,b);return Math.round(60*(M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4))};
for(const p of X.CFG_ALLOWED.preset)for(const m of ['dark','light']){const o=X.resolveTheme({...X.CFG_DEFAULTS,preset:p,glass:'translucent',opacity:60},m).t;console.log('risk',p,m,['low','med','high','crit'].map(k=>o[k+'Fg']+'@'+hue(o[k+'Fg'])).join(' '),'muted',o.muted,'text',o.text)}}
console.log('failures',fail);process.exit(0)
