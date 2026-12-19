// Valores monetários do carrinho em centavos.
const cents=n=>Math.round((Number(n)+Number.EPSILON)*100)
const br=n=>money(n/100)
let cart=[],discount=0,category='stock',term='',tenders=[],ticket=null
function resetCart(){cart=[];discount=0;tenders=[];term=''}
const posBtn=(label,cmd,cls='')=>`<button type="button" data-pos="${cmd}" class="${cls}">${label}</button>`
const priceInput=(key,value,label,qty=false)=>`<label>${label}<input type="number" inputmode="${qty?'numeric':'decimal'}" min="${qty?1:0}" step="${qty?1:0.01}" required data-num="${key}" value="${qty?value:(value/100).toFixed(2)}"></label>`
const net=l=>l.qty*l.price-l.cut
function totalsPOS(){
 const subtotal=cart.reduce((v,l)=>v+l.qty*l.price,0),cuts=cart.reduce((v,l)=>v+l.cut,0)
 return {subtotal,cuts,total:subtotal-cuts-discount,cost:cart.reduce((v,l)=>v+l.qty*l.cost,0)}
}
function catalogPOS(){
 const raw=term.trim().toLowerCase(),list=db[category].filter(p=>(category==='stock'?p.state==='Disponível':p.qty>0&&p.state==='Ativo')&&raw.split(/\s+/).every(q=>[p.name,p.sku,p.imei,p.imei2,p.color,p.gb,p.category].join(' ').toLowerCase().includes(q)))
 return list.map(p=>`<button data-pos="pick:${esc(p.id)}" class="pick">${category==='stock'?thumb(p):icon(3)}<span><b>${esc(p.name)}</b><small>${category==='stock'?esc(p.gb+' · '+p.color+' · '+p.imei):esc(p.sku+' · '+p.qty+' disponíveis')}</small></span><b>${money(p.pix)}</b><i>＋</i></button>`).join('')||'<p>Nenhum item disponível. Use a inclusão avulsa.</p>'
}
function posView(){
 return `<div class="pos"><section><div class="line"><h2>Catálogo</h2><small>${date(day())}</small></div><div class="tabs">${['stock','goods'].map((k,i)=>posBtn(i?'Produtos e acessórios':'Celulares','tab:'+k,category===k?'selected':'')).join('')}</div><input id="lookup" type="search" placeholder="Buscar por nome, código ou IMEI" value="${esc(term)}"><div class="quick">${posBtn('＋ Produto avulso','loose')}${posBtn('＋ Serviço avulso','service')}</div><div id="catalogPOS">${catalogPOS()}</div></section><section class="basket"><div class="line"><h2>Carrinho</h2><small id="countPOS"></small></div><form id="basket"><div class="itemsPOS">${cart.map((l,i)=>`<div class="item"><div class="line"><b>${esc(l.name)}</b>${posBtn('Remover','drop:'+i)}</div><small>${esc(l.desc)}</small><div class="numbers">${l.kind==='stock'?'<label>Qtd.<b>1</b></label>':priceInput('qty:'+i,l.qty,'Qtd.',true)}${priceInput('price:'+i,l.price,'Unitário (R$)')}${priceInput('cut:'+i,l.cut,'Desc. item (R$)')}</div><b id="net${i}"></b></div>`).join('')||'<div class="emptyPOS">'+icon(4)+'<h2>Seu carrinho está vazio</h2><small>Escolha um produto ou inclua um serviço.</small></div>'}</div><div class="line">Subtotal<b id="sub"></b></div><div class="line">Descontos dos itens<b id="cuts"></b></div>${priceInput('discount',discount,'Desconto adicional (R$)')}<div class="line"><h2>Total</h2><strong id="grand"></strong></div><p id="warning"></p><button class="primary" id="finish">Finalizar venda →</button></form></section></div>`
}
function validateCart(source){
 const used=new Map()
 for(let l of cart){
 if(![l.qty,l.price,l.cut,l.cost].every(v=>Number.isSafeInteger(v)&&v>=0)||!l.qty||l.price<=0||net(l)<=0||!Number.isSafeInteger(net(l)))return 'Confira quantidades, preços e descontos.'
 if(['stock','goods'].includes(l.kind)){
 let p=source[l.kind].find(p=>p.id===l.id),k=l.kind+l.id
 used.set(k,(used.get(k)||0)+l.qty)
 if(!p||used.get(k)>(l.kind==='stock'?(p.state==='Disponível'?1:0):(p.state==='Ativo'?p.qty:0)))return 'Saldo insuficiente para '+l.name
 if(cents(p.cost)!==l.cost||p.name!==l.name||p.imei!==l.imei)return 'Cadastro alterado. Remova e inclua novamente '+l.name
 }
 }
 const {total,cost}=totalsPOS()
 if(cart.length&&(!Number.isSafeInteger(total)||!Number.isSafeInteger(cost)||total<=0||discount<0||!Number.isSafeInteger(discount)))return 'Confira o desconto. O total deve ser positivo.'
 return ''
}
function refreshPOS(){
 if(!$('#basket'))return
 const t=totalsPOS()
 cart.forEach((l,i)=>$('#net'+i).textContent=br(net(l)))
 $('#countPOS').textContent=cart.reduce((v,l)=>v+l.qty,0)+' un.'
 $('#sub').textContent=br(t.subtotal);$('#cuts').textContent=br(t.cuts);$('#grand').textContent=br(t.total)
 $('#warning').textContent=validateCart(db)
 $('#finish').disabled=!cart.length||!!$('#warning').textContent
}
function redrawPOS(){
 const scroll=$('#catalogPOS')?.scrollTop||0
 const offset=$('.itemsPOS').scrollTop;$('.pos').outerHTML=posView();$('.itemsPOS').scrollTop=offset;$('#catalogPOS').scrollTop=scroll;refreshPOS()
}
function addItem(id){
 let p=find(category,id),l=cart.find(x=>x.kind===category&&x.id===id)
 if(l){
 if(category==='stock'||l.qty>=p.qty)return notify('Limite de estoque atingido')
 l.qty++
 }else cart.push({id,kind:category,qty:1,price:cents(p.pix),cut:0,cost:cents(p.cost),name:p.name,imei:p.imei,desc:category==='stock'?p.gb+' · '+p.color+' · '+p.imei:p.sku})
 redrawPOS();$(".itemsPOS").scrollTop=$(".itemsPOS").scrollHeight
}
const ways=['Pix','Dinheiro','Débito','Crédito','Transferência']
function balance(){
 const received=sum(tenders,'amount'),change=received-totalsPOS().total,cash=sum(tenders.filter(x=>x.method==='Dinheiro'),'amount')
 return {change,error:change<0?'Falta receber '+br(-change):change>cash?'Somente dinheiro permite troco.':tenders.some(t=>!Number.isSafeInteger(t.amount)||t.amount<=0)?'Informe o valor de cada pagamento.':''}
}
function refreshPay(){
 let {change,error}=balance()
 $('#payStatus').textContent=error||'Troco '+br(change)
 $('#confirmSale').disabled=!!error
}
function paymentRows(){
 $('#tenders').innerHTML=tenders.map((t,i)=>`<div class="tender"><select aria-label="Forma" data-method="${i}">${options(ways,t.method)}</select>${priceInput('payment:'+i,t.amount,'Recebido (R$)')}${t.method==='Crédito'?`<select aria-label="Parcelas" data-plan="${i}">${options(Array.from({length:12},(_,j)=>[j+1,(j+1)+'x']),t.plan)}</select>`:''}${tenders.length>1?posBtn('×','removePay:'+i):''}</div>`).join('')
 refreshPay()
}
function checkout(){
 if(!pdv||busy)return
 if(pendingSale){return retryPending()}
 if(!cart.length||validateCart(db))return
 tenders=[{method:'Pix',amount:totalsPOS().total,plan:1}]
 openDialog('Receber '+br(totalsPOS().total),`<form id="checkout"><div class="fields">${fields('client:Cliente phone:Telefone:? cpf:CPF_(obrigatório_para_celular):? warranty:Garantia_em_dias:n notes:Observações:? password:Confirme_sua_senha:password').map(f=>field(f,{warranty:0})).join('')}</div><h3>Pagamento</h3><div id="tenders"></div>${posBtn('＋ Dividir pagamento','addPay')}<h3 id="payStatus"></h3><p id="saleError" role="alert"></p><button id="confirmSale" class="primary">Confirmar e gerar recibo</button></form>`)
 paymentRows()
 $('#checkout').onsubmit=async e=>{e.preventDefault();if(busy)return;const form=Object.fromEntries(new FormData(e.target)),pay=balance()
 if(pay.error||validateCart(db))return $('#saleError').textContent=pay.error||validateCart(db)
 if(!form.client.trim()||cart.some(x=>x.kind==='stock')&&form.cpf.replace(/\D/g,'').length!==11)return $('#saleError').textContent='Informe o nome e o CPF válido para vendas de telefone.'
 if(!Number.isInteger(+form.warranty)||+form.warranty<0||+form.warranty>3650)return $('#saleError').textContent='Confira a garantia em dias.'
 let change=pay.change
 const pagamentos=tenders.map(t=>{const descontar=t.method==='Dinheiro'?Math.min(change,t.amount):0;change-=descontar;return {forma:t.method==='Pix'?'PIX':t.method,valorCentavos:t.amount-descontar,parcelas:t.plan}}).filter(x=>x.valorCentavos>0)
 const d={idempotencia:crypto.randomUUID(),nome:form.client,cpf:form.cpf,telefone:form.phone,observacoes:form.notes,descontoGeralCentavos:discount,pagamentos,itens:cart.map(l=>({tipo:{stock:'celular',goods:'produto',loose:'avulso',service:'servico'}[l.kind],idEstoque:l.id,quantidade:l.qty,precoCentavos:l.price,descontoCentavos:l.cut,custoCentavos:l.cost,descricao:l.name,garantiaDias:+form.warranty}))}
 pendingSale=d;await completeSale(form.password)
 }
}
function retryPending(){
 openDialog('Conferir solicitação anterior','<p>O resultado da solicitação anterior não foi confirmado. Consulte o histórico ou reenvie exatamente a mesma operação, utilizando o mesmo identificador.</p><form id="retry"><label>Confirme sua senha<input name="password" type="password" autocomplete="current-password" required></label><p id="saleError" role="alert"></p><button class="primary" id="confirmSale">Consultar / reenviar mesma venda</button></form>')
 $('#retry').onsubmit=async e=>{e.preventDefault();await completeSale(new FormData(e.target).get('password'))}
}
async function completeSale(password){
 if(busy||!pendingSale)return
 busy=true;$('#confirmSale').disabled=true;sessionStorage.setItem('ctPendingPDV',pendingSale.idempotencia)
 try{
 const v=await api('cadastrarVendaPDV',{...pendingSale,senhaConfirmacao:password})
 if(!v.venda)throw Error('O servidor não retornou o recibo. Confira a venda no histórico.')
 const sale=pdvReceipt(v.venda);pendingSale=null;sessionStorage.removeItem('ctPendingPDV');resetCart();modal.close();busy=false;await render();showTicket(sale)
 }catch(e){
 const error=$('#saleError');if(error)error.textContent=e.message+' · Confira o histórico antes de iniciar outra venda.'
 const b=$('#confirmSale');if(b)b.disabled=false
 // Known rejections before a commit are safe to correct. Unknown outcomes retain the same token.
 if($('#checkout')&&/Senha de confirmação incorreta|CPF inválido|Informe o CPF|Quantidade inválida|Desconto ou subtotal inválido|Confira a garantia|Confira o nome do cliente|Confira o telefone|Confira as observações|Caixa em validação|estoque mudou durante a venda|não está disponível ou foi selecionado duas vezes|Quantidade indisponível|Item não encontrado no estoque/.test(e.message)){pendingSale=null;sessionStorage.removeItem('ctPendingPDV')}
 else if($('#checkout')){busy=false;retryPending();$('#saleError').textContent=e.message;return}
 }finally{busy=false}
}
document.addEventListener('input',e=>{
 const el=e.target
 if(el.id==='lookup'){term=el.value;$('#catalogPOS').innerHTML=catalogPOS()}
 if(!el.dataset.num)return
 if(pendingSale&&!$('#checkout')){refreshPOS();return}
 let [key,i]=el.dataset.num.split(':'),val=el.value===''?0:Number(el.value)
 if(key==='payment'){tenders[i].amount=cents(val);refreshPay();return}
 if(key==='discount')discount=cents(val)
 else cart[i][key]=key==='qty'?val:cents(val)
 refreshPOS()
})
document.addEventListener('change',e=>{
 const t=e.target
 if(t.dataset.method!=null){let p=tenders[t.dataset.method];p.method=t.value;p.plan=1;paymentRows()}
 if(t.dataset.plan!=null)tenders[t.dataset.plan].plan=Number(t.value)
})
document.addEventListener('submit',e=>{if(e.target.id==='basket'){e.preventDefault();checkout()}})
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-pos]')
 if(!b)return
 if(busy)return
 const [a,k]=b.dataset.pos.split(':')
 if(pendingSale&&['tab','drop','pick','loose','service'].includes(a)){notify('Conclua a conferência da venda anterior.');return}
 switch(a){
 case 'tab':category=k;term='';redrawPOS();$('#catalogPOS').scrollTop=0;break
 case 'drop':cart.splice(+k,1);if(!cart.length)discount=0;redrawPOS();break
 case 'pick':addItem(k);break
 case 'loose':case 'service':{
 let title=a==='loose'?'Produto avulso':'Serviço técnico'
 openDialog(title,`<form id="extra"><div class="fields">${fields('name:Descrição qty:Quantidade:n cost:Custo_unitário:n price:Preço_unitário:n').map(x=>field(x,{qty:1,cost:0})).join('')}</div><button class="primary">Adicionar ao carrinho</button></form>`)
 $('#extra').onsubmit=ev=>{ev.preventDefault();let x=Object.fromEntries(new FormData(ev.target));if(!x.name.trim()||!Number.isInteger(+x.qty)||+x.qty<1||+x.price<=0){ev.target.elements.namedItem('qty').min=1;ev.target.reportValidity();return}
 cart.push({kind:a,name:x.name.trim(),desc:title,price:cents(x.price),cost:cents(x.cost),qty:+x.qty,cut:0});modal.close();redrawPOS()};break}
 case 'addPay':tenders.push({method:ways.find(w=>!tenders.some(t=>t.method===w))||'Pix',plan:1,amount:Math.max(0,-balance().change)});paymentRows();break
 case 'removePay':tenders.splice(+k,1);paymentRows();break
 case 'download':downloadPDF(ticket);break
 case 'share':shareTicket();break
 case 'print':window.print();break
 }
})
const purchaseClauses=[
 '1. Procedência e titularidade. O vendedor declara ser o legítimo proprietário do aparelho ou estar autorizado a vendê-lo, de origem lícita, livre de furto, roubo, fraude, gravames e direitos de terceiros, salvo ressalvas expressamente registradas neste recibo.',
 '2. Bloqueios e restrições. O vendedor responde por qualquer bloqueio de IMEI, iCloud/Buscar, ativação, operadora, financiamento ou outra restrição decorrente de fato anterior à compra ou de ato do vendedor, ainda que identificada posteriormente.',
 '3. Regularização. O vendedor compromete-se a solucionar as restrições de sua responsabilidade. Se a regularização for inviável, deverá restituir o valor recebido, com devolução do aparelho quando legalmente possível, sem prejuízo das responsabilidades legais cabíveis.',
 '4. Aceite e quitação. Ao assinar, o vendedor confirma os dados, o recebimento do valor indicado e a ciência das declarações acima.'
];
function purchaseReceiptLines(x){
 const lines=[['eyebrow','CELLTECH PANAMBY'],['title',/iphone/i.test(x.model||x.name)?'RECIBO DE COMPRA DE IPHONE':'RECIBO DE COMPRA DE APARELHO'],['text','Rua Itapaiúna, 2960 · Vila Andrade · São Paulo | WhatsApp (11) 97703-0517'],['text','Nº '+x.id+'  |  Data: '+date(x.date)],['rule','VENDEDOR (DECLARANTE)'],['bold',x.client||'—'],['text','CPF: '+(x.cpf||'—')+'  |  Telefone: '+(x.phone||'—')],['rule','COMPRADORA'],['text','CellTech Panamby  |  Responsável: '+(x.seller||'—')],['rule','APARELHO ADQUIRIDO'],['bold',[x.model,x.capacity,x.color].filter(Boolean).join(' · ')||x.name],['text','IMEI: '+(x.imei||'—')+'  |  IMEI 2: '+(x.imei2||'—')],['total','Valor pago: '+money(x.amount)],['text','Forma de pagamento: '+(x.pay||'—')]];
 if(x.notes)lines.push(['text','Ressalvas / observações: '+x.notes]);
 lines.push(['rule','DECLARAÇÃO DE PROCEDÊNCIA E RESPONSABILIDADE'],...purchaseClauses.map(v=>['clause',v]),['signature','Assinatura do vendedor / declarante'],['signature','Assinatura do responsável pela CellTech Panamby'],['text','Documento comercial. Não substitui documento fiscal.']);
 return lines;
}
function receiptLines(x){
 if(x.purchase)return purchaseReceiptLines(x);
 const doc=x.docType||'RECIBO DE VENDA'
 const lines=[['eyebrow','C   /   CELLTECH PANAMBY'],['title',x.store||db.config[0].name],['text','Rua Itapaiúna, 2960 · Vila Andrade · São Paulo'],['text','WhatsApp (11) 97703-0517'],['rule',doc+'   Nº '+x.id+'   ·   '+date(x.date)],['text','Documento comercial · Não substitui documento fiscal'],['rule','CLIENTE'],['text','Nome: '+x.client],['text','Telefone: '+(x.phone||'—')],['text','CPF: '+(x.cpf||'—')],['text','Vendedor: '+(x.seller||find('staff',x.staff)?.name||'—')],['rule','ITENS']]
 for(let l of x.items||[{name:x.name,qty:x.qty||1,price:cents(x.amount/(x.qty||1)),cut:0,desc:find('stock',x.product)?.imei}]){
 lines.push(['bold',l.name+(l.desc?' · '+l.desc:'')],['text',l.qty+' x '+br(l.price)+(l.cut?'   desconto '+br(l.cut):'')+'   =   '+br(net(l))])
 }
 if(x.items)lines.push(['rule','Subtotal   '+br(x.subtotal)],['text','Descontos dos itens   '+br(x.cuts)+'   ·   Desconto geral   '+br(x.discount)])
 lines.push(['total','Total   '+money(x.amount)])
 for(let t of x.tenders||[{method:x.pay,amount:cents(x.amount)}]){
 let plan=t.plan||1,rest=t.amount%plan,base=Math.floor(t.amount/plan)
 lines.push(['text',t.method+'   '+br(t.amount)+(plan>1?'   ('+(plan-rest)+'x '+br(base)+(rest?' + '+rest+'x '+br(base+1):'')+')':'')])
 }
 if(x.change)lines.push(['bold','Troco   '+br(x.change)])
 if(x.purchaseSeller)lines.push(['text','Aparelho adquirido de: '+x.purchaseSeller])
 if(x.warranty)lines.push(['rule','Garantia: '+x.warranty+' dias'])
 if(x.kind==='purchase')lines.push(['text','Valor pago ao vendedor: '+money(x.cost)])
 if(x.notes)lines.push(['text','Observações: '+x.notes])
 return lines
}
function showTicket(x){
 ticket=x
 openDialog((x.kind==='os'?'Ordem de serviço #':x.purchase?'Compra #':'Venda #')+x.id,receiptHTML(x,x.docType||'RECIBO DE VENDA')+'<div class=\"tools\">'+posBtn('Baixar PDF','download','primary')+posBtn('Imprimir','print')+posBtn('WhatsApp / compartilhar','share')+'</div><small id=\"shareHint\">Revise os dados antes de compartilhar. Nenhum envio automático.</small>')
}
// PDF A4 local, fontes padrão WinAnsi, vários itens e páginas.
function wrapPurchasePDF(text,max){
 const chunks=[];let line='';
 for(let word of text.split(/\s+/)){
  while(word.length>max){if(line){chunks.push(line);line=''}chunks.push(word.slice(0,max));word=word.slice(max)}
  if(line&&line.length+word.length+1>max){chunks.push(line);line=''}
  line+=(line?' ':'')+word;
 }
 if(line)chunks.push(line);
 return chunks.length?chunks:[''];
}
// Native A4 purchase document. No image or font downloads; the PDF remains selectable and printable.
function purchasePDF(x){
 const os=x.kind==='os';
 const W=595,H=842,M=40,CW=W-2*M,ink='.13 .15 .18',muted='.34 .38 .43',gold='.88 .68 .16',border='.85 .87 .89',soft='.97 .975 .98',cream='.98 .95 .85',pages=[];
 let stream='',y=0;
 const clean=v=>String(v??'').normalize('NFC').replace(/[‒–—]/g,'-').replace(/[^\x20-\x7e\u00a0-\u00ff]/g,' ');
 const val=v=>v===undefined||v===null||String(v).trim()===''?'—':v;
 const width=(str,size,bold=false)=>Array.from(clean(str)).reduce((sum,c)=>sum+(/\s/.test(c)?.28:/[ilI1.,:;!'|]/.test(c)?.29:/[mwMW@%&]/.test(c)?.87:/[A-Z0-9]/.test(c)?.65:.56),0)*size*(bold?1.04:1);
 function wrap(text,w,size,bold=false){
  const lines=[];let line='';
  for(let word of clean(text).trim().split(/\s+/)){
   while(width(word,size,bold)>w){let n=1;while(n<word.length&&width(word.slice(0,n+1),size,bold)<=w)n++;if(line){lines.push(line);line=''}lines.push(word.slice(0,n));word=word.slice(n)}
   if(line&&width(line+' '+word,size,bold)>w){lines.push(line);line=''}
   line+=(line?' ':'')+word;
  }
  if(line)lines.push(line);return lines.length?lines:[''];
 }
 function rect(xp,top,w,h,color){stream+=color+' rg '+xp+' '+(H-top-h)+' '+w+' '+h+' re f\n'}
 function box(xp,top,w,h,fill=soft){rect(xp,top,w,h,fill);stream+=border+' RG .7 w '+xp+' '+(H-top-h)+' '+w+' '+h+' re S\n'}
 function text(txt,xp,top,size=10,bold=false,color=ink){
  const hex=Array.from(clean(txt),c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('');
  stream+=color+' rg BT /F'+(bold?2:1)+' '+size+' Tf '+xp+' '+(H-top-size)+' Td <'+hex+'> Tj ET\n';
 }
 function wrapped(txt,xp,top,w,size=10,bold=false,color=ink,gap=3){
  const lines=wrap(txt,w,size,bold);for(let i=0;i<lines.length;i++)text(lines[i],xp,top+i*(size+gap),size,bold,color);return top+lines.length*(size+gap);
 }
 function newPage(){
  if(stream)pages.push(stream);stream='';
  rect(0,0,W,H,'1 1 1');rect(M,26,CW,4,gold);
  rect(M,43,38,38,ink);text('C',M+8,44,29,true,'1 .79 .23');
  text('CellTech',M+49,43,22,true);text('P A N A M B Y',M+50,68,8.5,true,muted);
  text('Rua Itapaiúna, 2960 - Vila Andrade',M+300,43,9,false,muted);
  text('São Paulo - SP',M+300,55,9,false,muted);
  text('WhatsApp (11) 97703-0517',M+300,67,9,false,muted);
  rect(M,94,CW,.7,border);
  rect(M,804,CW,.7,border);
  text('Documento comercial. Não substitui documento fiscal.',M,812,8,false,muted);
  text('CellTech Panamby | Página '+(pages.length+1),M+345,812,8,false,muted);
  y=107;
  if(pages.length){text(os?'CONTINUAÇÃO DA ORDEM DE SERVIÇO':'CONTINUAÇÃO DO RECIBO DE COMPRA',M,y,12,true);y=wrapped('Nº '+x.id,M,y+17,CW,9,false,muted)+9}
 }
 const ensure=h=>{if(y+h>792)newPage()};
 const label=(t,xp,top)=>text(t,xp,top,8.2,true,muted);
 const heading=t=>{ensure(26);text(t,M,y,10.5,true,ink);rect(M,y+15,CW,.65,border);y+=23};
 const fHeight=(v,w)=>9+wrap(val(v),w,10.5,true).length*13.5+6;
 function field(l,v,xp,top,w){label(l,xp,top);return wrapped(val(v),xp,top+10,w,10.5,true,ink,3)+6}
 function cards(){
  const gap=12,w=(CW-gap)/2,pad=12;
  const left=[['Nome completo',x.client],['CPF',x.cpf],['Telefone',x.phone]],right=os?[['Empresa','CellTech Panamby'],['Responsável',x.seller],['Situação da OS',x.serviceStatus]]:[['Empresa','CellTech Panamby'],['Responsável pela compra',x.seller]];
  const height=Math.max(...[left,right].map(a=>31+a.reduce((n,[,v])=>n+fHeight(v,w-24),0)));
  ensure(height+12);for(const [j,a] of [left,right].entries()){
   const xp=M+j*(w+gap);box(xp,y,w,height);text(j?(os?'ATENDIMENTO':'COMPRADORA'):(os?'CLIENTE':'VENDEDOR / DECLARANTE'),xp+pad,y+12,9.5,true);
   let top=y+30;for(const[l,v]of a)top=field(l,v,xp+pad,top,w-24);
  }y+=height+13;
 }
 function deviceRow(fields){
  const w=CW/fields.length;
  const height=Math.max(...fields.map(([,v])=>fHeight(v,w-16)));
  ensure(height+3);
  fields.forEach(([l,v],i)=>field(l,v,M+i*w,y,w-16));y+=height+1;
 }
 function noteBlock(){
  if(!x.notes)return;heading(os?'OBSERVAÇÕES':'RESSALVAS / OBSERVAÇÕES');
  const lines=String(x.notes).split(/\r?\n/).flatMap(line=>wrap(line,CW,9.6));
  for(const l of lines){ensure(15);text(l,M,y,9.6,false,muted);y+=13}y+=8;
 }
 newPage();
 const title=os?'ORDEM DE SERVIÇO':/iphone/i.test(x.model||x.name)?'RECIBO DE COMPRA DE IPHONE':'RECIBO DE COMPRA DE APARELHO';
 y=wrapped(title,M,y,CW,20,true)+4;
 y=wrapped('Nº '+x.id+'   |   '+date(x.date),M,y,CW,10,false,muted)+12;
 cards();
 if(os){
  heading('APARELHO / PRODUTO');
  for(const line of wrap(val(x.device||x.name),CW,12,true)){ensure(18);text(line,M,y,12,true);y+=16}
  y+=9;
  heading('DESCRIÇÃO DO SERVIÇO');
  for(const line of String(val(x.serviceDescription)).split(/\r?\n/).flatMap(line=>wrap(line,CW,11))){ensure(17);text(line,M,y,11);y+=15}
  y+=12;
 }else{
  heading('APARELHO ADQUIRIDO');
  deviceRow([['Modelo',x.model||x.name],['Armazenamento',x.capacity],['Cor',x.color]]);
  deviceRow([['IMEI',x.imei],['IMEI 2',x.imei2]]);
 }
 const leftW=245,rightW=CW-leftW-32,amount=money(x.amount),amountSize=width(amount,22,true)>rightW?16:22,pay=os?x.paymentMethod:x.pay;
 const paymentH=Math.max(55,30+wrap(val(pay),leftW-24,11,true).length*14,26+wrap(amount,rightW,amountSize,true).length*(amountSize+3));
 ensure(paymentH+12);box(M,y,CW,paymentH,cream);rect(M,y,4,paymentH,gold);
 label(os?'Forma de pagamento informada':'Forma de pagamento',M+14,y+9);wrapped(val(pay),M+14,y+22,leftW-24,11.5,true);
 label(os?'Valor da OS':'Valor pago',M+leftW+10,y+9);wrapped(amount,M+leftW+10,y+20,rightW,amountSize,true);y+=paymentH+15;
 noteBlock();
 if(os){ensure(42);y+=6;y=wrapped('Esta ordem de serviço registra o atendimento e o valor informado. Não comprova pagamento e não substitui documento fiscal.',M,y,CW,9.5,false,muted)+12;}else{
 heading('DECLARAÇÃO DE PROCEDÊNCIA E RESPONSABILIDADE');
 for(const clause of purchaseClauses){
  const m=clause.match(/^(\d+\. [^.]+\.)\s+(.*)$/),intro=m?.[1]||'',body=m?.[2]||clause,lines=wrap(body,CW,9.5);
  ensure(15+lines.length*12+6);text(intro,M,y,10,true);y+=13;
  for(const l of lines){ensure(15);text(l,M,y,9.5,false,muted);y+=12}
  y+=5;
 }}
 const sigW=(CW-30)/2,sigs=[[os?'Assinatura do cliente':'Assinatura do vendedor / declarante',x.client],['Assinatura do responsável pela CellTech Panamby',x.seller]];
 ensure(42+Math.max(...sigs.map(([l,v])=>wrap(l,sigW,9,true).length*11+wrap(val(v),sigW,8.5).length*10.5)));
 y+=29;for(const [i,sig] of sigs.entries()){
  const xp=M+i*(sigW+30);rect(xp,y,sigW,.7,muted);
  const top=wrapped(sig[0],xp,y+7,sigW,9,true,ink,2);wrapped(val(sig[1]),xp,top,sigW,8.5,false,muted,2);
 }
 pages.push(stream);
 const objects=['','<< /Type /Catalog /Pages 2 0 R >>','','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'],kids=[];
 for(const p of pages){const n=objects.length;kids.push(n+' 0 R');objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+(n+1)+' 0 R >>','<< /Length '+p.length+' >>\nstream\n'+p+'endstream')}
 objects[2]='<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+kids.length+' >>';
 let pdf='%PDF-1.4\n',offsets='0000000000 65535 f \n';
 for(let i=1;i<objects.length;i++){offsets+=String(pdf.length).padStart(10,'0')+' 00000 n \n';pdf+=i+' 0 obj\n'+objects[i]+'\nendobj\n'}
 const start=pdf.length;
 return new TextEncoder().encode(pdf+'xref\n0 '+objects.length+'\n'+offsets+'trailer\n<< /Root 1 0 R /Size '+objects.length+' >>\nstartxref\n'+start+'\n%%EOF');
}
function pdfBytes(x){
 if(x.purchase||x.kind==='os')return purchasePDF(x);
 const objects=['','<< /Type /Catalog /Pages 2 0 R >>','','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>']
 const pages=[]
 let stream='',y=0
 function pageEnd(){
 const n=objects.length
 pages.push(n+' 0 R')
 objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${n+1} 0 R >>`,`<< /Length ${stream.length} >>\nstream\n${stream}endstream`)
 }
 for(let [type,line] of receiptLines(x)){
 const size=x.purchase?(type==='title'?18:type==='total'?15:type==='rule'||type==='bold'?11:10):(type==='title'?22:type==='total'?18:type==='eyebrow'?10:11)
 const cleaned=String(line).normalize('NFC').replace(/[\r\n\t]/g,' ').replace(/[^ -~\u00a0-\u00ff]/g,'-')
 const chunks=x.purchase?wrapPurchasePDF(cleaned,size===18?39:size===15?50:83):(cleaned.match(size>11?/.{1,22}/g:/.{1,52}/g)||[''])
 for(let str of chunks){
 if(y<(type==='signature'?100:68)){if(stream)pageEnd();stream='1 1 1 rg 0 0 595 842 re f\n1 .77 .16 rg 44 794 507 5 re f\n.35 .37 .4 rg BT /F1 9 Tf 44 29 Td (CellTech   /   #'+String(x.id).replace(/[^a-zA-Z0-9_-]/g,'')+'   /   '+(pages.length+1)+') Tj ET\n';y=756}
 if(type==='signature'){y-=15;stream+='.55 .57 .6 rg 44 '+(y+11)+' 300 1 re f\n';}
 if(type==='rule'){stream+='.88 .89 .91 rg 44 '+(y+6)+' 507 1 re f\n';y-=x.purchase?6:11}
 const hex=Array.from(str,c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('')
 stream+=`.09 .105 .13 rg BT /F${['text','clause','signature'].includes(type)?1:2} ${size} Tf 44 ${y} Td <${hex}> Tj ET\n`
 y-=size+(x.purchase?(type==='signature'?13:5):12)
 }
 }
 pageEnd();objects[2]='<< /Type /Pages /Kids ['+pages.join(' ')+'] /Count '+pages.length+' >>'
 let pdf='%PDF-1.4\n',offsets='0000000000 65535 f \n'
 for(let i=1;i<objects.length;i++){offsets+=String(pdf.length).padStart(10,'0')+' 00000 n \n';pdf+=i+' 0 obj\n'+objects[i]+'\nendobj\n'}
 const start=pdf.length
 return new TextEncoder().encode(pdf+'xref\n0 '+objects.length+'\n'+offsets+'trailer\n<< /Root 1 0 R /Size '+objects.length+' >>\nstartxref\n'+start+'\n%%EOF')
}
function ticketFile(x){return new File([pdfBytes(x)],'CellTech-'+x.id+'.pdf',{type:'application/pdf'})}
function downloadPDF(x){
 const a=document.createElement('a');a.href=URL.createObjectURL(ticketFile(x));a.download='CellTech-'+x.id+'.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
async function shareTicket(){
 const files=[ticketFile(ticket)]
 if(navigator.canShare?.({files})){try{await navigator.share({files,title:ticket.kind==='os'?'Ordem de serviço CellTech':'Recibo CellTech'});return}catch(e){if(e.name==='AbortError')return}}
 downloadPDF(ticket)
 $('#shareHint').innerHTML='Anexe o PDF baixado ao contato escolhido. <a href="https://wa.me/?text='+encodeURIComponent((ticket.kind==='os'?'Segue a ordem de serviço CellTech #':'Segue o recibo CellTech #')+ticket.id)+'" target="_blank" rel="noopener">Abrir WhatsApp ↗</a>'
}

