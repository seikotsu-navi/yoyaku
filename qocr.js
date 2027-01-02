/* 受給資格（保険証の登録）の読み取り  qocr.js  v1.0（2027-01-02）
   評価ナビ（hyoka.html）と同じ読み取り。患者カード（kanja.html）の「＋ 資格を確認した」で使う。
   ・読み取りは端末の中だけ（tesseract.js。最初の1回だけ部品をダウンロード。写真はどこにも送らない・保存しない）
   ・印刷・画面の文字だけ読む。保険者番号・公費負担者番号・受給者番号は最後の1けた（検証番号）で読み違いを確かめる
   使い方：QOCRLIB.read(file, "ins" か "kohi") → { o:{欄:値}, chk:true/false/null, img:"data:…" } */
(function(){
const esc=t=>String(t==null?"":t).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function qocrCheck(n){ n=String(n||""); if(!/^\d{6,8}$/.test(n)) return null; const d=n.slice(0,-1).split("").map(Number).reverse(); let sum=0; d.forEach((x,i)=>{ const v=x*(i%2===0?2:1); sum+=Math.floor(v/10)+v%10; }); return (10-sum%10)%10===+n.slice(-1); }
function qocrKind(n){ n=String(n||""); if(/^\d{6}$/.test(n)) return "国民健康保険"; if(!/^\d{8}$/.test(n)) return ""; const h=n.slice(0,2);
  return h==="01"?"協会けんぽ":h==="02"?"船員保険":h==="06"?"健康保険組合":/^3[1-4]$/.test(h)?"共済組合":h==="39"?"後期高齢者医療":""; }
const qDig=x=>String(x||"").replace(/[OoＯ〇口]/g,"0").replace(/[Il|ｌ｜]/g,"1").replace(/[^0-9]/g,"");
const QD="[0-9OoIl〇口]", QSEP="[|｜)）(（:：\\[\\]]*";
function qDate(t){ const m=String(t||"").match(/(令和|平成|昭和|R|H|S)?(\d{1,4})年(\d{1,2})月(\d{1,2})日/); if(!m) return ""; let y=+m[2]; const e=m[1]||""; if(/令和|R/.test(e)) y+=2018; else if(/平成|H/.test(e)) y+=1988; else if(/昭和|S/.test(e)) y+=1925; if(y<1900||y>2100) return ""; return `${y}/${String(+m[3]).padStart(2,"0")}/${String(+m[4]).padStart(2,"0")}`; }
function qocrParse(raw,mode){
  const lines=String(raw||"").normalize("NFKC").split(/\n/).map(l=>l.replace(/\s+/g,"")).filter(Boolean), J=lines.join("\n"), o={};
  const num=(lab,n)=>{ const m=J.match(new RegExp("(?:"+lab+")"+QSEP+"("+QD+(n||"+")+")")); return m?qDig(m[1]):""; };
  const day=lab=>{ const m=J.match(new RegExp("(?:"+lab+")"+QSEP+"((?:令和|平成|昭和)?\\d{1,4}年\\d{1,2}月\\d{1,2}日)")); return m?qDate(m[1]):""; };
  /* 公費（医療費の助成）：受給者証・資格確認の画面の公費の欄 */
  let v=num("公費負担者番号|負担者番号","{8}"); if(v) o["公費負担者番号"]=v;
  v=num("公費受給者番号|受給者番号","{7}"); if(v) o["公費の受給者番号"]=v;
  v=day("有効期限|有効期間|有効終了日"); if(v) o["有効期限"]=v;
  if(mode==="kohi"){ const k=J.match(/子ども|子供|こども|乳幼児|小児/)?"子ども医療":J.match(/ひとり親|母子|父子/)?"ひとり親家庭等医療":J.match(/重度|障がい|障害/)?"重度障がい者医療":J.match(/生活保護|医療扶助|医療券/)?"生活保護（医療扶助）":""; if(k) o["_助成の種類"]=k; if(/^12/.test(o["公費負担者番号"]||"")) o["_助成の種類"]="生活保護（医療扶助）"; return o; }
  v=num("保険者番号","{6,8}"); if(v) o["保険者番号"]=v;
  if(!o["保険者番号"]){ const c=(J.match(/\d{8}|\d{6}/g)||[]).find(x=>qocrCheck(x)&&qocrKind(x)); if(c) o["保険者番号"]=c; }
  let m=J.match(new RegExp("記号[・･/]?番号"+QSEP+"([^\\n]+?)[・･/\\-]("+QD+"+)")); if(m){ o["記号"]=m[1].replace(/[:：]/g,""); o["番号"]=qDig(m[2]); }
  if(!o["記号"]){ m=J.match(/記号[:：]?([^\n]+?)(?=番号|\n|$)/); if(m&&m[1]&&!/^[|｜:：]*$/.test(m[1])) o["記号"]=m[1].replace(/[:：()（）|｜]/g,"").slice(0,20); }
  if(!o["番号"]){ m=J.match(new RegExp("(?<!保険者|負担者|受給者|照会|記号・|記号)番号"+QSEP+"("+QD+"{1,12})")); if(m) o["番号"]=qDig(m[1]); }
  v=num("枝番","{2}"); if(v) o["枝番"]=v;
  m=J.match(/(?:割合|負担)[^0-9\n]{0,8}([123])割/)||J.match(/([123])割/); if(m) o["負担割合"]=m[1]+"割";
  v=day("資格取得年月日|資格取得日|資格取得"); if(v) o["資格取得日"]=v;
  v=day("生年月日"); if(v) o._birth=v;
  const nl=lines.find(l=>/^氏名/.test(l)); if(nl) o._nameLine=nl;
  m=J.match(/(?:本人|家族)の別[:：|｜]?(本人|家族)/); if(m) o["続柄"]=m[1]; else if(/被扶養者/.test(J)) o["続柄"]="家族";
  const k=qocrKind(o["保険者番号"]); if(k) o["保険の種類"]=/国民健康保険組合/.test(J)&&k==="国民健康保険"?"国民健康保険組合":k;
  else if(/国民健康保険組合/.test(J)) o["保険の種類"]="国民健康保険組合"; else if(/健康保険組合/.test(J)) o["保険の種類"]="健康保険組合"; else if(/全国健康保険協会|協会けんぽ/.test(J)) o["保険の種類"]="協会けんぽ"; else if(/共済組合/.test(J)) o["保険の種類"]="共済組合"; else if(/後期高齢者/.test(J)) o["保険の種類"]="後期高齢者医療";
  o["確認のしかた"]=/資格情報のお知らせ/.test(J)?"資格情報のお知らせ":/資格確認書/.test(J)?"資格確認書":/オンライン|資格確認結果|照会/.test(J)?"マイナ保険証（オンライン資格確認）":undefined;
  if(!o["確認のしかた"]) delete o["確認のしかた"];
  ["記号","番号"].forEach(f=>{ if(o[f]==="") delete o[f]; });
  return o;
}
/* 負担割合を年齢から（健康保険法・国民健康保険法の一部負担金）：小学校に入る前は2割、入ったあと〜69歳は3割。70歳以上は所得で変わるので入れない */
function qocrAgeRate(birth){ const m=String(birth||"").match(/^(\d{4})-(\d{2})-(\d{2})/); if(!m) return ""; const t=new Date(), y=+m[1], md=m[2]+"-"+m[3];
  const entry=new Date((y+6+(md>"04-01"?1:0))+"-04-01T00:00:00"); if(t<entry) return "2割";
  let age=t.getFullYear()-y; if((t.getMonth()+1+"").padStart(2,"0")+"-"+(t.getDate()+"").padStart(2,"0")<md) age--; return age<70?"3割":""; }
function qocrLib(){ if(window.Tesseract) return Promise.resolve(window.Tesseract);
  return new Promise((ok,ng)=>{ const sc=document.createElement("script"); sc.src="https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js"; sc.onload=()=>ok(window.Tesseract); sc.onerror=()=>ng(new Error("lib")); document.head.appendChild(sc); }); }
let QWORKER=null;
async function qocrWorker(){ if(QWORKER) return QWORKER; const T=await qocrLib(); QWORKER=await T.createWorker("jpn",1,{logger:m=>{ if(m.status==="recognizing text"){ const t=`読み取り中… ${Math.round(m.progress*100)}%`; if(window.QOCR) window.QOCR.msg=t; const el=document.querySelector("[data-qocrmsg]"); if(el) el.textContent=t; } }}); return QWORKER; }
function qocrPrep(file){ return new Promise((ok,ng)=>{ const url=URL.createObjectURL(file), im=new Image(); im.onload=()=>{ URL.revokeObjectURL(url);
    const k=Math.min(1,2400/Math.max(im.naturalWidth,im.naturalHeight)), up=Math.max(k,Math.min(2,1600/Math.max(im.naturalWidth,im.naturalHeight)));
    const w=Math.round(im.naturalWidth*up), h=Math.round(im.naturalHeight*up), c=document.createElement("canvas"); c.width=w; c.height=h; const x=c.getContext("2d"); x.drawImage(im,0,0,w,h);
    const d=x.getImageData(0,0,w,h), a=d.data; let lo=255,hi=0; const g=new Uint8Array(w*h);
    for(let i=0,j=0;i<a.length;i+=4,j++){ const v=(a[i]*.299+a[i+1]*.587+a[i+2]*.114)|0; g[j]=v; }
    const hist=new Uint32Array(256); g.forEach(v=>hist[v]++); let acc=0; for(let v=0;v<256;v++){ acc+=hist[v]; if(acc>g.length*.02){ lo=v; break; } } acc=0; for(let v=255;v>=0;v--){ acc+=hist[v]; if(acc>g.length*.02){ hi=v; break; } }
    const sc=255/Math.max(1,hi-lo); for(let i=0,j=0;i<a.length;i+=4,j++){ const v=Math.max(0,Math.min(255,(g[j]-lo)*sc)); a[i]=a[i+1]=a[i+2]=v; }
    x.putImageData(d,0,0);
    const t=document.createElement("canvas"), tk=Math.min(1,900/Math.max(w,h)); t.width=w*tk; t.height=h*tk; t.getContext("2d").drawImage(im,0,0,t.width,t.height);
    ok({c,thumb:t.toDataURL("image/jpeg",.7)}); }; im.onerror=()=>ng(new Error("img")); im.src=url; }); }
function qocrRot(c,deg){ const r=document.createElement("canvas"), s90=deg%180!==0; r.width=s90?c.height:c.width; r.height=s90?c.width:c.height; const x=r.getContext("2d"); x.translate(r.width/2,r.height/2); x.rotate(deg*Math.PI/180); x.drawImage(c,-c.width/2,-c.height/2); return r; }

async function read(file,mode){
  mode=mode==="kohi"?"kohi":"ins";
  const {c,thumb}=await qocrPrep(file), w=await qocrWorker(), key=mode==="kohi"?"公費負担者番号":"保険者番号"; let best=null;
  for(const deg of [0,90,270,180]){ const cv=deg?qocrRot(c,deg):c; const r=await w.recognize(cv); const o=qocrParse(r.data.text,mode), n=Object.keys(o).length+(o[key]?3:0)+(qocrCheck(o[key])?3:0);
    if(!best||n>best.n) best={o,n}; if(o[key]&&qocrCheck(o[key])) break; }
  const o=best?best.o:{};
  return { o, chk:o[key]?qocrCheck(o[key]):null, img:thumb };
}
window.QOCRLIB={ read, parse:qocrParse, check:qocrCheck, kind:qocrKind, ageRate:qocrAgeRate, date:qDate };
})();
