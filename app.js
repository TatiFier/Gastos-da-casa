{
const CATS=["Moradia","Escola","Carro","Mercado","iFood","Alimentação","Farmácia","Saúde","Lazer","Compras","Contas","Transporte","Agência (clientes)","Outros"];
const REGRAS=[[/IFD\*|ifood/i,"iFood"],[/savegnago|examine|enxuto|covabra|a[cç]ougue da fam[ií]lia|horticenter/i,"Mercado"],[/farm[aá]cia|farmazul|drogaria|drogasil|droga ?raia/i,"Farmácia"]];
// Cada categoria tem um desenho e uma cor preferida no gráfico (1 a 8, em style.css).
const DESENHO={"Moradia":["🏠",1],"Escola":["🎒",4],"Carro":["🚗",3],"Mercado":["🛒",7],"iFood":["🍔",6],"Alimentação":["🍽️",8],"Farmácia":["💊",5],"Saúde":["🩺",6],"Lazer":["🎉",4],"Compras":["🛍️",2],"Contas":["🧾",8],"Transporte":["🚌",3],"Agência (clientes)":["✈️",5],"Outros":["📦",7]};
const regra=t=>{for(const[re,c]of REGRAS)if(re.test(t||""))return c;return null};
// Compras de farmácia antigas estavam em "Saúde": aparecem em "Farmácia" sem alterar o que foi salvo.
const arrumaCat=(x,t)=>{if(x.cat==="Saúde"&&x.tipo!=="entrada"&&regra(t)==="Farmácia")x.cat="Farmácia";return x};
const FONTES=["Salário","Comissão agência","Pix recebido","Reembolso","Outros"];
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const brl=n=>(+n||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const num=s=>{s=String(s).trim().replace(/[^\d,.-]/g,"");if(s.includes(","))s=s.replace(/\./g,"").replace(",",".");return Math.round(parseFloat(s)*100)/100};
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const ym=d=>d.slice(0,7);
const addM=(m,k)=>{let[y,mo]=m.split("-").map(Number);mo+=k;y+=Math.floor((mo-1)/12);mo=((mo-1)%12+12)%12+1;return y+"-"+String(mo).padStart(2,"0")};
const diffM=(a,b)=>{const[ya,ma]=a.split("-").map(Number),[yb,mb]=b.split("-").map(Number);return (yb-ya)*12+(mb-ma)};
const nomeMes=m=>{const[y,mo]=m.split("-").map(Number);return new Date(y,mo-1,1).toLocaleDateString("pt-BR",{month:"long",year:"numeric"})};
const ls={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};

const openCats=new Set();
let mes=ym(today()),db=null,fixos=[],parcs=[],lancs=[],pagos={},efs=[],lim={},unsubL=null,unsubP=null;
const st=t=>$("status").textContent=t;

const opts=a=>a.map(c=>`<option>${c}</option>`).join("");
for(const id of["lCat","fCat","pCat","limCat"])$(id).innerHTML=opts(CATS);
$("eFonte").innerHTML=opts(FONTES);
$("lTipo").addEventListener("change",()=>{const e=$("lTipo").value==="entrada";$("lCat").innerHTML=opts(e?FONTES:CATS);$("lCat").value=e?"Pix recebido":"Outros";$("lMeio").value="Pix"});
$("fCat").value="Moradia";$("lData").value=today();$("pIni").value=mes;$("lCat").value="Outros";
$("quem").value=ls.get("quem")||"";
$("quem").addEventListener("change",e=>ls.set("quem",e.target.value.trim()));

document.querySelectorAll("nav button").forEach(b=>b.addEventListener("click",()=>{
  document.querySelectorAll("nav button").forEach(x=>x.setAttribute("aria-selected",x===b));
  document.querySelectorAll("section").forEach(s=>s.hidden=s.id!=="t-"+b.dataset.tab);
}));

function parcInfo(p){const k=diffM(p.inicio,mes);return k>=0&&k<p.qtd?k+1:0}

// Divide o gasto do mês em fatias. Até 8 categorias aparecem todas; acima disso, as menores
// dividem a fatia cinza "Demais" no desenho, mas a lista mostra todas.
function fatiasDoMes(tot){
  const arr=Object.entries(tot).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);
  const soma=arr.reduce((a,[,v])=>a+v,0),vis=arr.length>8?arr.slice(0,7):arr,resto=arr.slice(vis.length);
  const usadas=new Set();
  const fs=vis.map(([c,v])=>{let k=DESENHO[c]?.[1]||1;while(usadas.has(k))k=k%8+1;usadas.add(k);return{nome:c,valor:v,cor:k,des:DESENHO[c]?.[0]||"📦",cat:c}});
  if(resto.length)fs.push({nome:"Demais",valor:resto.reduce((a,[,v])=>a+v,0),cor:0,des:"➕",cat:""});
  const lista=[...fs.filter(f=>f.cor),...resto.map(([c,v])=>({nome:c,valor:v,cor:0,des:DESENHO[c]?.[0]||"📦",cat:c}))];
  const comFrac=l=>l.map(f=>({...f,frac:f.valor/soma}));
  return{fs:comFrac(fs),lista:comFrac(lista)};
}
const pct=x=>x<.01?"<1%":Math.round(x*100)+"%";
function desenhaPizza(tot){
  const{fs,lista}=fatiasDoMes(tot),pt=(a,r)=>(Math.sin(a)*r).toFixed(2)+" "+(-Math.cos(a)*r).toFixed(2);
  let a=0,formas="",textos="";
  for(const f of fs){
    const b=a+f.frac*2*Math.PI,m=(a+b)/2,x=Math.sin(m)*66,y=-Math.cos(m)*66;
    const attr=`class="f" data-cat="${esc(f.cat)}" style="fill:var(--s${f.cor})"`,dica=`<title>${esc(f.nome)}: ${pct(f.frac)} (${brl(f.valor)})</title>`;
    formas+=fs.length===1?`<circle r="98" ${attr}>${dica}</circle>`:`<path d="M0 0L${pt(a,98)}A98 98 0 ${b-a>Math.PI?1:0} 1 ${pt(b,98)}Z" ${attr}>${dica}</path>`;
    if(f.frac>=.07)textos+=`<text class="e" x="${x.toFixed(1)}" y="${(y-1).toFixed(1)}">${f.des}</text><text x="${x.toFixed(1)}" y="${(y+13).toFixed(1)}" style="fill:var(--t${f.cor})">${pct(f.frac)}</text>`;
    a=b;
  }
  $("pizza").innerHTML=formas+textos;
  $("fatias").innerHTML=lista.map(f=>`<li><button type="button" data-cat="${esc(f.cat)}"><i class="cor" style="background:var(--s${f.cor})"></i><span class="n">${f.des} ${esc(f.nome)}</span><span class="r">${brl(f.valor)}</span><b>${pct(f.frac)}</b></button></li>`).join("");
  document.querySelector(".pizzaCorpo").hidden=!fs.length;$("pizzaVazia").hidden=!!fs.length;
}
// Tocar numa fatia ou na lista abre a aba "Por categoria" com as compras dela.
$("pizzaBox").addEventListener("click",e=>{
  const b=e.target.closest("[data-cat]");if(!b)return;
  const c=b.dataset.cat;if(c)openCats.add(c);
  document.querySelector('nav button[data-tab="cat"]').click();render();
  const alvo=c&&[...document.querySelectorAll("#catBox details")].find(d=>d.dataset.cat===c);
  (alvo||$("t-cat")).scrollIntoView({behavior:"smooth",block:"start"});
});

function render(){
  $("mesNome").textContent=nomeMes(mes);
  const atual=ym(today());
  $("hoje").hidden=mes===atual;$("hoje").textContent="↩ Voltar para "+nomeMes(atual);
  const fixAtivos=fixos;
  const tFix=fixAtivos.reduce((a,f)=>a+(+f.valor||0),0);
  const parMes=parcs.filter(parcInfo);
  const tPar=parMes.reduce((a,p)=>a+(+p.valor||0),0);
  const sai=lancs.filter(l=>l.tipo!=="entrada"),ent=lancs.filter(l=>l.tipo==="entrada"&&!l.pendente),pend=lancs.filter(l=>l.tipo==="entrada"&&l.pendente);
  const tPend=pend.reduce((a,l)=>a+(+l.valor||0),0);
  let tSai=sai.reduce((a,l)=>a+(+l.valor||0),0),tEnt=ent.reduce((a,l)=>a+(+l.valor||0),0);
  const tEf=efs.reduce((a,f)=>a+(+f.valor||0),0);tEnt+=tEf;
  $("kFix").textContent=brl(tFix);$("kPar").textContent=brl(tPar);$("kSai").textContent=brl(tSai);$("kEnt").textContent=brl(tEnt);
  $("saldo").textContent=brl(tEnt-tFix-tPar-tSai);

  const L=[...lancs].sort((a,b)=>(b.data||"").localeCompare(a.data||"")||(b.criado||0)-(a.criado||0));
  $("lancList").innerHTML=L.length?L.map(l=>`<li><div class="t">${esc(l.desc)}<small>${esc((l.data||"").split("-").reverse().join("/"))} · ${esc(l.meio)} · ${esc(l.cat)}${l.quem?" · "+esc(l.quem):""}${l.pendente?" · a receber":""}</small></div><span class="v ${l.tipo==="entrada"&&!l.pendente?"in":""}">${l.tipo==="entrada"?"+":"−"} ${brl(l.valor)}</span><button class="x" data-del="lanc/${esc(l.id)}" aria-label="Apagar">×</button></li>`).join(""):`<li class="empty">Nenhum lançamento neste mês.</li>`;

  const F=[...fixos].sort((a,b)=>(a.dia||0)-(b.dia||0));
  $("fixList").innerHTML=F.length?F.map(f=>{const pg=!!pagos[f.id];return `<li class="${pg?"pago":""}"><input type="checkbox" class="chk" data-pago="${esc(f.id)}" ${pg?"checked":""} aria-label="Pago"><div class="t">${esc(f.nome)}<small>vence dia ${esc(f.dia)} · ${esc(f.cat)}</small></div><span class="v">${brl(f.valor)}</span><button class="x" data-del="fixos/${esc(f.id)}" aria-label="Apagar">×</button></li>`}).join(""):`<li class="empty">Cadastre aluguel, escola, carro e outros gastos que se repetem todo mês.</li>`;

  // Só as compras com parcela no mês aberto; quitadas e futuras ficam guardadas e aparecem nos meses delas.
  const P=[...parMes].sort((a,b)=>parcInfo(b)-parcInfo(a)||a.nome.localeCompare(b.nome));
  $("parList").innerHTML=P.length?P.map(p=>{const n=parcInfo(p),fim=addM(p.inicio,p.qtd-1);return `<li><div class="t">${esc(p.nome)}<small>parcela ${n} de ${p.qtd} · termina em ${esc(nomeMes(fim))} · falta ${brl((p.qtd-n)*p.valor)}</small><div class="bar"><i style="width:${(n/p.qtd*100).toFixed(0)}%"></i></div></div><span class="v">${brl(p.valor)}</span><button class="x" data-del="parcelados/${esc(p.id)}" aria-label="Apagar">×</button></li>`}).join(""):`<li class="empty">Nenhuma parcela neste mês.</li>`;

  const gasto=tFix+tPar+tSai,mx2=Math.max(tEnt,gasto,1);
  $("cmpTit").textContent="Entradas x gastos em "+nomeMes(mes);
  $("cEnt").textContent=brl(tEnt);$("cSai").textContent=brl(gasto);
  $("cEntB").style.width=(tEnt/mx2*100).toFixed(1)+"%";$("cSaiB").style.width=(gasto/mx2*100).toFixed(1)+"%";
  $("cMsg").textContent=!tEnt&&!gasto?"Ainda não há valores neste mês.":tEnt>=gasto?`Sobrou ${brl(tEnt-gasto)} (${tEnt?Math.round((tEnt-gasto)/tEnt*100):0}% do que entrou).`:`Os gastos passaram as entradas em ${brl(gasto-tEnt)}.`;
  if(tPend)$("cMsg").textContent+=` Ainda faltam receber ${brl(tPend)}. Quando entrar, o saldo fica em ${brl(tEnt+tPend-gasto)}.`;
  $("pendBox").hidden=!pend.length;
  $("pendList").innerHTML=pend.map(l=>`<li><div class="t">${esc(l.desc)}<small>${esc(l.cat)}</small></div><span class="v">${brl(l.valor)}</span><button class="s" data-recebi="${esc(l.id)}">Recebi</button></li>`).join("");
  const E=[...efs.map(f=>({desc:f.nome,valor:f.valor,sub:"fixa · dia "+f.dia+" · "+f.fonte,fixa:1})),...ent.sort((a,b)=>(b.data||"").localeCompare(a.data||"")).map(l=>({desc:l.desc,valor:l.valor,sub:(l.data||"").split("-").reverse().join("/")+" · "+(l.cat||"")+(l.quem?" · "+l.quem:"")}))];
  const porF={};efs.forEach(f=>porF[f.fonte]=(porF[f.fonte]||0)+(+f.valor||0));ent.forEach(l=>porF[l.cat]=(porF[l.cat]||0)+(+l.valor||0));
  $("entList").innerHTML=E.length?Object.entries(porF).sort((a,b)=>b[1]-a[1]).map(([f,v])=>`<li><div class="t"><b>${esc(f)}</b></div><span class="v in">${brl(v)}</span></li>`).join("")+E.map(x=>`<li><div class="t">${esc(x.desc)}<small>${esc(x.sub)}</small></div><span class="v in">+ ${brl(x.valor)}</span></li>`).join(""):`<li class="empty">Nenhuma entrada neste mês. Use o formulário de Lançamentos com o tipo "Dinheiro recebido" ou cadastre uma entrada fixa abaixo.</li>`;
  $("efList").innerHTML=efs.length?[...efs].sort((a,b)=>a.dia-b.dia).map(f=>`<li><div class="t">${esc(f.nome)}<small>dia ${esc(f.dia)} · ${esc(f.fonte)}</small></div><span class="v in">${brl(f.valor)}</span><button class="x" data-del="entfixas/${esc(f.id)}" aria-label="Apagar">×</button></li>`).join(""):`<li class="empty">Nenhuma entrada fixa cadastrada.</li>`;

  const tot={},itens={};
  const put=(c,v,t)=>{tot[c]=(tot[c]||0)+(+v||0);(itens[c]=itens[c]||[]).push([t,+v||0])};
  fixos.forEach(f=>put(f.cat,f.valor,f.nome+" (fixo)"));
  parMes.forEach(p=>put(p.cat,p.valor,p.nome+" (parcela "+parcInfo(p)+"/"+p.qtd+")"));
  sai.forEach(l=>put(l.cat,l.valor,(l.data||"").slice(8,10)+"/"+(l.data||"").slice(5,7)+" "+l.desc));
  desenhaPizza(tot);
  Object.keys(lim).forEach(c=>{if(lim[c]>0&&!(c in tot))tot[c]=0});
  const arr=Object.entries(tot).sort((a,b)=>b[1]-a[1]),mx=Math.max(1,...arr.map(([c,v])=>Math.max(v,+lim[c]||0)));
  $("catBox").innerHTML=arr.length?arr.map(([c,v])=>{const L=+lim[c]||0,ov=L&&v>L;const w=L?Math.min(100,v/L*100):v/mx*100;const it=(itens[c]||[]).sort((a,b)=>b[1]-a[1]);return `<details${openCats.has(c)?" open":""} data-cat="${esc(c)}"><summary><div class="lab"><span>${esc(c)} <span class="note">(${it.length})</span></span><b>${brl(v)}${L?` <span class="note">de ${brl(L)}</span>`:""}</b></div><div class="bar"><i class="${ov?"over":""}" style="width:${w.toFixed(1)}%"></i></div>${ov?`<p class="note">Passou ${brl(v-L)} do limite.</p>`:""}</summary><ul class="list">${it.map(([t,x])=>`<li><div class="t">${esc(t)}</div><span class="v">${brl(x)}</span></li>`).join("")}</ul></details>`}).join(""):`<p class="empty">Sem gastos neste mês. Use as setas no topo para ver outros meses.</p>`;
}

$("catBox").addEventListener("toggle",e=>{const d=e.target;if(d.dataset?.cat)d.open?openCats.add(d.dataset.cat):openCats.delete(d.dataset.cat)},true);
function subMes(){
  if(!db)return;
  unsubL?.();unsubP?.();
  unsubL=db.collection("lanc").where("mes","==",mes).onSnapshot(s=>{lancs=s.docs.map(d=>{const x={id:d.id,...d.data()};return arrumaCat(x,x.desc)});render()},e=>st("Erro ao ler lançamentos: "+e.code));
  unsubP=db.collection("pagos").where("mes","==",mes).onSnapshot(s=>{pagos={};s.docs.forEach(d=>{const x=d.data();if(x.pago)pagos[x.fixo]=true});render()},()=>{});
}

$("prev").addEventListener("click",()=>{mes=addM(mes,-1);lancs=[];pagos={};render();subMes()});
$("next").addEventListener("click",()=>{mes=addM(mes,1);lancs=[];pagos={};render();subMes()});
$("hoje").addEventListener("click",()=>{mes=ym(today());lancs=[];pagos={};render();subMes()});

const need=()=>{if(!db){st("Sem conexão com o banco de dados ainda.");return false}return true};
const err=e=>st(e?.code==="permission-denied"?"Este e-mail não tem permissão para salvar. Fale com a Tatiane.":"Não salvou: "+(e?.message||e));

function montaLanc(o){
  const d=o.data||today();
  if(o.tipo!=="entrada"){const c=regra(o.desc)||regra(o.raw);if(c)o.cat=c}
  return {desc:o.desc,valor:o.valor,tipo:o.tipo,data:d,mes:ym(d),meio:o.meio||"Cartão de crédito",cat:o.cat||"Outros",quem:o.quem??(ls.get("quem")||""),origem:o.origem||"manual",criado:Date.now()};
}
async function addLanc(o){await db.collection("lanc").add(montaLanc(o))}

$("fLanc").addEventListener("submit",async e=>{e.preventDefault();if(!need())return;
  const v=num($("lVal").value);if(!(v>0))return st("Valor inválido.");
  try{await addLanc({desc:$("lDesc").value.trim(),valor:v,tipo:$("lTipo").value,data:$("lData").value,meio:$("lMeio").value,cat:$("lCat").value});$("lDesc").value="";$("lVal").value="";st("Lançamento salvo.")}catch(x){err(x)}});

$("fEf").addEventListener("submit",async e=>{e.preventDefault();if(!need())return;
  const v=num($("eVal").value);if(!(v>0))return st("Valor inválido.");
  try{await db.collection("entfixas").add({nome:$("eNome").value.trim(),valor:v,dia:+$("eDia").value,fonte:$("eFonte").value});e.target.reset();st("Entrada fixa salva.")}catch(x){err(x)}});
$("fLim").addEventListener("submit",async e=>{e.preventDefault();if(!need())return;
  const c=$("limCat").value,v=num($("limVal").value||"0");
  try{await db.doc("config/limites").set({...lim,[c]:v>0?v:0});$("limVal").value="";st(v>0?"Limite salvo.":"Limite removido.")}catch(x){err(x)}});
$("fFix").addEventListener("submit",async e=>{e.preventDefault();if(!need())return;
  const v=num($("fVal").value);if(!(v>0))return st("Valor inválido.");
  try{await db.collection("fixos").add({nome:$("fNome").value.trim(),valor:v,dia:+$("fDia").value,cat:$("fCat").value});e.target.reset();$("fCat").value="Moradia";st("Gasto fixo salvo.")}catch(x){err(x)}});

$("fPar").addEventListener("submit",async e=>{e.preventDefault();if(!need())return;
  const v=num($("pVal").value);if(!(v>0))return st("Valor inválido.");
  try{await db.collection("parcelados").add({nome:$("pNome").value.trim(),valor:v,qtd:+$("pQtd").value,inicio:$("pIni").value,cat:$("pCat").value});const ini=$("pIni").value,q=+$("pQtd").value,k=diffM(ini,mes);e.target.reset();$("pIni").value=mes;st(k>=0&&k<q?"Parcelado salvo.":`Parcelado salvo. Ele aparece de ${nomeMes(ini)} a ${nomeMes(addM(ini,q-1))}.`)}catch(x){err(x)}});

document.addEventListener("click",async e=>{
  const d=e.target.closest("[data-del]");if(!d||!need())return;
  const li=d.closest("li");
  if(d.dataset.armed!=="1"){d.dataset.armed="1";d.textContent="Apagar?";d.style.width="auto";setTimeout(()=>{if(d.isConnected){d.dataset.armed="";d.textContent="×";d.style.width=""}},4000);return}
  try{await db.doc(d.dataset.del).delete();st("Apagado.")}catch(x){err(x)}
});
document.addEventListener("click",async e=>{
  const b=e.target.closest("[data-recebi]");if(!b||!need())return;
  const l=lancs.find(x=>x.id===b.dataset.recebi);if(!l)return;
  b.disabled=true;
  try{await db.doc("lanc/"+l.id).update({pendente:false,desc:String(l.desc).replace(/ \(a receber\)$/,"")});st("Entrada confirmada.")}catch(x){b.disabled=false;err(x)}
});
document.addEventListener("change",async e=>{
  const c=e.target.closest("[data-pago]");if(!c||!need())return;
  try{await db.doc("pagos/"+mes+"_"+c.dataset.pago).set({mes,fixo:c.dataset.pago,pago:c.checked})}catch(x){err(x)}
});

/* ---------- Leitura de notificações com a API da Anthropic ---------- */
let chaveIA="";
const MODELO="claude-opus-5-5";
const ESQUEMA={type:"object",additionalProperties:false,required:["ok","desc","valor","tipo","meio","data","cat"],properties:{
  ok:{type:"boolean"},desc:{type:"string"},valor:{type:"number"},
  tipo:{type:"string",enum:["saida","entrada"]},
  meio:{type:"string",enum:["Cartão de crédito","Pix","Débito","Boleto","Dinheiro"]},
  data:{type:"string"},cat:{type:"string",enum:[...new Set([...CATS,...FONTES])]}}};
let sdk=null;
async function lerNotificacao(txt){
  sdk=sdk||(await import("./vendor/anthropic-sdk.js")).default;
  const client=new sdk({apiKey:chaveIA,dangerouslyAllowBrowser:true});
  const msg=await client.messages.create({
    model:MODELO,max_tokens:2000,
    output_config:{effort:"low",format:{type:"json_schema",schema:ESQUEMA}},
    system:`Você lê notificações de bancos e cartões brasileiros (Nubank, Itaú, Bradesco, Inter, C6, Santander, Caixa, InfinitePay, Mercado Pago etc.) e extrai UMA transação.
Hoje é ${today()}. desc: nome curto do estabelecimento ou pessoa. valor: número positivo em reais. tipo: "saida" para compra, pagamento ou Pix/transferência enviada; "entrada" para dinheiro recebido. data: AAAA-MM-DD (hoje se não houver data).
cat: para saída uma de ${JSON.stringify(CATS)}; para entrada uma de ${JSON.stringify(FONTES)}.
Regras fixas: descrição com "IFD*" ou iFood é "iFood"; Savegnago, Examine, Enxuto, Covabra, Açougue da Família e Mercadão Horticenter são "Mercado"; farmácias e drogarias são "Farmácia".
Comissões de agência de turismo ou valores recebidos na conta do Banco Inter da agência são "Comissão agência". Se o texto não for uma transação, ok=false.`,
    messages:[{role:"user",content:`Notificação:\n"""${txt.slice(0,2000)}"""`}]
  });
  if(msg.stop_reason==="refusal")return null;
  const t=msg.content.find(b=>b.type==="text");
  return t?JSON.parse(t.text):null;
}

$("lerBtn").addEventListener("click",async()=>{
  const txt=$("notif").value.trim();if(!txt)return $("lerMsg").textContent="Cole o texto da notificação primeiro.";
  if(!need())return;
  if(!chaveIA){$("lerMsg").textContent="A leitura automática precisa da chave da Anthropic (em Ajustes). Por enquanto, lance pelo formulário abaixo.";return}
  $("lerBtn").disabled=true;$("lerMsg").textContent="Lendo…";
  try{
    const r=await lerNotificacao(txt);
    if(!r||!r.ok||!(+r.valor>0)){$("lerMsg").textContent="Não reconheci uma compra ou Pix nesse texto.";return}
    const cat=(r.tipo==="entrada"?FONTES:CATS).includes(r.cat)?r.cat:"Outros",data=/^\d{4}-\d\d-\d\d$/.test(r.data)?r.data:today();
    await addLanc({desc:String(r.desc||"Lançamento").slice(0,80),valor:Math.round(+r.valor*100)/100,tipo:r.tipo==="entrada"?"entrada":"saida",data,meio:r.meio,cat,raw:txt,origem:"notificacao"});
    $("notif").value="";$("lerMsg").textContent=`Lançado: ${r.tipo==="entrada"?"+":"−"} ${brl(r.valor)} · ${String(r.desc||"").slice(0,40)}`;
    if(ym(data)!==mes){mes=ym(data);subMes()}
  }catch(x){
    const s=x?.status;
    $("lerMsg").textContent=s===401?"A chave da Anthropic não foi aceita. Confira em Ajustes.":s===400&&/credit|billing/i.test(x?.message||"")?"A conta da Anthropic está sem crédito.":s===429||s===529?"O serviço está ocupado. Tente de novo em instantes.":!navigator.onLine?"Sem internet agora. Tente de novo quando conectar.":"Não consegui ler agora. Tente de novo em instantes.";
    console.error(x);
  }
  finally{$("lerBtn").disabled=false}
});

$("chaveSalvar").addEventListener("click",async()=>{if(!need())return;
  const k=$("chave").value.trim();if(!/^sk-ant-/.test(k))return st("A chave deve começar com sk-ant-.");
  try{await db.doc("privado/ia").set({chave:k});$("chave").value="";st("Chave salva. A leitura automática já funciona nos dois celulares.")}catch(x){err(x)}});
$("chaveApagar").addEventListener("click",async()=>{if(!need())return;
  try{await db.doc("privado/ia").delete();st("Chave removida.")}catch(x){err(x)}});

/* ---------- Print de notificação ou de fatura ---------- */
const ESQ_LISTA={type:"object",additionalProperties:false,required:["itens"],properties:{itens:{type:"array",items:{type:"object",additionalProperties:false,
  required:["desc","valor","tipo","meio","data","cat","parcela_atual","parcelas_total"],properties:{
  desc:{type:"string"},valor:{type:"number"},tipo:{type:"string",enum:["saida","entrada"]},
  meio:{type:"string",enum:["Cartão de crédito","Pix","Débito","Boleto","Dinheiro"]},data:{type:"string"},
  cat:{type:"string",enum:[...new Set([...CATS,...FONTES])]},parcela_atual:{type:"integer"},parcelas_total:{type:"integer"}}}}}};
function reduzImagem(f){return new Promise((ok,erro)=>{const img=new Image(),u=URL.createObjectURL(f);
  img.onload=()=>{const M=1600,k=Math.min(1,M/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
    c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL("image/jpeg",.85).split(",")[1])};
  img.onerror=()=>{URL.revokeObjectURL(u);erro(new Error("imagem inválida"))};img.src=u})}
async function lerPrints(fotos){
  sdk=sdk||(await import("./vendor/anthropic-sdk.js")).default;
  const client=new sdk({apiKey:chaveIA,dangerouslyAllowBrowser:true});
  const content=[...fotos.map(b=>({type:"image",source:{type:"base64",media_type:"image/jpeg",data:b}})),{type:"text",text:"Extraia todas as transações destas imagens."}];
  const msg=await client.messages.create({model:MODELO,max_tokens:16000,output_config:{effort:"medium",format:{type:"json_schema",schema:ESQ_LISTA}},
    system:`Você lê prints de notificações, extratos e faturas de bancos e cartões brasileiros e extrai TODAS as transações visíveis, uma por item, sem repetir.
Hoje é ${today()}. desc: nome curto do estabelecimento ou pessoa. valor: número positivo em reais. tipo: "saida" para compra, pagamento ou Pix/transferência enviada; "entrada" para dinheiro recebido ou estorno.
data: AAAA-MM-DD; se a imagem não mostrar o ano, use a data mais recente que não seja no futuro. meio: o meio de pagamento (fatura de cartão = "Cartão de crédito").
Compra parcelada (ex.: "03/10", "parc 3 de 10"): valor = valor de UMA parcela, parcela_atual = 3, parcelas_total = 10. Sem parcelas: parcela_atual = 0 e parcelas_total = 0.
cat: para saída uma de ${JSON.stringify(CATS)}; para entrada uma de ${JSON.stringify(FONTES)}.
Regras fixas: "IFD*" ou iFood é "iFood"; Savegnago, Examine, Enxuto, Covabra, Açougue da Família e Mercadão Horticenter são "Mercado"; farmácias e drogarias são "Farmácia". Comissões de agência de turismo são "Comissão agência".
Ignore totais, limites, saldos, pagamentos da própria fatura e anúncios. Se não houver transações, devolva itens vazio.`,
    messages:[{role:"user",content}]});
  if(msg.stop_reason==="refusal")return [];
  const t=msg.content.find(b=>b.type==="text");return t?(JSON.parse(t.text).itens||[]):[];
}
let revItens=[];
function mostraRevisao(itens){
  revItens=itens.map(r=>{const cat=(r.tipo==="entrada"?FONTES:CATS).includes(r.cat)?r.cat:"Outros",data=/^\d{4}-\d\d-\d\d$/.test(r.data)?r.data:today();
    const parc=r.parcelas_total>1&&r.parcela_atual>=1&&r.parcela_atual<=r.parcelas_total;
    const ini=parc?addM(ym(data),-(r.parcela_atual-1)):null;
    const existe=parc&&parcs.some(p=>Math.abs(p.valor-r.valor)<.01&&+p.qtd===r.parcelas_total);
    const dup=!parc&&lancs.some(l=>l.data===data&&Math.abs(l.valor-r.valor)<.01);
    return {...r,cat,data,parc,ini,valor:Math.round(+r.valor*100)/100,marcado:!existe&&!dup,aviso:existe?"já cadastrado em Parcelados":dup?"parece já lançado":""}}).filter(r=>r.valor>0);
  $("revList").innerHTML=revItens.length?revItens.map((r,i)=>`<li><input type="checkbox" class="chk" data-rev="${i}" ${r.marcado?"checked":""} aria-label="Lançar"><div class="t">${esc(r.desc)}<small>${r.parc?`parcela ${r.parcela_atual}/${r.parcelas_total} · `:""}${esc(r.data.split("-").reverse().join("/"))} · ${esc(r.cat)}${r.aviso?" · "+esc(r.aviso):""}</small></div><span class="v">${r.tipo==="entrada"?"+":"−"} ${brl(r.valor)}</span></li>`).join(""):`<li class="empty">Não encontrei compras nesse print.</li>`;
  $("revOk").hidden=!revItens.length;$("revisao").hidden=false;$("revisao").scrollIntoView({behavior:"smooth",block:"start"});
}
$("revList").addEventListener("change",e=>{const i=e.target.dataset.rev;if(i!=null)revItens[i].marcado=e.target.checked});
$("revCancel").addEventListener("click",()=>{$("revisao").hidden=true;revItens=[];$("lerMsg").textContent=""});
$("revOk").addEventListener("click",async()=>{if(!need())return;const sel=revItens.filter(r=>r.marcado);if(!sel.length)return $("lerMsg").textContent="Nenhum item marcado.";
  $("revOk").disabled=true;
  try{
    const b=db.batch();let nL=0,nP=0;
    for(const r of sel){
      if(r.parc){b.set(db.collection("parcelados").doc(),{nome:String(r.desc).slice(0,80),valor:r.valor,qtd:r.parcelas_total,inicio:r.ini,cat:regra(r.desc)||r.cat});nP++}
      else{b.set(db.collection("lanc").doc(),montaLanc({desc:String(r.desc).slice(0,80),valor:r.valor,tipo:r.tipo==="entrada"?"entrada":"saida",data:r.data,meio:r.meio,cat:r.cat,origem:"print"}));nL++}
    }
    await b.commit();
    $("revisao").hidden=true;revItens=[];
    $("lerMsg").textContent=`Pronto: ${nL} lançamento(s)${nP?` e ${nP} parcelado(s)`:""} adicionados.`;
  }catch(x){err(x)}finally{$("revOk").disabled=false}
});
$("foto").addEventListener("change",async e=>{const fs=[...e.target.files].slice(0,6);e.target.value="";if(!fs.length||!need())return;
  if(!chaveIA){$("lerMsg").textContent="Ler prints precisa da chave da Anthropic (em Ajustes).";return}
  $("lerBtn").disabled=true;$("fotoLbl").style.opacity=.5;$("lerMsg").textContent=fs.length>1?`Lendo ${fs.length} prints… pode levar até um minuto.`:"Lendo o print…";
  try{const imgs=await Promise.all(fs.map(reduzImagem));const itens=await lerPrints(imgs);$("lerMsg").textContent=itens.length?`Encontrei ${itens.length} item(ns).`:"";mostraRevisao(itens)}
  catch(x){console.error(x);const s=x?.status;$("lerMsg").textContent=s===401?"A chave da Anthropic não foi aceita. Confira em Ajustes.":s===429||s===529?"O serviço está ocupado. Tente de novo em instantes.":"Não consegui ler o print agora. Tente de novo."}
  finally{$("lerBtn").disabled=false;$("fotoLbl").style.opacity=""}
});

/* ---------- Compras que chegam pelo Atalhos do iPhone (Apple Pay) ---------- */
// O atalho grava {texto, quem, token} na coleção "fila". Quem abrir o app primeiro transforma em lançamento.
let iaPronto=false,filaDocs=[],filaOcupada=false;
function lerSemIA(txt){
  const m=txt.match(/R\$\s*([\d.]+,\d{2}|[\d.,]+)/)||txt.match(/([\d.]+,\d{2})/);
  const valor=m?num(m[1]):NaN;
  const em=txt.match(/ em (.+?)(?: \(cart[aã]o|$)/i);
  return {ok:valor>0,desc:(em?em[1]:"Compra Apple Pay").trim(),valor,tipo:"saida",meio:"Cartão de crédito",data:today(),cat:"Outros"};
}
async function processaFila(){
  if(filaOcupada||!db||!iaPronto)return;filaOcupada=true;
  try{
    for(const f of filaDocs){
      const x=f.data(),txt=String(x.texto||"").slice(0,2000);
      let r=null;
      if(chaveIA){try{r=await lerNotificacao(txt)}catch(e){console.error(e)}}
      if(!r||!r.ok||!(+r.valor>0))r=lerSemIA(txt);
      const ref=db.collection("fila").doc(f.id),dst=db.collection("lanc").doc("ap-"+f.id);
      await db.runTransaction(async t=>{
        const g=await t.get(ref);if(!g.exists)return;
        if(r.ok&&+r.valor>0){
          const cat=(r.tipo==="entrada"?FONTES:CATS).includes(r.cat)?r.cat:"Outros",data=/^\d{4}-\d\d-\d\d$/.test(r.data)?r.data:today();
          t.set(dst,montaLanc({desc:String(r.desc||"Compra").slice(0,80),valor:Math.round(+r.valor*100)/100,tipo:r.tipo==="entrada"?"entrada":"saida",data,meio:r.meio,cat,raw:txt,origem:"apple pay",quem:String(x.quem||"")}));
        }
        t.delete(ref);
      });
      if(r.ok)st("Compra do Apple Pay lançada: "+brl(r.valor)+" · "+String(r.desc||"").slice(0,30));
    }
  }catch(e){console.error(e)}
  finally{filaOcupada=false}
}

/* ---------- Cópia de segurança ---------- */
const COLS=["lanc","fixos","parcelados","pagos","entfixas","config"];
$("exportar").addEventListener("click",async()=>{if(!need())return;
  $("bkMsg").textContent="Preparando…";
  try{
    const out={app:"gastos-da-casa",versao:1,exportado:today(),colecoes:{}};
    for(const c of COLS){const s=await db.collection(c).get();out.colecoes[c]={};s.docs.forEach(d=>out.colecoes[c][d.id]=d.data())}
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(out,null,1)],{type:"application/json"}));a.download=`gastos-da-casa-${today()}.json`;a.click();
    $("bkMsg").textContent="Cópia baixada.";
  }catch(x){$("bkMsg").textContent="Não consegui baixar: "+(x?.message||x)}
});
$("importar").addEventListener("change",async e=>{const f=e.target.files[0];e.target.value="";if(!f||!need())return;
  $("bkMsg").textContent="Importando…";
  try{
    const j=JSON.parse(await f.text());if(!j||j.app!=="gastos-da-casa"||!j.colecoes)throw new Error("arquivo não é uma cópia deste app");
    let n=0,batch=db.batch(),k=0;
    for(const c of COLS)for(const[id,d]of Object.entries(j.colecoes[c]||{})){batch.set(db.collection(c).doc(id),d);n++;if(++k===400){await batch.commit();batch=db.batch();k=0}}
    if(k)await batch.commit();
    $("bkMsg").textContent=`Pronto: ${n} itens importados.`;
  }catch(x){$("bkMsg").textContent="Não importou: "+(x?.code==="permission-denied"?"este e-mail não tem permissão.":(x?.message||x))}
});

/* ---------- Login e conexão ---------- */
const fb=firebase.initializeApp(window.FIREBASE_CONFIG);
const auth=firebase.auth();
const fs=firebase.firestore();
fs.enablePersistence({synchronizeTabs:true}).catch(()=>{});
let criar=false,unsubs=[];
const lgMsg=t=>$("lgMsg").textContent=t;
const ERROS={"auth/invalid-credential":"E-mail ou senha incorretos.","auth/wrong-password":"E-mail ou senha incorretos.","auth/user-not-found":"Não achei esse e-mail. Se é o primeiro acesso, toque em \"Criar minha senha\".","auth/email-already-in-use":"Esse e-mail já tem senha. Use \"Entrar\".","auth/weak-password":"A senha precisa ter pelo menos 6 caracteres.","auth/invalid-email":"E-mail inválido.","auth/too-many-requests":"Muitas tentativas. Espere alguns minutos.","auth/network-request-failed":"Sem internet."};
$("lgModo").addEventListener("click",()=>{criar=!criar;$("lgBtn").textContent=criar?"Criar senha e entrar":"Entrar";$("lgModo").textContent=criar?"Já tenho senha":"Primeiro acesso? Criar minha senha";$("loginTxt").textContent=criar?"Use o seu e-mail e escolha uma senha (mínimo 6 caracteres).":"Entre com seu e-mail e senha.";$("lgSenha").autocomplete=criar?"new-password":"current-password";lgMsg("")});
$("fLogin").addEventListener("submit",async e=>{e.preventDefault();$("lgBtn").disabled=true;lgMsg(criar?"Criando…":"Entrando…");
  const em=$("lgEmail").value.trim(),pw=$("lgSenha").value;
  try{criar?await auth.createUserWithEmailAndPassword(em,pw):await auth.signInWithEmailAndPassword(em,pw);lgMsg("")}
  catch(x){lgMsg(ERROS[x.code]||("Não deu certo: "+(x.code||x.message)))}
  finally{$("lgBtn").disabled=false}});
$("lgEsqueci").addEventListener("click",async()=>{const em=$("lgEmail").value.trim();if(!em)return lgMsg("Digite seu e-mail acima e toque de novo em \"Esqueci a senha\".");
  try{await auth.sendPasswordResetEmail(em);lgMsg("Enviamos um e-mail para criar uma nova senha. Veja também o spam.")}catch(x){lgMsg(ERROS[x.code]||x.message)}});
$("sair").addEventListener("click",()=>auth.signOut());

const realSubMes=subMes;
auth.onAuthStateChanged(u=>{
  unsubs.forEach(f=>f());unsubs=[];unsubL?.();unsubP?.();unsubL=unsubP=null;
  $("login").hidden=!!u;$("app").hidden=!u;
  if(!u){db=null;iaPronto=false;filaDocs=[];fixos=[];parcs=[];lancs=[];pagos={};efs=[];lim={};chaveIA="";return}
  db=fs;
  if(!ls.get("quem")){const n=/gustavo/i.test(u.email)?"Gustavo":/tati/i.test(u.email)?"Tatiane":"";if(n){ls.set("quem",n);$("quem").value=n}}
  $("contaTxt").textContent="Conectado como "+u.email;
  st("Conectando…");
  const timer=setTimeout(()=>st("Os dados ainda não chegaram. Verifique a internet."),10000);
  const negado=e=>{clearTimeout(timer);st(e?.code==="permission-denied"?"Este e-mail ainda não tem acesso aos dados. Fale com a Tatiane.":"Erro: "+(e?.code||e))};
  unsubs.push(
    db.collection("fixos").onSnapshot({includeMetadataChanges:true},s=>{fixos=s.docs.map(d=>({id:d.id,...d.data()}));if(!s.metadata.fromCache){clearTimeout(timer);st("Sincronizado nos dois celulares.")}else if(!navigator.onLine){clearTimeout(timer);st("Sem internet: mostrando os últimos dados salvos.")}render()},negado),
    db.collection("entfixas").onSnapshot(s=>{efs=s.docs.map(d=>({id:d.id,...d.data()}));render()},()=>{}),
    db.doc("config/limites").onSnapshot(s=>{lim=s.exists?{...s.data()}:{};render()},()=>{}),
    db.collection("parcelados").onSnapshot(s=>{parcs=s.docs.map(d=>{const x={id:d.id,...d.data()};return arrumaCat(x,x.nome)});render()},()=>{}),
    db.collection("fila").onSnapshot(s=>{filaDocs=s.docs;processaFila()},()=>{}),
    db.doc("privado/ia").onSnapshot(s=>{chaveIA=s.exists?String(s.data().chave||""):"";iaPronto=true;processaFila();$("chaveTxt").textContent=chaveIA?"Chave cadastrada (termina em …"+chaveIA.slice(-4)+").":"Nenhuma chave cadastrada."},()=>{})
  );
  realSubMes();
  const q=new URLSearchParams(location.search).get("notif");
  if(q){$("notif").value=q;history.replaceState(null,"",location.pathname);setTimeout(()=>$("lerBtn").click(),1500)}
});
render();
}
