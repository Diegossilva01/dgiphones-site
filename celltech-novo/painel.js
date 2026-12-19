'use strict'
const $=s=>document.querySelector(s),modal=$('dialog'),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const money=n=>Number(n||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),sum=(a,k)=>a.reduce((s,x)=>s+(+x[k]||0),0)
const day=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day}
const date=x=>/^\d{4}-\d{2}-\d{2}$/.test(x||'')?x.split('-').reverse().join('/'):String(x||'—')
const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const value=x=>{let s=String(x??'').replace(/R\$|\s/g,'');return Number(s.includes(',')?s.replace(/\./g,'').replace(',','.'):s)||0}
const options=(list,v)=>list.map(a=>{let [k,t]=Array.isArray(a)?a:[a,a];return '<option value="'+esc(k)+'" '+(String(k)===String(v)?'selected':'')+'>'+esc(t)+'</option>'}).join('')
const fields=(...rows)=>rows.flatMap(r=>typeof r==='string'?r.split(' ').map(v=>v.split(':')):[r])
function field([k,l,t],r={}){let v=r[k]??'',a='name="'+esc(k)+'" '+(t==='?'?'':'required');return '<label>'+esc(l.replaceAll('_',' '))+(Array.isArray(t)?'<select '+a+'>'+options(t,v)+'</select>':k==='notes'?'<textarea '+a+'>'+esc(v)+'</textarea>':'<input '+a+' type="'+(t==='n'?'number':t==='password'?'password':'text')+'" '+(t==='password'?'autocomplete="current-password"':'')+' value="'+esc(v)+'" '+(t==='n'?'min="0" step="'+(['qty','warranty'].includes(k)?1:0.01)+'"':'')+'>')+'</label>'}
const icon=i=>['▦','▣','▤','▧','＋','↗','◉'][i%7];
function statusTone(t){
 const s=norm(t).trim();
 if(['ativo','disponivel','aprovada','aprovado','atendido','celular comprado','servico finalizado','entregue','pronto para retirada','salario pago','comissao paga','abonado','registrado'].includes(s))return 'positive';
 if(['inativo','negada','negado','estornada','cancelado','cancelada','oferta recusada','recusado'].includes(s))return 'danger';
 if(['pendente','salario pendente','comissao pendente','aguardando peca','em contato','em manutencao'].includes(s))return 'warning';
 if(['novo','recebido'].includes(s))return 'info';
 return '';
}
const tag=t=>'<span class="tag'+(statusTone(t)?' tone-'+statusTone(t):'')+'">'+esc(t)+'</span>'
const btn=(text,act,cls='')=>'<button data-act="'+esc(act)+'" class="'+cls+'">'+esc(text)+'</button>'
const panel=(title,body,act='')=>'<section><div class="line"><h2>'+esc(title)+'</h2>'+act+'</div>'+body+'</section>'
const table=(heads,rows)=>'<div class="scroll"><table><thead><tr>'+heads.split('|').map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+(rows.map(r=>'<tr>'+r.map((x,i)=>'<td data-label="'+esc(heads.split('|')[i])+'">'+x+'</td>').join('')+'</tr>').join('')||'<tr><td colspan="20">Nenhum registro encontrado.</td></tr>')+'</tbody></table></div>'
function revenueChart(days){
 const max=Math.max(1,...days.map(x=>Number(x.faturamento)||0));
 return '<div class="chartBars" aria-label="Faturamento por dia">'+days.map(x=>{
  const amount=money(x.faturamento),label=x.data+' · Faturamento: '+amount;
  return '<button type="button" class="chartDay" aria-label="'+esc(label)+'" aria-pressed="false"><i aria-hidden="true" style="height:'+Math.max(0,Math.min(100,100*(Number(x.faturamento)||0)/max))+'%"></i><small class="chartDate">'+esc(x.data)+'</small><span class="chartTip" aria-hidden="true"><span>'+esc(x.data)+' · Faturamento</span><b>'+esc(amount)+'</b></span></button>'
 }).join('')+'</div>';
}
function metricTone(t,v){
 const s=norm(t).trim();
 if(s.includes('negad')||((s.includes('lucro')||s.includes('faturamento'))&&/[-−]/.test(String(v))))return 'danger';
 const dashboardTones={'faturamento hoje':'teal','faturamento do mes':'info','lucro no mes':'positive','estoque disponivel':'neutral','vendas no mes':'rose','ticket medio':'slate','compras no mes':'warning'};
 if(Object.hasOwn(dashboardTones,s))return dashboardTones[s];
 if(s.includes('faturamento')||s.includes('lucro')||s.includes('aprovad'))return 'positive';
 if(s.includes('pendente')||s.includes('compras')||s.includes('despesas'))return 'warning';
 if(s.includes('estoque')||s.includes('vendas'))return 'info';
 return 'neutral';
}
const cards=items=>'<div class="cards">'+items.map(([t,v,d])=>'<section class="metricCard tone-'+metricTone(t,v)+'"><small>'+esc(t)+'</small><strong>'+esc(v)+'</strong><small>'+esc(d||'')+'</small></section>').join('')+'</div>'
const pages={home:'Visão geral',pos:'Caixa',stock:'Celulares',purchase:'Nova compra',goods:'Produtos e acessórios',sales:'Vendas',history:'Histórico de compras',crm:'Cotações e contatos',os:'Ordens de serviço',serviceFinance:'Financeiro assistência',commission:'Comissões',payroll:'Pagamentos',hours:'Chegadas',staff:'Equipe e acessos',reseller:'Revendedores',config:'Configurações',catalog:'Catálogo de revenda'}
let user=null,pdv=false,page='home',query='',busy=false,loadError='',pendingSale=null,activeData=[],currentDashboard=null
const db={stock:[],goods:[],sales:[],config:[{name:'CellTech Panamby'}],staff:[]}
const find=(k,id)=>db[k]?.find(x=>String(x.id)===String(id));
function safePhotoURL(x){
 if(typeof x!=='string'||!x.trim())return '';
 try{const u=new URL(x.trim(),location.origin);if(u.username||u.password)return '';if(u.origin===location.origin)return u.pathname+u.search;return u.protocol==='https:'?u.href:''}catch{return ''}
}
function photoList(x){try{const a=Array.isArray(x)?x:JSON.parse(x||'[]');return Array.isArray(a)?a:[]}catch{return []}}
function stockPhotos(r){
 const ids=[r['Foto ID'],...photoList(r['Fotos IDs'])].filter(x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x));
 const urls=[...ids.map(id=>'/api/foto?id='+encodeURIComponent(id)),...photoList(r['Fotos URLs']),r['Foto URL']].map(safePhotoURL).filter(Boolean);
 return [...new Set(urls)].sort((a,b)=>Number(b.startsWith('/api/foto?'))-Number(a.startsWith('/api/foto?')));
}
function stockPhoto(r){return stockPhotos(r)[0]||''}
function phoneArt(name){
 const n=norm(name);if(!n.includes('iphone'))return 'noArt';
 if(/pro|max/.test(n))return 'artPro';
 if(/iphone 1[12]/.test(n))return 'art12';
 if(/iphone 1[34]/.test(n))return 'art13';
 if(/iphone 1[56]/.test(n))return 'art16';
 return 'artStandard';
}
const thumb=p=>{
 const urls=[...new Set([...(p.photos||[]),p.photo].map(safePhotoURL).filter(Boolean))],art=phoneArt(p.name),label=art==='noArt'?'Sem foto':'Imagem ilustrativa';
 return '<span class="thumb realThumb">'+(urls.length?'<img src="'+esc(urls[0])+'" alt="'+esc(p.name||'Aparelho')+'" data-sources="'+esc(JSON.stringify(urls))+'" data-index="0">':'')+'<span class="photoFallback '+art+'" title="'+label+'" aria-label="'+label+'" '+(urls.length?'hidden':'')+'><span class="photoArt"></span><small>'+label+'</small></span></span>';
};
function retryPhoto(img){
 const sources=photoList(img.dataset.sources),next=Number(img.dataset.index||0)+1;
 if(next<sources.length){img.dataset.index=String(next);img.src=sources[next];return}
 img.hidden=true;const f=img.parentElement.querySelector('.photoFallback');if(f)f.hidden=false;
}
document.addEventListener('error',e=>{if(e.target.matches?.('.realThumb img'))retryPhoto(e.target)},true);
const isAdmin=()=>norm(user?.perfil).trim()==='administrador',isReseller=()=>norm(user?.perfil).trim()==='revendedor';
const canManageProducts=()=>pdv&&['administrador','funcionario'].includes(norm(user?.perfil).trim());
async function api(acao,params={}){
 const r=await fetch('/api/interna',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({acao,...params})})
 const v=await r.json();if(!r.ok||!v.sucesso)throw Error(v.mensagem||'Não foi possível concluir a operação.');return v
}
const stockRecord=r=>({id:String(r['ID Estoque']),name:r.Modelo||'Aparelho',gb:r.Armazenamento||'',color:r.Cor||'',imei:r.IMEI||'',imei2:r['IMEI 2']||'',pix:value(r['Preço site']),cost:value(r['Valor de custo']),state:r.Status,photo:stockPhoto(r),photos:stockPhotos(r),raw:r})
const productRecord=r=>({id:String(r['ID Produto']),name:r.Descricao,sku:r.SKU||'',qty:Number(r.Quantidade),pix:value(r['Preço de venda']),cost:value(r['Valor de custo']),state:r.Status,raw:r})
async function loadProducts(){db.goods=pdv?(await api('listarProdutosPDV')).produtos.map(productRecord):[]}
async function loadStock(){const x=await api('listarEstoque');db.stock=x.estoque.map(stockRecord);await loadProducts()}
function openDialog(title,content){modal.innerHTML='<div class="line"><h2>'+esc(title)+'</h2>'+btn('Fechar','close')+'</div>'+content;if(!modal.open)modal.showModal();modal.scrollTop=0}
let timeout
function notify(t){$('#toast').textContent=t;clearTimeout(timeout);timeout=setTimeout(()=>$('#toast').textContent='',6000)}
function loginScreen(message=''){
 $('aside').innerHTML='';document.body.classList.add('loginMode')
 $('main').innerHTML='<div class="loginCard"><div class="brand"><i>C</i><span>CellTech<small>PANAMBY</small></span></div><h1>Acessar painel</h1><p>Entre com o usuário que já utiliza no sistema.</p><form id="login"><label>Usuário<input name="usuario" autocomplete="username" required></label><label>Senha<input name="senha" type="password" autocomplete="current-password" required></label><p id="loginStatus" role="alert">'+esc(message)+'</p><button class="primary">Entrar</button></form><a href="/">Voltar ao site</a></div>'
 $('#login').onsubmit=async e=>{e.preventDefault();let b=e.target.querySelector('button');b.disabled=true;try{const v=await api('login',Object.fromEntries(new FormData(e.target)));e.target.reset();await begin(v.funcionario)}catch(e){$('#loginStatus').textContent=e.message;b.disabled=false}}
}
async function begin(u){user=u;document.body.classList.remove('loginMode');if(isReseller())pdv=false;else{let status=await api('statusPDV');pdv=status.habilitado;}await navigate()}
function shell(body,extra=''){
 const visible=isReseller()?['catalog']:Object.keys(pages).filter(k=>k!=='catalog'&&(isAdmin()||!['home','staff','serviceFinance'].includes(k)))
 $('aside').innerHTML='<div class="brand"><i>C</i><span>CellTech<small>PANAMBY</small></span></div><nav>'+visible.map((k,i)=>'<a href="#'+k+'" class="'+(page===k?'active':'')+'">'+icon(i)+'<span>'+pages[k]+'</span></a>').join('')+'</nav><a href="/">↗ <span>Abrir site</span></a>'
 $('main').innerHTML='<header><div>'+btn('☰','menu')+'<span>CellTech / <b>'+esc(pages[page])+'</b></span></div><div><small>'+esc(user.nome)+' · '+esc(user.perfil)+'</small>'+btn('☾','theme')+btn('Sair','logout')+'</div></header><div class="content"><div class="line title"><h1>'+esc(pages[page])+'</h1><div class="tools">'+extra+'</div></div>'+(!pdv&&!isReseller()?'<p class="notice">Caixa temporariamente indisponível.</p>':'')+body+'<footer>CellTech Panamby · Dados da API original</footer></div>'
}
function errorView(err){if(/sessão expirada|faça login/i.test(err.message)){user=null;loginScreen(err.message);return}shell(panel('Não foi possível carregar','<p role="alert">'+esc(err.message)+'</p>'+btn('Tentar novamente','refresh')))}
async function navigate(){if(!user)return;const requested=location.hash.slice(1).split('/')[0]||(isAdmin()?'home':'pos');page=isReseller()?'catalog':Object.hasOwn(pages,requested)&&requested!=='catalog'?requested:'pos';if(!isAdmin()&&['home','staff','serviceFinance'].includes(page))page='pos';query='';await render()}
let generation=0,pendingPurchaseReceipt=null
async function render(){
 const gen=++generation,view=page
 shell('<p role="status">Carregando dados do sistema…</p>')
 try{
 if(await renderNative(view,gen))return;
 if(gen!==generation)return;
 if(view==='home'){
   const v=await api('dashboard');if(gen!==generation)return;currentDashboard=v.resumo
   const r=v.resumo
   shell('<p class="notice">Indicadores de vendas de celulares e produtos. <a class="reportLink" href="#serviceFinance">Ver financeiro da assistência →</a></p>'+cards([['Faturamento hoje',money(r.faturamentoHoje)],['Faturamento do mês',money(r.faturamentoMes)],['Lucro no mês',money(r.lucroMes)],['Estoque disponível',r.aparelhosDisponiveis,money(r.valorEstoque)]])+panel('Faturamento de vendas dos últimos 30 dias',revenueChart(v.grafico))+cards([['Vendas no mês',r.quantidadeVendasMes],['Ticket médio',money(r.ticketMedioMes)],['Compras no mês',r.comprasMes,money(r.valorComprasMes)]]),'<a href="#pos" class="primary">Abrir caixa</a>')
 }else if(view==='pos'||view==='stock'||view==='goods'){
   if(view==='goods')await loadProducts();else await loadStock();if(gen!==generation)return
   if(view==='pos'){if(!pdv){shell(panel('Caixa em validação','<p>As operações de Caixa estão temporariamente indisponíveis.</p>'));return}
     const pending=sessionStorage.getItem('ctPendingPDV');if(pending){const v=await api('listarVendasPDV',{pesquisa:'PDV-'+pending});if(gen!==generation)return;const match=v.vendas.find(r=>r['ID Caixa']==='PDV-'+pending);if(match){sessionStorage.removeItem('ctPendingPDV');shell(posView());refreshPOS();showTicket(pdvReceipt(match));return}if(!pendingSale){shell(panel('Conferência de venda','<p>Uma solicitação anterior ficou sem confirmação. Consulte o histórico antes de iniciar outra venda. Identificador: '+esc(pending)+'</p>'+btn('Consultar novamente','refresh')));return}}
     shell(posView());refreshPOS()
   }else{
     activeData=view==='stock'?db.stock:db.goods
     const productTools=view==='goods'&&canManageProducts()?btn('＋ Cadastrar produto','newProduct','primary'):'';
     const productNotice=view==='goods'&&pdv&&!canManageProducts()?'<p class="notice">O seu perfil permite consultar os produtos. O cadastro e a edição são restritos à equipe autorizada.</p>':'';
     shell(productNotice+'<div class="tools filters"><input type="search" id="search" placeholder="Pesquisar"></div><div id="results"></div>',view==='stock'?'<a class="primary" href="#purchase">Nova compra</a>':productTools);drawResults()
   }
 }else if(view==='sales'||view==='history'||view==='crm'||view==='os'){
   let nextData=[]
   if(view==='sales'){const [old,mixed,receipts]=await Promise.all([api('listarVendas'),api('listarVendasPDV'),api('listarRecibosAcessorios')]);const ids=new Set(mixed.vendas.map(x=>x['ID Caixa']));nextData=[...mixed.vendas.map(r=>({kind:'pdv',raw:r})),...old.vendas.filter(r=>!ids.has(r['ID Caixa'])).map(r=>({kind:'sale',raw:r})),...receipts.recibos.map(r=>({kind:'accessory',raw:r}))]}
   if(view==='history')nextData=(await api('listarCompras')).compras.map(r=>({kind:'purchase',raw:r}))
   if(view==='os')nextData=(await api('listarOS')).ordens.map(r=>({kind:'os',raw:r}))
   if(view==='crm')nextData=(await api('listarLeadsSite')).leads.map(r=>({kind:'crm',raw:r}))
   if(gen!==generation)return;activeData=nextData;shell('<div class="tools filters"><input type="search" id="search" placeholder="Pesquisar registros"></div><div id="results"></div>',view==='os'?nbtn('Nova OS','newOS',0,'primary'):view==='history'?'<a class="primary" href="#purchase">Nova compra</a>':view==='sales'?'<a class="primary" href="#pos">Abrir caixa</a>':'');drawResults()
   if(view==='history'&&pendingPurchaseReceipt){const found=activeData.find(x=>x.raw['ID Compra']===pendingPurchaseReceipt);if(found){pendingPurchaseReceipt=null;showTicket(legacyReceipt('purchase',found.raw))}}
 }else shell(panel(pages[view],'<p>Nenhum registro disponível.</p>'))
 }catch(e){if(gen===generation)errorView(e)}
}
function siteStatusTag(status){const [label,color]=status==='Publicado'?['Publicado','published']:status==='Reservado'?['Reservado','reserved']:['Oculto','hidden'];return '<span class="tag siteStatus '+color+'">'+label+'</span>'}
function drawResults(){
 const search=norm(query),include=x=>norm(JSON.stringify(x)).includes(search)
 let rows=[]
 if(page==='stock'){$('#results').innerHTML=table('Foto|Modelo|Capacidade|IMEI|Status no site|Valor de venda|Ação',activeData.filter(x=>norm(x.state).trim()==='disponivel'&&include(x)).map(x=>[thumb(x),esc(x.name),esc(x.gb),esc(x.imei),siteStatusTag(x.raw?.['Status site']),x.pix?money(x.pix):'—',nbtn('Editar','stock',db.stock.indexOf(x))]));return}
 if(page==='goods'){$('#results').innerHTML=pdv?table('Produto|SKU|Quantidade|Status|Preço|Ação',activeData.filter(include).map(x=>[esc(x.name),esc(x.sku),esc(x.qty),tag(x.state),money(x.pix),canManageProducts()?btn('Editar','product:'+x.id,'productEdit'):'Somente consulta'])):'<p>Estoque de produtos em homologação.</p>';return}
 rows=activeData.map((x,i)=>({...x,i})).filter(include)
 if(page==='crm'){$('#results').innerHTML=table('Tipo|Cliente|Contato|Modelo|Situação|Ação',rows.map(({raw:r,i})=>[esc(r.tipo),esc(r.nome||'—'),esc(r.whatsapp),esc(r.modelo),tag(r.status),btn('Atender','lead:'+i)]));return}
 if(page==='os'){$('#results').innerHTML=table('Nº OS|Cliente|Aparelho|Status|Valor|Documento',rows.map(({raw:r,i})=>[esc(r['ID OS']),esc(r['Nome do cliente']),esc(r['Aparelho / produto']),tag(r.Status),money(value(r.Valor)),btn('Ver OS','receipt:'+i)+' '+nbtn('Situação','osStatus',i)+' '+nbtn('Custo','osCost',i)]));return}
 $('#results').innerHTML=table('Data|Cliente / vendedor|Item|Valor|Recibo',rows.map(({raw:r,kind,i})=>[esc(date(r['Data da venda']||r['Data da compra'])),esc(r['Nome do cliente']||r['Nome do vendedor']),esc(r.Modelo||r['Acessório vendido']),money(value(r['Valor da venda']??r['Valor da compra']??r['Valor total'])),btn('Recibo','receipt:'+i)+(kind==='pdv'?(r['Status Venda']==='Estornada'?' '+tag('Estornada'):isAdmin()&&pdv?' '+btn('Estornar','cancelSale:'+i):''):['purchase','sale'].includes(kind)&&own(r)?' '+nbtn('Editar',kind==='purchase'?'editPurchase':'editSale',i)+(isAdmin()?' '+nbtn('Excluir','deleteRecord',i):''):'')]))
}
function productForm(id){
 let p=find('goods',id),r=p?.raw||{},f=[['name','Descrição','text'],['sku','SKU','?'],['qty','Quantidade','n'],['cost','Custo unitário','n'],['price','Preço unitário','n'],['status','Status',['Ativo','Inativo']],['password','Confirme sua senha','password']]
 openDialog(p?'Editar produto':'Novo produto','<form id="productForm"><div class="fields">'+f.map(x=>field(x,{name:p?.name,sku:p?.sku,qty:p?.qty??0,cost:p?.cost??0,price:p?.pix,status:p?.state||'Ativo'})).join('')+'</div><p role="alert" id="formError"></p><button class="primary">Salvar produto</button></form>')
 $('#productForm').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button'),d=Object.fromEntries(new FormData(e.target));b.disabled=true;try{await api('salvarProdutoPDV',{idProduto:p?.id,versao:r.Versao,descricao:d.name,sku:d.sku,quantidade:Number(d.qty),custoCentavos:cents(d.cost),precoCentavos:cents(d.price),status:d.status,senhaConfirmacao:d.password});modal.close();await render();notify(p?'Produto atualizado.':'Produto cadastrado.')}catch(e){$('#formError').textContent=e.message;b.disabled=false}}
}
function leadForm(i){
 const r=activeData[i].raw,opts=['Novo','Em contato','Atendido',r.tipo==='cotacao'?'Celular comprado':'Serviço finalizado','Oferta recusada']
 openDialog('Atendimento','<p>'+esc(r.modelo)+' · '+esc(r.whatsapp)+'</p><form id="leadForm">'+field(['status','Situação',opts],r)+field(['notes','Observação','?'],{notes:r.observacao})+'<p id="leadError" role="alert"></p><button class="primary">Salvar atendimento</button></form>')
 $('#leadForm').onsubmit=async e=>{e.preventDefault();let d=Object.fromEntries(new FormData(e.target)),b=e.target.querySelector('button');b.disabled=true;try{await api('atualizarLeadSite',{id:r.id,tipo:r.tipo,status:d.status,observacao:d.notes});modal.close();await render()}catch(e){$('#leadError').textContent=e.message;b.disabled=false}}
}
function pdvReceipt(r){return {id:r['ID Caixa'],date:r['Data da venda'],client:r['Nome do cliente'],phone:r.Telefone,cpf:r.CPF,seller:r['Funcionário responsável'],notes:[r['Observações'],r['Motivo estorno']&&'Estorno: '+r['Motivo estorno']].filter(Boolean).join(' · '),docType:r['Status Venda']==='Estornada'?'VENDA ESTORNADA · SEM VALIDADE DE RECEBIMENTO':'RECIBO DE VENDA · CAIXA',amount:r.totalCentavos/100,items:r.itens.map(l=>({name:l.descricao,qty:l.quantidade,price:l.precoCentavos,cut:l.descontoCentavos,desc:[l.imei,l.imei2,l.garantiaDias?'Garantia: '+l.garantiaDias+' dias':''].filter(Boolean).join(' · ')})),subtotal:sum(r.itens.map(l=>({v:l.quantidade*l.precoCentavos})),'v'),cuts:sum(r.itens,'descontoCentavos'),discount:r.descontoGeralCentavos,tenders:r.pagamentos.map(p=>({method:p.forma,amount:p.valorCentavos,plan:p.parcelas})),store:'CellTech Panamby'}}
function legacyReceipt(kind,r){const os=kind==='os',purchase=kind==='purchase',accessory=kind==='accessory';return {kind,purchase,...(os?{device:r['Aparelho / produto'],serviceDescription:r['Descrição do serviço'],serviceStatus:r.Status||'Recebido',paymentMethod:r['Forma de pagamento']}:{}),model:r.Modelo,capacity:r.Armazenamento,color:r.Cor,imei:r.IMEI,imei2:r['IMEI 2'],id:r['ID OS']||r['ID Venda']||r['ID Compra']||r['ID Nota'],date:r['Data da OS']||r['Data da venda']||r['Data da compra'],client:r['Nome do cliente']||r['Nome do vendedor'],phone:r.Telefone,cpf:r.CPF,seller:r['Funcionário responsável'],notes:r['Observações'],name:os?[r['Aparelho / produto'],r['Descrição do serviço']].filter(Boolean).join(' · '):accessory?r['Acessório vendido']:[r.Modelo,r.Armazenamento,r.Cor,r.IMEI,r['IMEI 2']].filter(Boolean).join(' · '),qty:accessory?Number(r.Quantidade)||1:1,warranty:accessory?Number(r['Garantia (dias)'])||0:0,amount:value(r.Valor??r['Valor da venda']??r['Valor da compra']??r['Valor total']),pay:os?'Valor da OS; não confirma pagamento':r['Forma de pagamento'],docType:os?'ORDEM DE SERVIÇO':purchase?'RECIBO DE COMPRA':accessory?'RECIBO DE ACESSÓRIOS':'RECIBO DE VENDA',store:'CellTech Panamby'}}
function purchaseReceiptHTML(x){
 const val=v=>esc(v||'—'),field=(label,v)=>'<div class="purchaseField"><span>'+esc(label)+'</span><b>'+val(v)+'</b></div>';
 const title=/iphone/i.test(x.model||x.name)?'RECIBO DE COMPRA DE IPHONE':'RECIBO DE COMPRA DE APARELHO';
 return '<article class="doc purchaseDoc purchasePro" id="doc">'+
 '<div class="purchaseHeader"><div class="receiptIdentity"><span class="receiptMark" aria-hidden="true">C</span><div><b>CellTech</b><span>PANAMBY</span></div></div><div class="receiptContact">Rua Itapaiúna, 2960<br>Vila Andrade, São Paulo — SP<br>WhatsApp (11) 97703-0517</div></div>'+
 '<div class="purchaseTitle"><h2>'+title+'</h2><div class="purchaseMeta"><span>Nº '+val(x.id)+'</span><span>'+val(date(x.date))+'</span></div></div>'+
 '<div class="purchaseParties"><div class="purchaseParty"><h3>VENDEDOR / DECLARANTE</h3>'+field('Nome completo',x.client)+field('CPF',x.cpf)+field('Telefone',x.phone)+'</div><div class="purchaseParty"><h3>COMPRADORA</h3>'+field('Empresa','CellTech Panamby')+field('Responsável pela compra',x.seller)+'</div></div>'+
 '<div class="purchaseBlock"><h3>APARELHO ADQUIRIDO</h3><div class="purchaseDevice">'+field('Modelo',x.model||x.name)+field('Armazenamento',x.capacity)+field('Cor',x.color)+field('IMEI',x.imei)+field('IMEI 2',x.imei2)+'</div></div>'+
 '<div class="purchasePayment"><div><span>Forma de pagamento</span><b>'+val(x.pay)+'</b></div><div><span>Valor pago</span><strong>'+money(x.amount)+'</strong></div></div>'+
 (x.notes?'<div class="purchaseNotes"><span>Ressalvas / observações</span><p>'+esc(x.notes)+'</p></div>':'')+
 '<div class="purchaseTerms"><h3>DECLARAÇÃO DE PROCEDÊNCIA E RESPONSABILIDADE</h3>'+purchaseClauses.map(c=>{const m=c.match(/^(\d+\. [^.]+\.)\s+(.*)$/);return '<p><b>'+esc(m?.[1]||'')+'</b> '+esc(m?.[2]||c)+'</p>'}).join('')+'</div>'+
 '<div class="purchaseSignatures"><div><b>Assinatura do vendedor / declarante</b><span>'+val(x.client)+'</span></div><div><b>Assinatura do responsável pela CellTech Panamby</b><span>'+val(x.seller)+'</span></div></div>'+
 '<div class="purchaseFooter"><span>Documento comercial. Não substitui documento fiscal.</span><span>CellTech Panamby · Nº '+val(x.id)+'</span></div></article>';
}
function serviceReceiptHTML(x){
 const val=v=>esc(v||'—'),field=(label,v)=>'<div class="purchaseField"><span>'+esc(label)+'</span><b>'+val(v)+'</b></div>';
 return '<article class="doc purchasePro serviceDoc" id="doc">'+
 '<div class="purchaseHeader"><div class="receiptIdentity"><span class="receiptMark" aria-hidden="true">C</span><div><b>CellTech</b><span>PANAMBY</span></div></div><div class="receiptContact">Rua Itapaiúna, 2960<br>Vila Andrade, São Paulo — SP<br>WhatsApp (11) 97703-0517</div></div>'+
 '<div class="purchaseTitle"><h2>ORDEM DE SERVIÇO</h2><div class="purchaseMeta"><span>Nº '+val(x.id)+'</span><span>Data: '+val(date(x.date))+'</span></div></div>'+
 '<div class="purchaseParties"><div class="purchaseParty"><h3>CLIENTE</h3>'+field('Nome completo',x.client)+field('CPF',x.cpf)+field('Telefone',x.phone)+'</div><div class="purchaseParty"><h3>ATENDIMENTO</h3>'+field('Empresa','CellTech Panamby')+field('Responsável',x.seller)+'<div class="purchaseField"><span>Situação da OS</span><b class="serviceStatus">'+val(x.serviceStatus)+'</b></div></div></div>'+
 '<div class="purchaseBlock serviceDetails"><h3>APARELHO / PRODUTO</h3>'+field('Identificação',x.device||x.name)+'</div>'+
 '<div class="purchaseBlock serviceDetails"><h3>DESCRIÇÃO DO SERVIÇO</h3><p>'+val(x.serviceDescription)+'</p></div>'+
 '<div class="purchasePayment"><div><span>Forma de pagamento informada</span><b>'+val(x.paymentMethod)+'</b></div><div><span>Valor da OS</span><strong>'+money(x.amount)+'</strong></div></div>'+
 (x.notes?'<div class="purchaseNotes"><span>Observações</span><p>'+esc(x.notes)+'</p></div>':'')+
 '<p class="serviceDisclaimer">Esta ordem de serviço registra o atendimento e o valor informado. Não comprova pagamento e não substitui documento fiscal.</p>'+
 '<div class="purchaseSignatures"><div><b>Assinatura do cliente</b><span>'+val(x.client)+'</span></div><div><b>Assinatura do responsável pela CellTech Panamby</b><span>'+val(x.seller)+'</span></div></div>'+
 '<div class="purchaseFooter"><span>CellTech Panamby · Assistência técnica</span><span>OS Nº '+val(x.id)+'</span></div></article>';
}
function receiptHTML(x){if(x.purchase)return purchaseReceiptHTML(x);if(x.kind==='os')return serviceReceiptHTML(x);const type={eyebrow:'brand',title:'title',text:'muted',rule:'rule',bold:'bold',total:'total',clause:'clause',signature:'signature'};return '<article class="doc'+(x.purchase?' purchaseDoc':'')+'" id="doc">'+receiptLines(x).map(([k,v])=>'<div class="doc-'+type[k]+'">'+esc(v)+'</div>').join('')+'<footer>CellTech Panamby · Obrigado pela confiança.</footer></article>'}
document.addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value;drawResults()}})
document.addEventListener('click',async e=>{
 const chartDay=e.target.closest('.chartDay');
 if(chartDay){const selected=chartDay.getAttribute('aria-pressed')==='true';chartDay.parentElement.querySelectorAll('.chartDay').forEach(b=>b.setAttribute('aria-pressed','false'));chartDay.setAttribute('aria-pressed',String(!selected));return}
 const el=e.target.closest('[data-act]');if(!el)return;const [action,id]=el.dataset.act.split(':')
 if(action==='close'){if(busy)return;modal.close();return}
 if(action==='theme'){document.body.classList.toggle('dark');return}
 if(action==='menu'){document.body.classList.toggle('compact');return}
 if(action==='logout'){if(busy)return;try{await api('logout');resetCart();user=null;loginScreen()}catch(e){notify(e.message)}return}
 if(action==='refresh'){render();return}
 if(action==='newProduct'||action==='product'){if(!canManageProducts()){notify('Seu perfil não permite alterar produtos.');return}if(action==='product'&&!find('goods',id)){notify('Produto não encontrado. Atualize o estoque.');return}productForm(id);return}
 if(action==='lead'){leadForm(+id);return}
 if(action==='cancelSale'&&isAdmin()&&pdv){const r=activeData[+id]?.raw;if(!r||r['Status Venda']==='Estornada')return;openDialog('Estornar venda '+r['ID Caixa'],'<p>Estorno contábil: devolve os itens ao estoque e anula a venda. Não envia dinheiro ao cliente; confirme que a devolução financeira foi resolvida. Comissões aprovadas devem ser revisadas antes.</p><form id="cancelSaleForm"><label>Motivo<textarea name="motivo" required maxlength="500"></textarea></label><label>Confirme sua senha<input name="senhaConfirmacao" type="password" autocomplete="current-password" required></label><p id="cancelError" role="alert"></p><button class="primary">Confirmar estorno</button></form>');$('#cancelSaleForm').onsubmit=async e=>{e.preventDefault();let b=e.target.querySelector('button');b.disabled=true;try{await api('estornarVendaPDV',{idVenda:r['ID Caixa'],...Object.fromEntries(new FormData(e.target))});modal.close();await render();notify('Venda estornada e estoque atualizado.')}catch(e){$('#cancelError').textContent=e.message;b.disabled=false}};return}
 if(action==='receipt'){const {kind,raw}=activeData[+id];showTicket(kind==='pdv'?pdvReceipt(raw):legacyReceipt(kind,raw));return}
})
modal.addEventListener('cancel',e=>{if(busy)e.preventDefault()})
window.addEventListener('hashchange',()=>{if(user)navigate()})
;(async()=>{try{const v=await api('verificarToken');await begin(v.funcionario)}catch(e){loginScreen()}})()

