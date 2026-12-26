#!/usr/bin/env node
/* ExcelNation CBT Edu — server sinkronisasi (tanpa dependensi). Jalankan: node server.js
   Pengaturan lewat environment: PORT, HOST, DATA_DIR, TEACHER_CODE, TRUST_PROXY=1 (bila di belakang Caddy/Nginx) */
'use strict';
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),zlib=require('zlib'),crypto=require('crypto');
const PORT=+process.env.PORT||8080, HOST=process.env.HOST||'0.0.0.0', TRUST=process.env.TRUST_PROXY==='1';
const DATA_DIR=path.resolve(process.env.DATA_DIR||__dirname), DATA=path.join(DATA_DIR,'excelnation-data.json'), BAK=path.join(DATA_DIR,'backups');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const TEACHER=process.env.TEACHER_CODE?sha(String(process.env.TEACHER_CODE).trim()):'e71528abf228cf68f827c130d65e94fd788e99d23d4934b30d7ce48e58b3fea4';
const HTML=path.join(__dirname,'ExcelNation-CBT-Edu.html');
const MUS=path.join(DATA_DIR,'excelnation-music.bin'), MUSJ=MUS+'.json'; // lagu latar unggahan guru
fs.mkdirSync(DATA_DIR,{recursive:true});
/* di Railway data hanya awet bila berada di dalam Volume */
const VOL=process.env.RAILWAY_VOLUME_MOUNT_PATH, PERSIST=!(process.env.RAILWAY_ENVIRONMENT||process.env.RAILWAY_ENVIRONMENT_NAME||process.env.RAILWAY_PROJECT_ID)||(!!VOL&&(DATA_DIR+path.sep).startsWith(path.resolve(VOL)+path.sep));
let store=new Map(), ver=0, unlocked=new Map(), pushSubs={}, vapid=null; // unlocked: nis -> Set(examId)
const BRE=/^(excelnation-data|terbaru|manual|sebelum-pulih)-[0-9T-]+\.json(\.gz)?$/;
const readBak=n=>{ const b=fs.readFileSync(path.join(BAK,n)); return JSON.parse((n.endsWith('.gz')?zlib.gunzipSync(b):b).toString('utf8')); };
const listBak=()=>{ try{ return fs.readdirSync(BAK).filter(n=>BRE.test(n)).map(n=>{ const st=fs.statSync(path.join(BAK,n)); return {name:n,size:st.size,at:st.mtimeMs}; }).sort((a,b)=>b.at-a.at); }catch(e){ return []; } };
function apply(j){ ver=j.ver||0; Object.entries(j.data||{}).forEach(([k,v])=>store.set(k,v)); Object.entries(j.unlocked||{}).forEach(([n,a])=>unlocked.set(n,new Set(a))); pushSubs=j.push||{}; vapid=j.vapid||null; }
try{ apply(JSON.parse(fs.readFileSync(DATA,'utf8'))); console.log('Data dimuat:',store.size,'entri dari',DATA); }
catch(e){
  if(fs.existsSync(DATA)){ console.error('Berkas data rusak:',e.message); try{ fs.renameSync(DATA,DATA+'.rusak-'+Date.now()); }catch(_){} }
  const ok=listBak().some(x=>{ try{ apply(readBak(x.name)); console.log('Data dipulihkan dari cadangan',x.name); return true; }catch(_){ return false; } });
  if(!ok) console.log('Data baru (belum ada berkas data).'); }
let dirty=false;
const INST=crypto.randomBytes(6).toString('hex'); // berubah tiap server dihidupkan ulang -> klien sinkron penuh
let BUILD='';
function readBuild(t){ const m=/const APP_BUILD = '([^']+)'/.exec(t||''); if(m) BUILD=m[1]; }
try{ readBuild(fs.readFileSync(HTML,'utf8')); }catch(e){}
const live=new Map(); // "examId:nis" -> {t,cur,n,viol,rev,st,blk,ua}
setInterval(()=>{ const t=Date.now(); live.forEach((v,k)=>{ if(t-v.t>6*3600e3) live.delete(k); }); },600e3).unref();
/* penulisan: cap waktu & versi SELALU dari server (jam HP siswa tidak dipercaya) */
function put(k,val){ const old=store.get(k); const ts=Math.max(Date.now(),(old?old.ts:0)+1); store.set(k,{val,ts,ver:++ver}); dirty=true; return ts; }
const ent=(k)=>{ const e=store.get(k); return e?{val:e.val,ts:e.ts,ver:e.ver}:{val:null,ts:0,ver:0}; };
function snapshot(){ const o={}; store.forEach((v,k)=>o[k]=v); const u={}; unlocked.forEach((s,n)=>u[n]=[...s]); return JSON.stringify({ver,data:o,unlocked:u,push:pushSubs,vapid}); }
const wib=()=>new Date(Date.now()+7*3600e3).toISOString();
const stamp=()=>wib().slice(0,19).replace(/:/g,'-');
function writeBak(name){ fs.mkdirSync(BAK,{recursive:true}); const f=path.join(BAK,name); fs.writeFileSync(f+'.tmp',zlib.gzipSync(snapshot())); fs.renameSync(f+'.tmp',f); }
function prune(){ const keep={'excelnation-data':14,terbaru:7,manual:10,'sebelum-pulih':5}, n={}; let total=0, i=0;
  listBak().forEach(x=>{ const t=BRE.exec(x.name)[1]; n[t]=(n[t]||0)+1; total+=x.size; if(n[t]>keep[t]||(total>300e6&&i>=3)) fs.unlinkSync(path.join(BAK,x.name)); i++; }); }
let bakVer=-1, bakAt=0;
/* dua salinan otomatis per hari: keadaan awal hari (tidak ditimpa) dan keadaan terbaru (tiap 15 menit bila berubah) */
function dailyBackup(){ try{ if(!store.size) return; const d=wib().slice(0,10); let made=false;
  if(!fs.existsSync(path.join(BAK,'excelnation-data-'+d+'.json.gz'))&&!fs.existsSync(path.join(BAK,'excelnation-data-'+d+'.json'))){ writeBak('excelnation-data-'+d+'.json.gz'); made=true; }
  if(ver!==bakVer&&Date.now()-bakAt>15*60e3){ writeBak('terbaru-'+d+'.json.gz'); bakVer=ver; bakAt=Date.now(); made=true; }
  if(made) prune(); }catch(e){ console.error('Backup otomatis gagal:',e.message); } }
setTimeout(dailyBackup,5000).unref(); setInterval(dailyBackup,10*60e3).unref();
/* pulihkan: hanya mengembalikan yang hilang, data yang ada sekarang tidak ditimpa */
function restoreMissing(j){ if(!j||typeof j.data!=='object') throw new Error('format'); writeBak('sebelum-pulih-'+stamp()+'.json.gz'); let n=0;
  Object.entries(j.data).forEach(([k,e])=>{ const c=store.get(k); if(e&&e.val!==null&&e.val!==undefined&&(!c||c.val===null)){ put(k,e.val); n++; } }); prune(); flush(); return n; }
setInterval(()=>{ if(!dirty) return; dirty=false; fs.writeFile(DATA+'.tmp',snapshot(),err=>{ if(err) return console.error('Gagal menyimpan:',err.message); fs.rename(DATA+'.tmp',DATA,e=>{ if(e) console.error(e.message); else dailyBackup(); }); }); },2000);
const stable=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,x)=>(a[x]=v[x],a),{}):v);
const fnv=t=>{ let h=0x811c9dc5; for(let i=0;i<t.length;i++){ h^=t.charCodeAt(i); h=Math.imul(h,16777619)>>>0; } return h.toString(16).padStart(8,'0'); };
let _fl=0; function flushSoon(){ if(_fl) return; _fl=setTimeout(()=>{ _fl=0; if(!dirty) return; dirty=false; fs.writeFile(DATA+'.tmp',snapshot(),err=>{ if(!err) fs.rename(DATA+'.tmp',DATA,()=>{}); }); },150); }
const rcpt=(k)=>{ const e=store.get(k), a=e&&e.val; if(!a) return {found:false}; const ans=a.answers||{}; return {found:true,sub:!!a.submitted,rev:a.rev||0,na:Object.keys(ans).length,chk:fnv(stable(ans)),cchk:a.chk||'',cna:a.na==null?null:a.na,total:a.total||0,bytes:JSON.stringify(a).length,at:a.submittedAt||0}; };
function flush(){ try{ fs.writeFileSync(DATA,snapshot()); }catch(e){} }
['SIGINT','SIGTERM'].forEach(s=>process.on(s,()=>{ flush(); process.exit(0); }));
/* ---- Web Push (VAPID, tanpa payload & tanpa dependensi) ---- */
const b64u=b=>Buffer.from(b).toString('base64url');
if(!vapid){ const kp=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'}); vapid={priv:kp.privateKey.export({format:'jwk'}),pub:null}; const j=kp.publicKey.export({format:'jwk'}); vapid.pub=b64u(Buffer.concat([Buffer.from([4]),Buffer.from(j.x,'base64url'),Buffer.from(j.y,'base64url')])); dirty=true; }
const vkey=crypto.createPrivateKey({key:vapid.priv,format:'jwk'});
let notice={title:'ExcelNation',body:'Buka aplikasi untuk melihat jadwal ujian.',tag:'xn',at:0};
function vapidAuth(endpoint){ const aud=new URL(endpoint).origin; const h=b64u(JSON.stringify({typ:'JWT',alg:'ES256'})), c=b64u(JSON.stringify({aud,exp:Math.floor(Date.now()/1000)+12*3600,sub:process.env.PUSH_SUBJECT||'mailto:admin@excelnation.app'})); const sig=crypto.sign('sha256',Buffer.from(h+'.'+c),{key:vkey,dsaEncoding:'ieee-p1363'}); return 'vapid t='+h+'.'+c+'.'+b64u(sig)+', k='+vapid.pub; }
function sendPush(sub){ return new Promise(res=>{ try{ const u=new URL(sub.endpoint); const rq=require('https').request({method:'POST',hostname:u.hostname,port:u.port||443,path:u.pathname+u.search,headers:{Authorization:vapidAuth(sub.endpoint),TTL:'3600',Urgency:'high','Content-Length':0},timeout:8000},r=>{ r.resume(); res(r.statusCode); }); rq.on('error',()=>res(0)); rq.on('timeout',()=>{ rq.destroy(); res(0); }); rq.end(); }catch(e){ res(0); } }); }
async function broadcast(title,body,tag){ notice={title,body,tag:tag||'xn',at:Date.now()}; const ent=Object.entries(pushSubs); let ok=0; for(let i=0;i<ent.length;i+=20){ await Promise.all(ent.slice(i,i+20).map(async([id,sub])=>{ const st=await sendPush(sub); if(st===404||st===410){ delete pushSubs[id]; dirty=true; } else if(st>=200&&st<300) ok++; })); } console.log('Notifikasi:',title,'→',ok+'/'+ent.length); }
const fmtClock=t=>new Date(t+7*3600e3).toISOString().slice(11,16)+' WIB';
const sentN=new Set();
setInterval(()=>{ const t=Date.now(); store.forEach((e,k)=>{ if(!k.startsWith('exam:')||!e.val) return; const ex=e.val; [[15*60e3,'15 menit lagi'],[5*60e3,'5 menit lagi'],[0,'dimulai sekarang']].forEach(([lead,txt])=>{ const at=ex.start-lead, key=k+':'+ex.start+':'+lead; if(t>=at&&t<at+90e3&&!sentN.has(key)){ sentN.add(key); broadcast(lead?'Ujian segera dimulai':'Ujian dibuka ✦',ex.mapel+(ex.title?' — '+ex.title:'')+' '+txt+' ('+fmtClock(ex.start)+'). Siapkan perangkat & kode ujian.',key); } }); }); },15000).unref();
/* ---- keamanan: sesi guru, pembatasan percobaan ---- */
/* token guru tanpa-status (HMAC): tetap sah walau server restart / redeploy */
const TSEC=sha('xn-token|'+TEACHER);
const mkToken=()=>{ const e=Date.now()+12*3600e3, n=crypto.randomBytes(6).toString('hex'), m=crypto.createHmac('sha256',TSEC).update(e+'.'+n).digest('hex').slice(0,40); return e+'.'+n+'.'+m; };
const tokOk=tk=>{ const p=String(tk||'').split('.'); if(p.length!==3||!(+p[0]>Date.now())) return false; const m=crypto.createHmac('sha256',TSEC).update(p[0]+'.'+p[1]).digest('hex').slice(0,40); return m.length===p[2].length&&crypto.timingSafeEqual(Buffer.from(m),Buffer.from(p[2])); };
const tokens=new Map();
setInterval(()=>{ const t=Date.now(); tokens.forEach((e,k)=>{ if(e<t) tokens.delete(k); }); fails.forEach((f,k)=>{ if(f.until<t&&t-f.first>f.win) fails.delete(k); }); },60000).unref();
const fails=new Map();
function blocked(key){ const f=fails.get(key); return !!(f&&f.until>Date.now()); }
function fail(key,max,win,lock){ const t=Date.now(); let f=fails.get(key); if(!f||t-f.first>win) f={n:0,first:t,until:0,win}; f.n++; if(f.n>=max) f.until=t+lock; fails.set(key,f); }
const ipOf=req=>TRUST?(String(req.headers['x-forwarded-for']||'').split(',')[0].trim()||req.socket.remoteAddress):req.socket.remoteAddress;
const TEACHER_ONLY=/^(key:|cfg:|res:|bank:|man:|gobank:|gores:|arc:)/;
const role=req=>{ const t=req.headers['x-teacher']; return t&&tokOk(t)?'teacher':'student'; };
const nisOf=req=>String(req.headers['x-nis']||'').slice(0,20);
function canRead(k,r,nis){
  if(r==='teacher') return true; if(TEACHER_ONLY.test(k)) return false; if(k.startsWith('draft:')) return false;
  let m; if((m=k.match(/^(?:att|ctl):[^:]+:(.+)$/))) return m[1]===nis;
  if((m=k.match(/^elg:(?:sp|g):(.+)$/))) return m[1]===nis;
  if((m=k.match(/^gonisn:(.+)$/))) return m[1]===nis;
  if((m=k.match(/^qs:(.+)$/))) return !!(unlocked.get(nis)&&unlocked.get(nis).has(m[1]));
  return true;
}
function studentAtt(m,nis,val,old){ /* aturan tulis attempt siswa: tahan jam salah, tulisan basi, reset/kumpul-paksa/susulan */
  if(m[2]!==nis||!nis) return {bad:'nis'}; if(!val||typeof val!=='object'||JSON.stringify(val).length>6e6) return {rej:1};
  const exId=m[1], ov=old&&old.val, ct=(store.get('ctl:'+exId+':'+nis)||{}).val||{};
  if((ct.rv||0)>(val.rv||0)) return {rej:1};                 // sudah direset guru -> tulisan lama ditolak
  if(ov){ if((ov.ov||0)>(val.ov||0)) return {rej:1};         // susulan dibuka -> tulisan lama ditolak
    if(ov.submitted&&val.submitted) return {keep:1};          // sudah terkumpul: idempoten
    if(ov.submitted&&!val.submitted&&(val.ov||0)<=(ov.ov||0)) return {rej:1};
    if((ov.rev||0)>(val.rev||0)&&val.sid===ov.sid) return {rej:1}; }
  let w={...val}, changed=false;
  if((ct.fv||0)>(w.fv||0)){ w.fv=ct.fv; if(!w.submitted){ w.submitted=true; w.submittedAt=Date.now(); w.forced=true; w.reason='Dikumpulkan oleh guru'; } changed=true; }
  if((ct.uv||0)>(w.uv||0)){ w.uv=ct.uv; w.blocked=false; w.viol=0; changed=true; }
  if(w.submitted&&!w.submittedAt) w.submittedAt=Date.now();
  return {val:w,changed}; }
const body=(req,max)=>new Promise((res,rej)=>{ let b='',n=0; req.on('data',c=>{ n+=c.length; if(n>max){ rej(new Error('413')); req.destroy(); return; } b+=c; }); req.on('end',()=>{ try{ res(JSON.parse(b||'{}')); }catch(e){ res({}); } }); req.on('error',()=>rej(new Error('abort'))); });
const HEAD={'X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Frame-Options':'SAMEORIGIN','Permissions-Policy':'camera=(), microphone=(), geolocation=()'};
const send=(res,code,obj,req)=>{ const s=JSON.stringify(obj); if(req&&s.length>4096&&/\bgzip\b/.test(req.headers['accept-encoding']||'')){ res.writeHead(code,{...HEAD,'Content-Type':'application/json','Cache-Control':'no-store','Content-Encoding':'gzip',Vary:'Accept-Encoding'}); return res.end(zlib.gzipSync(s,{level:3})); } res.writeHead(code,{...HEAD,'Content-Type':'application/json','Cache-Control':'no-store'}); res.end(s); };
/* HTML: hash kode guru DIHAPUS dari berkas yang dikirim ke siswa (login guru diperiksa server) */
let hc={mt:0,raw:null,gz:null};
function page(cb){ fs.stat(HTML,(e,st)=>{ if(e) return cb(e); if(hc.mt===st.mtimeMs&&hc.gz) return cb(null,hc); fs.readFile(HTML,'utf8',(e2,t)=>{ if(e2) return cb(e2); readBuild(t); t=t.replace(/const TEACHER_HASH = '[0-9a-f]{64}';/,"const TEACHER_HASH = '';"); const raw=Buffer.from(t); zlib.gzip(raw,{level:9},(e3,gz)=>{ if(e3) return cb(e3); hc={mt:st.mtimeMs,raw,gz}; cb(null,hc); }); }); }); }
http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://x'), r=role(req), nis=nisOf(req), ip=ipOf(req);
  try{
    if(u.pathname==='/healthz'){ res.writeHead(200,{...HEAD,'Content-Type':'text/plain'}); return res.end('ok'); }
    if(u.pathname==='/api/ping') return send(res,200,{app:'excelnation',now:Date.now(),inst:INST,build:BUILD,persist:PERSIST});
    if(u.pathname==='/api/music'){
      if(req.method==='GET'||req.method==='HEAD'){ let m,d; try{ m=JSON.parse(fs.readFileSync(MUSJ,'utf8')); d=fs.readFileSync(MUS); }catch(e){ res.writeHead(404,HEAD); return res.end(); }
        const q=u.searchParams.get('v'); if(q&&q!==m.v){ res.writeHead(404,HEAD); return res.end(); }
        res.writeHead(200,{...HEAD,'Content-Type':m.type,'Content-Length':d.length,'Cache-Control':'no-store'}); return res.end(req.method==='HEAD'?undefined:d); }
      if(r!=='teacher') return send(res,403,{error:'x'});
      if(req.method==='DELETE'){ [MUSJ,MUS].forEach(f=>{ try{ fs.unlinkSync(f); }catch(e){} }); return send(res,200,{ok:true}); }
      if(req.method==='POST'){ const parts=[]; let n=0; for await(const c of req){ n+=c.length; if(n>8.2e6){ res.writeHead(413,HEAD); return res.end('Terlalu besar'); } parts.push(c); }
        const ct=String(req.headers['content-type']||''), type=/^audio\/[\w.+-]+$/.test(ct)?ct:'audio/mpeg';
        fs.writeFileSync(MUS,Buffer.concat(parts)); fs.writeFileSync(MUSJ,JSON.stringify({v:String(req.headers['x-v']||'').slice(0,20),type})); return send(res,200,{ok:true}); }
      return send(res,405,{error:'x'});
    }
    if(u.pathname==='/api/backups'){ if(r!=='teacher') return send(res,403,{error:'Sesi guru tidak valid. Masuk ulang.'});
      try{
        if(req.method==='POST'){ const b=await body(req,120e6);
          if(b.op==='now'){ writeBak('manual-'+stamp()+'.json.gz'); prune(); return send(res,200,{ok:true}); }
          if(b.op==='restore'&&BRE.test(String(b.name))) return send(res,200,{ok:true,n:restoreMissing(readBak(String(b.name)))});
          if(b.op==='upload') return send(res,200,{ok:true,n:restoreMissing(b.data)});
          return send(res,400,{error:'Permintaan tidak dikenal.'}); }
        const nm=u.searchParams.get('name');
        if(nm){ if(!BRE.test(nm)) return send(res,400,{error:'x'}); const j=readBak(nm); delete j.vapid; delete j.push; return send(res,200,j); }
        return send(res,200,{list:listBak()});
      }catch(e){ console.error(e); return send(res,500,{error:'Cadangan gagal diproses.'}); } }
    if(u.pathname==='/api/whoami') return send(res,200,{role:r});
    if(u.pathname==='/api/teacher-login'&&req.method==='POST'){
      const key='tl:'+ip; if(blocked(key)) return send(res,429,{error:'Terlalu banyak percobaan. Coba lagi beberapa menit.'});
      const b=await body(req,4096); const h=sha(String(b.code||'').trim()); const ok=h.length===TEACHER.length&&crypto.timingSafeEqual(Buffer.from(h),Buffer.from(TEACHER));
      if(!ok){ fail(key,6,15*60e3,15*60e3); return send(res,403,{error:'Kode akses salah.'}); }
      const tk=mkToken(); fails.delete(key); return send(res,200,{token:tk});
    }
    if(u.pathname==='/api/changes'){ const since=+u.searchParams.get('since')||0; if(since===ver) return send(res,200,{v:ver,now:Date.now(),inst:INST,build:BUILD,changes:[]}); const ch=[]; if(since<=ver) store.forEach((e,k)=>{ if(e.ver>since&&canRead(k,r,nis)) ch.push({k,val:e.val,ts:e.ts,ver:e.ver}); }); return send(res,200,{v:ver,now:Date.now(),inst:INST,build:BUILD,changes:ch},req); }
    if(u.pathname==='/api/batch'&&req.method==='POST'){ const b=await body(req,r==='teacher'?120e6:4e6); const out={}; let n=0;
      (b.items||[]).forEach(it=>{ if(!it||typeof it.k!=='string'){ return; } const k=it.k, old=store.get(k);
        if(r==='teacher'){ if(k.startsWith('draft:')){ out[k]={s:'rej'}; return; }
          if(it.val&&k.startsWith('exam:')&&!(old&&old.val)) setTimeout(()=>broadcast('Ujian baru dijadwalkan',(it.val.mapel||'')+' — mulai '+new Date(it.val.start+7*3600e3).toISOString().slice(0,16).replace('T',' ')+' WIB','new:'+k),500);
          else if(it.val&&k.startsWith('pub:')&&!(old&&old.val)){ const ex=store.get('exam:'+k.slice(4)); setTimeout(()=>broadcast('Nilai dipublikasikan 🎉',((ex&&ex.val&&ex.val.mapel)||'Ujian')+': skor & review jawaban sudah bisa dilihat.','pub:'+k),500); }
          put(k,it.val===undefined?null:it.val); out[k]={s:'ok'}; n++; return; }
        let m;
        if((m=k.match(/^att:([^:]+):(.+)$/))){ const w=studentAtt(m,nis,it.val,old); if(w.bad){ out[k]={s:'rej',why:w.bad}; return; }
          if(w.keep){ out[k]={s:'ok',cur:ent(k)}; return; } if(w.rej){ out[k]={s:'rej',cur:ent(k)}; return; }
          const ts=put(k,w.val); if(w.val.submitted) flushSoon(); out[k]=w.changed?{s:'ok',cur:{val:w.val,ts,ver}}:{s:'ok'}; n++; return; }
        if((m=k.match(/^avp?:(.+)$/))&&m[1]===nis&&JSON.stringify(it.val||'').length<400e3){ put(k,it.val); out[k]={s:'ok'}; n++; return; }
        if((m=k.match(/^elg:(sp|g):(.+)$/))&&nis&&m[2]===nis&&typeof it.val==='object'&&JSON.stringify(it.val||'').length<1.8e6){ put(k,it.val); out[k]={s:'ok'}; n++; return; }
        out[k]={s:'rej',why:'forbidden'}; });
      return send(res,200,{ok:true,n,v:ver,now:Date.now(),inst:INST,build:BUILD,res:out}); }
    if(u.pathname==='/api/hb'&&req.method==='POST'){ if(r!=='student'||!nis) return send(res,200,{now:Date.now(),inst:INST,build:BUILD}); const b=await body(req,2048); const id=String(b.id||'').slice(0,60); if(!id) return send(res,400,{error:'x'});
      const k=id+':'+nis, o=live.get(k)||{}; live.set(k,{t:Date.now(),cur:+b.cur||0,n:+b.n||0,viol:+b.viol||0,rev:+b.rev||0,st:+b.st||o.st||0,blk:b.blk?1:0,ua:String(b.ua||o.ua||'').slice(0,40),first:o.first||Date.now()});
      const a=store.get('att:'+k), c=store.get('ctl:'+k); return send(res,200,{now:Date.now(),inst:INST,build:BUILD,ctl:c&&c.val?c.val:null,ctlTs:c?c.ts:0,ar:a&&a.val?(a.val.rev||0):-1,sub:!!(a&&a.val&&a.val.submitted)}); }
    if(u.pathname==='/api/live'){ if(r!=='teacher') return send(res,403,{error:'x'}); const id=String(u.searchParams.get('id')||''); const rows={};
      live.forEach((v,k)=>{ if(k.startsWith(id+':')){ const nn=k.slice(id.length+1); rows[nn]={hb:v.t,cur:v.cur,n:v.n,viol:v.viol,rev:v.rev,st:v.st,blk:v.blk,ua:v.ua}; } });
      store.forEach((e,k)=>{ if(!e.val||!k.startsWith('att:'+id+':')) return; const nn=k.slice(5+id.length), a=e.val, o=rows[nn]||(rows[nn]={hb:0}); o.att={sub:!!a.submitted,forced:!!a.forced,blk:!!a.blocked,viol:a.viol||0,na:Object.keys(a.answers||{}).length,dl:a.deadline||0,rev:a.rev||0,sa:a.startedAt||0,at:a.submittedAt||0,rs:a.reason||'',cur:a.cur||0,ts:e.ts,uv:a.uv||0}; });
      return send(res,200,{now:Date.now(),inst:INST,rows}); }
    if(u.pathname==='/api/receipt'){ const id=String(u.searchParams.get('id')||''), nn=r==='teacher'?String(u.searchParams.get('nis')||nis):nis; if(!nn) return send(res,200,{found:false}); return send(res,200,{...rcpt('att:'+id+':'+nn),now:Date.now()}); }
    if(u.pathname==='/api/audit'){ if(r!=='teacher') return send(res,403,{error:'x'}); const id=String(u.searchParams.get('id')||''); const rows={}; store.forEach((e,k)=>{ if(e.val&&k.startsWith('att:'+id+':')) rows[k.slice(5+id.length)]=rcpt(k); }); return send(res,200,{now:Date.now(),rows}); }
    if(u.pathname==='/api/ctl'&&req.method==='POST'){ if(r!=='teacher') return send(res,403,{error:'Sesi guru tidak valid. Masuk ulang.'}); const b=await body(req,4096); const id=String(b.id||''), nn=String(b.nis||''), op=String(b.op||'');
      const ex=store.get('exam:'+id); if(!ex||!ex.val||!nn) return send(res,404,{error:'Ujian/siswa tidak ditemukan'});
      const ck='ctl:'+id+':'+nn, ak='att:'+id+':'+nn, t=Date.now(); const c={...((store.get(ck)||{}).val||{}),v2:true}; const a0=(store.get(ak)||{}).val||null; let a=a0?{...a0}:null, ach=false;
      if(op==='unblock'){ c.uv=(c.uv||0)+1; c.unblockAt=t; if(a){ a.blocked=false; a.viol=0; a.uv=c.uv; ach=true; } }
      else if(op==='time'){ c.extraMs=(c.extraMs||0)+(Math.max(1,Math.min(120,+b.min||5))*60000); }
      else if(op==='force'){ c.fv=(c.fv||0)+1; c.forceAt=t; if(a){ a.fv=c.fv; if(!a.submitted){ a.submitted=true; a.submittedAt=t; a.forced=true; a.reason='Dikumpulkan oleh guru'; } ach=true; } }
      else if(op==='reset'){ c.rv=(c.rv||0)+1; c.resetAt=t; c.mk={until:Math.max(t+((ex.val.duration)||60)*60000+60000,(c.mk&&c.mk.until)||0)}; c.extraMs=0; if(a0){ a=null; ach=true; } live.delete(id+':'+nn); if(a0) put('arc:att:'+id+':'+nn+':'+t,a0); }
      else if(op==='makeup'){ const m=Math.max(5,Math.min(600,+b.min||30)); c.mk={until:t+m*60000}; if(a){ c.ov=(c.ov||0)+1; c.ovMs=m*60000; c.extraMs=0; a={...a,submitted:false,forced:false,reason:'',blocked:false,ov:c.ov,reopened:(a.reopened||0)+1,deadline:t+m*60000,fv:Math.max(a.fv||0,c.fv||0),rev:(a.rev||0)+1}; delete a.submittedAt; ach=true; } }
      else return send(res,400,{error:'op?'});
      put(ck,c); if(ach) put(ak,a);
      return send(res,200,{ok:true,ctl:ent(ck),att:ent(ak),now:t}); }
    if(u.pathname==='/api/push/key') return send(res,200,{key:vapid.pub});
    if(u.pathname==='/api/notice') return send(res,200,notice);
    if(u.pathname==='/api/push/sub'&&req.method==='POST'){ const b=await body(req,8192); if(!b||!b.endpoint||!/^https:\/\//.test(b.endpoint)) return send(res,400,{error:'x'}); const id=crypto.createHash('sha1').update(b.endpoint).digest('hex').slice(0,16); if(Object.keys(pushSubs).length<5000){ pushSubs[id]={endpoint:b.endpoint,nis:nis||'',t:Date.now()}; dirty=true; } return send(res,200,{ok:true}); }
    if(u.pathname==='/api/unlock'&&req.method==='POST'){
      const b=await body(req,4096), key='ul:'+nis+':'+ip; if(blocked(key)) return send(res,429,{error:'Terlalu banyak kode salah. Tunggu 5 menit.'});
      const ex=store.get('exam:'+b.id), cf=store.get('cfg:'+b.id), qs=store.get('qs:'+b.id);
      if(!ex||!ex.val||!cf||!qs) return send(res,404,{error:'Ujian tidak ditemukan'});
      if(String(b.code||'').trim().toUpperCase()!==String(cf.val.code).toUpperCase()){ fail(key,10,10*60e3,5*60e3); return send(res,403,{error:'Kode salah'}); }
      const t=Date.now(), ct=store.get('ctl:'+b.id+':'+nis), mk=(ct&&ct.val&&ct.val.mk&&ct.val.mk.until)||0, at=store.get('att:'+b.id+':'+nis), live=at&&at.val&&!at.val.submitted&&((at.val.deadline||0)+((ct&&ct.val&&ct.val.extraMs)||0))>t; if(t<ex.val.start-2000||(t>=Math.max(ex.val.end,mk)&&!live)) return send(res,403,{error:'Di luar jadwal ujian'});
      if(!unlocked.has(nis)) unlocked.set(nis,new Set()); unlocked.get(nis).add(b.id); dirty=true; return send(res,200,{qs:qs.val});
    }
    if(['/manifest.webmanifest','/icon-192.png','/icon-512.png','/icon-180.png','/icon-maskable-512.png','/sw.js','/apple-touch-icon.png','/favicon.ico'].includes(u.pathname)){ const alias={'/apple-touch-icon.png':'icon-180.png','/favicon.ico':'icon-192.png'}; const f=path.join(__dirname,alias[u.pathname]||u.pathname.slice(1)); return fs.readFile(f,(e,d)=>{ if(e){ res.writeHead(404,HEAD); return res.end(); } const sw=u.pathname==='/sw.js'; res.writeHead(200,{...HEAD,'Cache-Control':sw?'no-cache':'public, max-age=86400','Content-Type':sw?'application/javascript; charset=utf-8':(/\.(png|ico)$/.test(u.pathname)?'image/png':'application/manifest+json'),...(sw?{'Service-Worker-Allowed':'/'}:{})}); res.end(d); }); }
    if(u.pathname==='/'||u.pathname==='/index.html'){ return page((e,c)=>{ if(e){ res.writeHead(500,HEAD); return res.end('ExcelNation-CBT-Edu.html tidak ditemukan di folder server.'); } const gz=/\bgzip\b/.test(req.headers['accept-encoding']||''); res.writeHead(200,{...HEAD,'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',Vary:'Accept-Encoding',...(gz?{'Content-Encoding':'gzip'}:{})}); res.end(gz?c.gz:c.raw); }); }
    res.writeHead(404,HEAD); res.end('Not found');
  }catch(e){ if(e&&e.message==='413'){ res.writeHead(413,HEAD); return res.end('Terlalu besar'); } if(e&&e.message==='abort') return; console.error(e); try{ res.writeHead(500,HEAD); res.end('error'); }catch(_){} }
}).listen(PORT,HOST,()=>{
  console.log('\n  ExcelNation CBT Edu — server berjalan\n');
  console.log(`  Data disimpan di: ${DATA}`);
  Object.values(os.networkInterfaces()).flat().filter(i=>i&&i.family==='IPv4'&&!i.internal).forEach(i=>console.log(`  Jaringan lokal:  http://${i.address}:${PORT}/`));
  console.log(`  Di komputer ini: http://localhost:${PORT}/\n`);
});
