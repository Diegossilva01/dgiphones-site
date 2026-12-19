'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..','celltech-novo',f),'utf8');
function panelContext(){
 const sandbox={document:{querySelector:()=>({addEventListener(){}}),addEventListener(){}},window:{addEventListener(){}},TextEncoder,console,Intl,URL,location:{origin:'https://www.celltechpanamby.com.br'}};
 vm.createContext(sandbox);
 vm.runInContext(read('caixa.js'),sandbox);
 vm.runInContext(read('modulos.js'),sandbox);
 vm.runInContext(read('painel.js').replace(/;\(async\(\)=>\{try\{const v=await api\('verificarToken'\).*$/m,''),sandbox);
 return {run:code=>vm.runInContext(code,sandbox),sandbox};
}
test('new panel maps real phone/product IDs without converting to numbers',()=>{
 const {run}=panelContext();
 assert.equal(run("stockRecord({'ID Estoque':'EST-ABC','Preço site':2500,'Valor de custo':'1.500,20'}).id"),'EST-ABC');
 assert.equal(run("stockRecord({'Valor de custo':'1.500,20'}).cost"),1500.20);
 assert.equal(run("productRecord({'ID Produto':'PROD-ABC',Quantidade:5,'Preço de venda':35}).qty"),5);
});
test('cash cart totals, stock check and exact cents',()=>{
 const {run}=panelContext();
 run(`db.stock=[{id:'EST-ABC',state:'Disponível',name:'iPhone',cost:1000,imei:'x'}];db.goods=[{id:'PROD-ABC',state:'Ativo',name:'Capa',qty:3,cost:10}];cart=[{kind:'stock',id:'EST-ABC',qty:1,name:'iPhone',imei:'x',price:150000,cost:100000,cut:10000},{kind:'goods',id:'PROD-ABC',qty:2,name:'Capa',price:3500,cost:1000,cut:0}];discount=500`);
 assert.equal(run('totalsPOS().total'),146500);
 assert.equal(run('validateCart(db)'),'');
 run('db.stock[0].state="Vendido"');
 assert.match(run('validateCart(db)'),/Saldo insuficiente/);
});
test('receipt is generated from the confirmed server response, including discounts and ID',()=>{
 const {run,sandbox}=panelContext();
 sandbox.sale={'ID Caixa':'PDV-abc','Data da venda':'19/12/2026','Nome do cliente':'Cliente','Funcionário responsável':'Equipe','Observações':'','totalCentavos':146500,'descontoGeralCentavos':500,'itens':[{descricao:'iPhone',quantidade:1,precoCentavos:150000,descontoCentavos:10000,garantiaDias:90,imei:'123'},{descricao:'Capa',quantidade:2,precoCentavos:3500,descontoCentavos:0,garantiaDias:0}],'pagamentos':[{'forma':'PIX','valorCentavos':146500,'parcelas':1}]};
 assert.equal(run('pdvReceipt(sale).amount'),1465);
 assert.equal(run('pdvReceipt(sale).id'),'PDV-abc');
 assert.match(run('receiptHTML(pdvReceipt(sale))'),/Garantia: 90 dias/);
 assert.match(run('receiptHTML(pdvReceipt(sale))'),/1\.465,00/);
 assert.ok(Buffer.from(run('pdfBytes(pdvReceipt(sale))')).toString('ascii').startsWith('%PDF-1.4'));
 assert.doesNotMatch(run('receiptHTML(pdvReceipt(sale))'),/Demonstração/);
});
test('production UI does not use demo persistence or passwords on storage',()=>{
 for(const f of ['painel.js','caixa.js','app.js'])assert.doesNotMatch(read(f),/\b(?:saveDB|readDB|localStorage)\b/);
 assert.match(read('caixa.js'),/cadastrarVendaPDV/);
 assert.match(read('painel.js'),/verificarToken/);
 assert.match(read('app.js'),/fetch\('\/api\/produtos'/);
 assert.match(read('app.js'),/if\(!liveHost\)/);
});
test('legacy accessory receipts retain original ID, quantity, price and warranty',()=>{
 const {run,sandbox}=panelContext();
 sandbox.receipt={'ID Nota':'RECIBO-OLD','Data da venda':'19/12/2026','Nome do cliente':'Cliente','Acessório vendido':'Capas','Quantidade':2,'Valor total':50,'Garantia (dias)':30,'Forma de pagamento':'PIX'};
 assert.equal(run("legacyReceipt('accessory',receipt).id"),'RECIBO-OLD');
 assert.equal(run("legacyReceipt('accessory',receipt).amount"),50);
 assert.equal(run("legacyReceipt('accessory',receipt).qty"),2);
 assert.match(run("receiptHTML(legacyReceipt('accessory',receipt))"),/Garantia: 30 dias/);
});
test('existing accessory receipt history returns only own records for employees',async()=>{
 const db=require('../lib/db'),action=require('../api/interna')._internals.action,old=db.rows;
 db.rows=async(c)=>{assert.equal(c,'RecibosAcessorios');return [{'ID Nota':'OLD1','ID Funcionário':'F1'},{'ID Nota':'OLD2','ID Funcionário':'F2'}]};
 try{
  assert.equal((await action('listarRecibosAcessorios',{}, {id:'F1',perfil:'Funcionário'})).recibos.length,1);
  assert.equal((await action('listarRecibosAcessorios',{}, {id:'A',perfil:'Administrador'})).recibos.length,2);
 }finally{db.rows=old}
});

test('PDV production route enabled unless explicitly disabled, not on preview',async()=>{
 const action=require('../api/interna')._internals.action,u={id:'A',perfil:'Administrador'},old=process.env.CELLTECH_PDV_ENABLED,env=process.env.VERCEL_ENV;
 try{delete process.env.CELLTECH_PDV_ENABLED;process.env.VERCEL_ENV='preview';assert.equal((await action('statusPDV',{},u,'preview.vercel.app')).habilitado,false);assert.equal((await action('statusPDV',{},u,'www.celltechpanamby.com.br')).habilitado,true);process.env.CELLTECH_PDV_ENABLED='0';assert.equal((await action('statusPDV',{},u,'www.celltechpanamby.com.br')).habilitado,false);}finally{if(old===undefined)delete process.env.CELLTECH_PDV_ENABLED;else process.env.CELLTECH_PDV_ENABLED=old;if(env===undefined)delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=env;}
});

test('Caixa prefers Neon photos to external URLs and preserves alternative photos',()=>{
 const {run}=panelContext(),id='c65bd8c3-49c4-4c04-9896-01b1142d271c';
 assert.match(run("thumb(stockRecord({'ID Estoque':'E','Foto ID':'"+id+"',Modelo:'iPhone'}))"),new RegExp('src="/api/foto[?]id='+id+'"'));
 assert.match(run(`thumb(stockRecord({'Fotos URLs':'["https://drive.google.com/example","/api/foto?id=${id}"]','Foto URL':'https://example.com/second'}))`),new RegExp('src="/api/foto[?]id='+id+'"'));
 assert.doesNotMatch(run("thumb(stockRecord({'Foto URL':'javascript:alert(1)'}))"),/javascript:/);
 assert.match(run("thumb(stockRecord({Modelo:'iPhone 13'}))"),/photoFallback art13.*Imagem ilustrativa/);
 assert.match(run("thumb(stockRecord({Modelo:'iPhone 15 Pro Max'}))"),/photoFallback artPro.*Imagem ilustrativa/);
});
test('failed photos try the next real photo then show the labeled illustration',()=>{
 const {run,sandbox}=panelContext(),fallback={hidden:true};
 sandbox.img={dataset:{sources:'["/api/foto?id=first","https://example.com/second"]',index:'0'},hidden:false,parentElement:{querySelector:()=>fallback}};
 run('retryPhoto(img)');assert.equal(sandbox.img.src,'https://example.com/second');assert.equal(fallback.hidden,true);
 run('retryPhoto(img)');assert.equal(sandbox.img.hidden,true);assert.equal(fallback.hidden,false);
});
test('payments render directly from existing authenticated API, no embedded login',async()=>{
 const {run,sandbox}=panelContext();
 sandbox.pay={itens:[{id:'A',nome:'Pessoa exemplo',totalPagar:1200,salarioCalculado:1000,comissaoCalculada:200}],resumo:{salariosLiquidos:1000,comissoes:200,valeRefeicao:0,totalPagar:1200},dataPagamentoBR:'05/01/2027'};
 await run("user={perfil:'Administrador'};shell=(html)=>{globalThis.rendered=html};api=async a=>a==='listarFinanceiroEquipe'?pay:{vales:[]};renderNative('payroll',generation)");
 assert.match(sandbox.rendered,/Pessoa exemplo/);assert.match(sandbox.rendered,/1\.200,00/);assert.doesNotMatch(sandbox.rendered,/iframe|gestao.html/);
});

test('Celulares lists only available phones and preserves original record indexes',()=>{
 const {run,sandbox}=panelContext(),results={};
 sandbox.document.querySelector=()=>results;
 run("page='stock';db.stock=[{name:'iPhone Vendido',state:'Vendido'},{name:'iPhone Disponivel',state:'Disponível'},{name:'iPhone Inativo',state:'Inativo'}];activeData=db.stock;drawResults()");
 assert.match(results.innerHTML,/iPhone Disponivel/);
 assert.doesNotMatch(results.innerHTML,/iPhone Vendido|iPhone Inativo/);
 assert.equal(run('db.stock.length'),3);
 run("query='vendido';drawResults()");assert.doesNotMatch(results.innerHTML,/iPhone Vendido/);
});
test('Nova compra renders all purchase fields inline, without a second open-form button',async()=>{
 const {run,sandbox}=panelContext(),node={};
 sandbox.document.querySelector=()=>node;
 await run("page='purchase';shell=html=>{globalThis.rendered=html};renderNative('purchase',generation)"); 
 assert.match(sandbox.rendered,/<form id="nativeForm">/);
 assert.match(sandbox.rendered,/name="nome"/);
 assert.match(sandbox.rendered,/name="imei"/);
 assert.match(sandbox.rendered,/name="fotosData"[^>]*multiple/);
 assert.match(sandbox.rendered,/<button class="primary">Cadastrar compra<\/button>/);
 assert.doesNotMatch(sandbox.rendered,/data-act="native:purchase/);
});
test('public storefront renders the complete photo list with selectable thumbnails',()=>{
 const nodes=new Map();const get=x=>{if(!nodes.has(x))nodes.set(x,{});return nodes.get(x)};
 const sandbox={document:{querySelector:get,querySelectorAll:()=>[],addEventListener(){}},window:{addEventListener(){}},location:{origin:'https://www.celltechpanamby.com.br',hostname:'www.celltechpanamby.com.br'},URL,Intl};
 vm.createContext(sandbox);vm.runInContext(read('app.js').replace(/\nrender\(\)\nrefresh\(\)\s*$/,''),sandbox);
 const run=x=>vm.runInContext(x,sandbox);
 run("globalThis.p=catalogEntry({id:'E',modelo:'iPhone 15',preco:2100,fotos:['/api/foto?id=one','/api/foto?id=two','/api/foto?id=three','/api/foto?id=one','javascript:alert(1)'],foto:'/api/foto?id=one'},0)");
 assert.equal(run('p.photos.length'),3);
 const card=run('product(p)'),d=run('detail(p)');
 for(const [i,id] of ['one','two','three'].entries()){
  assert.match(card,new RegExp('id='+id));assert.match(d,new RegExp('id='+id));assert.ok(card.includes('#produto/E/'+i));
 }
 assert.match(card,/3 fotos/);
 assert.match(card,/<span class="pixPrice"><strong>R\$[^<]*2\.100,00<\/strong><span class="pixLabel">no Pix<\/span>/);
 assert.match(card,/class="installmentPrice"/);
 assert.match(d,/class="price pixPrice"/);
 assert.match(read('style.css'),/\.pixPrice\{[^}]*color:#087447/);
 assert.match(d,/Foto 1 de 3/);
 run('selectPhoto(p,2)');assert.match(get('#galleryMain').innerHTML,/id=three/);assert.equal(get('#galleryCaption').textContent,'Foto 3 de 3');
 run('selectPhoto(p,3)');assert.match(get('#galleryMain').innerHTML,/id=one/);
 assert.doesNotMatch(d,/javascript:/);
 assert.match(run("detail(catalogEntry({id:'N',modelo:'iPhone 13',preco:1000},0))"),/Imagem ilustrativa/);
});

test('public storefront includes all published categories, but respects hidden stock',()=>{
 const sandbox={document:{querySelector:()=>({}),querySelectorAll:()=>[],addEventListener(){}},window:{addEventListener(){}},location:{origin:'https://www.celltechpanamby.com.br',hostname:'www.celltechpanamby.com.br'},URL,Intl};
 vm.createContext(sandbox);vm.runInContext(read('app.js').replace(/\nrender\(\)\nrefresh\(\)\s*$/,''),sandbox);
 const run=x=>vm.runInContext(x,sandbox);
 const list=run("visibleCatalog([...Array.from({length:6},(_,i)=>({id:i,modelo:'iPhone',categoria:'iPhone',preco:2000,status:'Publicado'})),{id:'R',modelo:'Redmi Note 13',categoria:'Acessório',preco:1200,status:'Publicado'},...Array.from({length:4},(_,i)=>({id:'H'+i,modelo:'Oculto',preco:1000,status:'Oculto'}))])");
 assert.equal(list.length,7);
 assert.equal(list[6].name,'Redmi Note 13');
 assert.equal(list[6].img,null);
 assert.match(run("detail(catalogEntry({id:'R',modelo:'Redmi',preco:1000},0))"),/Sem foto cadastrada/);
});

test('Celulares shows actual storefront publication status instead of redundant availability',()=>{
 const {run,sandbox}=panelContext(),results={};
 sandbox.document.querySelector=()=>results;
 run("page='stock';db.stock=['Publicado','Oculto','Reservado',''].map((status,i)=>stockRecord({'ID Estoque':String(i),Modelo:'iPhone',Status:'Disponível','Status site':status}));activeData=db.stock;drawResults()");
 assert.match(results.innerHTML,/<th>Status no site<\/th>/);
 for(const [label,color] of [['Publicado','published'],['Oculto','hidden'],['Reservado','reserved']])assert.ok(results.innerHTML.includes('class="tag siteStatus '+color+'">'+label+'</span>'));
 assert.doesNotMatch(results.innerHTML,/class="tag">Disponível/);
});

test('purchase history and all sales render from the existing API without a reference error',async()=>{
 const {run,sandbox}=panelContext(),results={};
 sandbox.document.querySelector=()=>results;
 sandbox.fixtures={
  listarCompras:{compras:[{'ID Compra':'C1','Data da compra':'19/12/2026','Nome do vendedor':'Vendedor exemplo',Modelo:'iPhone 13','Valor da compra':1000,'ID Funcionário':'A'}]},
  listarVendas:{vendas:[{'ID Venda':'V1','Data da venda':'19/12/2026','Nome do cliente':'Cliente exemplo',Modelo:'iPhone 14','Valor da venda':1500,'ID Funcionário':'A'},{'ID Venda':'V2','ID Caixa':'PDV-1',Modelo:'Espelho'}]},
  listarVendasPDV:{vendas:[{'ID Caixa':'PDV-1','Data da venda':'19/12/2026','Nome do cliente':'Cliente PDV',Modelo:'iPhone 15 + Capa','Valor da venda':2000},{'ID Caixa':'PDV-2',Modelo:'Cabo','Valor da venda':50,'Status Venda':'Estornada'}]},
  listarRecibosAcessorios:{recibos:[{'ID Nota':'R1','Acessório vendido':'Película','Valor total':35}]}
 };
 run("user={id:'A',perfil:'Administrador'};pdv=true;api=async a=>fixtures[a];shell=html=>{globalThis.rendered=html};page='history'");
 await run('render()');
 assert.match(results.innerHTML,/Vendedor exemplo/);
 assert.match(results.innerHTML,/iPhone 13/);
 assert.match(results.innerHTML,/native:editPurchase:0/);
 run("page='sales'");
 await run('render()');
 for(const label of ['iPhone 14','iPhone 15 + Capa','Película','Estornada','Estornar','native:editSale:2'])assert.ok(results.innerHTML.includes(label),label);
 assert.doesNotMatch(results.innerHTML,/Espelho/);
 assert.doesNotMatch(sandbox.rendered,/Não foi possível carregar/);
 run("user={id:'F',perfil:'Funcionário'};drawResults()");
 assert.doesNotMatch(results.innerHTML,/native:editSale|Estornar|Excluir/);
});
test('quote final step saves to the existing CRM API before automatically opening prefilled WhatsApp',async()=>{
 const nodes=new Map(),get=x=>{if(!nodes.has(x))nodes.set(x,{});return nodes.get(x)};
 const calls=[],redirects=[],button={},status={};const form={elements:{nome:{value:'Cliente exemplo'},telefone:{value:'11999999999'}},querySelector:s=>s.includes('button')?button:status};
 let fail=true;
 const sandbox={form,document:{querySelector:get,querySelectorAll:()=>[],addEventListener(){}},window:{addEventListener(){}},location:{origin:'https://www.celltechpanamby.com.br',hostname:'www.celltechpanamby.com.br',pathname:'/cotacao.html',search:'?utm_source=google&gclid=example',assign:u=>redirects.push(u)},navigator:{userAgent:'Test'},crypto:{randomUUID:()=> 'test-id'},URL,URLSearchParams,Intl,fetch:async(url,opts)=>{calls.push({url,body:JSON.parse(opts.body)});return fail?{ok:false,json:async()=>({sucesso:false,mensagem:'Falha'})}:{ok:true,json:async()=>({sucesso:true,idCotacao:'COT-test-id'})}}};
 vm.createContext(sandbox);vm.runInContext(read('app.js').replace(/\nrender\(\)\nrefresh\(\)\s*$/,''),sandbox);
 const run=x=>vm.runInContext(x,sandbox);
 run("forms.vender={a:['iPhone 15','128 GB','Azul','Sim, liga normalmente',['Tela perfeita'],['Traseira perfeita'],'Acima de 80%',['Nenhuma peça']],step:8}");
 assert.match(run('flow(false)'),/id="quoteContact"/);
 assert.doesNotMatch(run('flow(false)'),/Preparar mensagem/);
 await run('sendQuote(form,forms.vender)');
 assert.equal(redirects.length,0); assert.equal(button.disabled,false);assert.equal(status.textContent,'Falha');
 fail=false;await run('sendQuote(form,forms.vender)');
 assert.equal(calls.length,2);assert.equal(calls[1].body.idCotacao,calls[0].body.idCotacao);
 assert.equal(calls[1].body.acao,'receberCotacaoSite');assert.equal(calls[1].body.utm_source,'google');assert.equal(calls[1].body.modelo,'iPhone 15');assert.equal(calls[1].body.tela,'Tela perfeita');
 assert.equal(redirects.length,1);const u=new URL(redirects[0]);assert.equal(u.hostname,'wa.me');assert.equal(u.pathname,'/5511960688383');
 for(const v of ['Cliente exemplo','11999999999','iPhone 15','128 GB','Tela perfeita','COT-test-id'])assert.ok(u.searchParams.get('text').includes(v));
 assert.match(form.outerHTML,/Cotação registrada/);
 await run('sendQuote(form,forms.vender)');assert.equal(calls.length,2);
});
test('purchase receipt has complete seller and device identification, declarations, signatures and valid PDF',()=>{
 const {run,sandbox}=panelContext();
 sandbox.record={'ID Compra':'COMPRA-EXEMPLO','Data da compra':'19/12/2026','Nome do vendedor':'Vendedor exemplo',CPF:'000.000.000-00',Telefone:'11999999999',Modelo:'iPhone 15',Armazenamento:'128GB',Cor:'Azul',IMEI:'000000000000001','IMEI 2':'000000000000002','Valor da compra':2000,'Forma de pagamento':'PIX','Funcionário responsável':'Equipe'};
 const html=run("receiptHTML(legacyReceipt('purchase',record))");
 for(const label of ['RECIBO DE COMPRA DE IPHONE','Vendedor exemplo','000000000000001','000000000000002','PROCEDÊNCIA','iCloud/Buscar','Bloqueios e restrições','Assinatura do vendedor','Assinatura do responsável','2.000,00'])assert.ok(html.includes(label),label);
 const pdf=Buffer.from(run("pdfBytes(legacyReceipt('purchase',record))"));
 assert.ok(pdf.toString('ascii').startsWith('%PDF-1.4'));
 const decoded=[...pdf.toString('ascii').matchAll(/<([0-9a-f]+)> Tj/g)].map(m=>Buffer.from(m[1],'hex').toString('latin1')).join(' ');
 for(const label of ['PROCEDÊNCIA','iCloud/Buscar','Assinatura do vendedor','Assinatura do responsável','Valor pago'])assert.ok(decoded.includes(label),label);
 assert.doesNotMatch(run("receiptHTML(legacyReceipt('sale',record))"),/DECLARAÇÃO DE PROCEDÊNCIA/);
});
test('new purchase opens the saved purchase receipt when history loads',async()=>{
 const {run,sandbox}=panelContext(),results={};sandbox.document.querySelector=()=>results;
 run("user={id:'A',perfil:'Administrador'};page='history';pendingPurchaseReceipt='C1';api=async()=>({compras:[{'ID Compra':'C1',Modelo:'iPhone 15','Valor da compra':1234}]});shell=()=>{};showTicket=x=>{globalThis.opened=x}");
 await run('render()');assert.equal(sandbox.opened.id,'C1');assert.equal(sandbox.opened.amount,1234);assert.equal(sandbox.opened.purchase,true);assert.equal(run('pendingPurchaseReceipt'),null);
});

test('produtos e acessórios mostram cadastro e edição para perfil autorizado, sem depender do estoque de celulares',async()=>{
 const {run,sandbox}=panelContext();
 const result={innerHTML:''};sandbox.document.querySelector=s=>s==='#results'?result:{addEventListener(){}};
 run("user={id:'A',perfil:'Administrador'};pdv=true;page='goods';api=async a=>{if(a!=='listarProdutosPDV')throw Error('Consulta indevida');return {produtos:[{'ID Produto':'PROD-1',Descricao:'Cabo',Quantidade:3,Status:'Ativo','Preço de venda':30}]}};shell=(html,extra)=>{globalThis.rendered=html;globalThis.extra=extra}");
 await run('render()');
 assert.match(sandbox.extra,/data-act="newProduct".*Cadastrar produto/);
 assert.match(result.innerHTML,/data-act="product:PROD-1".*Editar/);
 run("user={id:'F',perfil:'Funcionário'};drawResults()");
 assert.match(result.innerHTML,/data-act="product:PROD-1".*Editar/);
 await run('render()');assert.match(sandbox.extra,/data-act="newProduct".*Cadastrar produto/);
 run("user={id:'R',perfil:'Revendedor'};drawResults()");
 assert.doesNotMatch(result.innerHTML,/data-act="product:/);
});

test('comissões aprovadas, negadas e pendentes têm cores distintas',async()=>{
 const {run,sandbox}=panelContext();
 await run("user={perfil:'Administrador'};shell=html=>{globalThis.rendered=html};api=async()=>({percentual:2,resumo:{total:3,pendentes:1,aprovadas:1,negadas:1},vendas:['Aprovada','Negada','Pendente'].map(statusComissao=>({statusComissao,modelo:'iPhone',valor:100}))});renderNative('commission',generation)");
 assert.match(sandbox.rendered,/<span class="tag green">Aprovada<\/span>/);
 assert.match(sandbox.rendered,/<span class="tag negative">Negada<\/span>/);
 assert.match(sandbox.rendered,/<span class="tag amber">Pendente<\/span>/);
});

test('parcelamento mostra 12 opções, mantém o preço de cartão e reconcilia centavos',()=>{
 const sandbox={document:{querySelector:()=>({}),querySelectorAll:()=>[],addEventListener(){}},window:{addEventListener(){}},location:{origin:'https://www.celltechpanamby.com.br',hostname:'www.celltechpanamby.com.br'},URL,Intl};
 vm.createContext(sandbox);vm.runInContext(read('app.js').replace(/\nrender\(\)\nrefresh\(\)\s*$/,''),sandbox);
 const run=x=>vm.runInContext(x,sandbox);
 run("globalThis.p=catalogEntry({id:'A',modelo:'iPhone 16',armazenamento:'128GB',preco:3300,status:'Publicado'},0)");
 assert.equal(run('p.monthly'),313.5);
 assert.match(run('product(p)'),/<details class="installmentDetails"><summary class="viewInstallments">Ver parcelas/);
 assert.match(run('detail(p)'),/<details class="installmentDetails"><summary class="viewInstallments">Ver parcelas/);
 assert.doesNotMatch(read('app.js'),/case 'installments':/);
 assert.equal(run('installmentsHTML(p)').match(/class="installmentRow [^"]*"/g).length,12);
 assert.match(run('installmentsHTML(p)'),/313,50/);
 assert.equal(run('installmentPlan(p,1).total'),376200);
 assert.ok(run("Array.from({length:12},(_,i)=>installmentPlan({pix:3299.99},i+1)).every(({n,part,last,total})=>part*(n-1)+last===total)"));
});

test('gráfico de faturamento mostra data e valor exato, inclusive dias sem vendas',()=>{
 const {run}=panelContext();
 const markup=run("revenueChart([{data:'18/12',faturamento:2148.19},{data:'19/12',faturamento:0}])");
 assert.match(markup,/18\/12 · Faturamento: R\$[^"]*2\.148,19/);
 assert.match(markup,/19\/12 · Faturamento: R\$[^"]*0,00/);
 assert.equal((markup.match(/class="chartTip"/g)||[]).length,2);
 assert.match(markup,/class="chartDay" aria-label=/);
 assert.match(read('painel.css'),/chartDay:hover \.chartTip/);
});

test('indicadores e status do painel recebem cores sem alterar os valores',()=>{
 const {run}=panelContext();
 assert.match(run("cards([['Faturamento hoje','R$ 2.148,00'],['Lucro no mês','-R$ 10,00'],['Pendentes',2],['Estoque disponível',11]])"),/tone-teal[\s\S]*2\.148,00[\s\S]*tone-danger[\s\S]*tone-warning[\s\S]*tone-neutral/);
 assert.equal(run("new Set(['Faturamento hoje','Faturamento do mês','Lucro no mês','Estoque disponível','Vendas no mês','Ticket médio','Compras no mês'].map(t=>metricTone(t,1))).size"),7);
 assert.match(run("tag('Ativo')"),/tone-positive/);
 assert.match(run("tag('Inativo')"),/tone-danger/);
 assert.match(run("tag('Pendente')"),/tone-warning/);
 assert.match(read('painel.css'),/--positive-bg:#e7f7ee/);
 assert.match(read('painel.css'),/body\.dark\{--positive:/);
});

test('edição de celulares permite alterar memória e envia o armazenamento selecionado',async()=>{
 const {run,sandbox}=panelContext();
 run("db.stock=[stockRecord({'ID Estoque':'EST-1',Armazenamento:'128GB','Preço site':2000})];nativeForm=(title,spec,data,submit)=>{globalThis.form={title,spec,data,submit}};api=async(a,d)=>{globalThis.saved={a,d}};stockForm(0)");
 assert.equal(sandbox.form.data.armazenamento,'128 GB');
 assert.ok(sandbox.form.spec.find(x=>x[0]==='armazenamento')[2].includes('1 TB'));
 await run("form.submit({armazenamento:'256 GB'})");
 assert.equal(sandbox.saved.a,'atualizarProdutoSite');
 assert.equal(sandbox.saved.d.idEstoque,'EST-1');
 assert.equal(sandbox.saved.d.armazenamento,'256 GB');
});
test('vitrine exibe corretamente capacidades GB e TB',()=>{
 const sandbox={document:{querySelector:()=>({}),querySelectorAll:()=>[],addEventListener(){}},window:{addEventListener(){}},location:{origin:'https://www.celltechpanamby.com.br',hostname:'www.celltechpanamby.com.br'},URL,Intl};
 vm.createContext(sandbox);vm.runInContext(read('app.js').replace(/\nrender\(\)\nrefresh\(\)\s*$/,''),sandbox);
 const run=x=>vm.runInContext(x,sandbox);
 assert.equal(run("storageGB('1 TB')"),1024);
 assert.equal(run("storageLabel(storageGB('2TB'))"),'2 TB');
 assert.match(run("product(catalogEntry({id:'1',modelo:'iPhone',armazenamento:'1TB',preco:1000},0))"),/1 TB ·/);
 assert.match(run("detail(catalogEntry({id:'2',modelo:'iPhone',armazenamento:'256GB',preco:1000},0))"),/256 GB ·/);
});

test('ordem de serviço profissional tem identificação, serviço, status, valor e assinaturas, sem comprovar pagamento',()=>{
 const {run,sandbox}=panelContext();
 sandbox.os={'ID OS':'OS-EXEMPLO','Data da OS':'19/12/2026','Nome do cliente':'Cliente exemplo',CPF:'000.000.000-00',Telefone:'11999999999','Aparelho / produto':'iPhone 15 Pro','Descrição do serviço':'Substituição de tela e teste de funcionamento.',Valor:450,'Custo da peça / serviço':150,'Forma de pagamento':'PIX','Funcionário responsável':'Equipe',Status:'Em manutenção','Observações':'Verificar sensores.'};
 const html=run("receiptHTML(legacyReceipt('os',os))"),pdf=Buffer.from(run("pdfBytes(legacyReceipt('os',os))"));
 const decoded=[...pdf.toString('ascii').matchAll(/<([0-9a-f]+)> Tj/g)].map(m=>Buffer.from(m[1],'hex').toString('latin1')).join(' ');
 for(const label of ['ORDEM DE SERVIÇO','Cliente exemplo','iPhone 15 Pro','Substituição de tela','Em manutenção','Valor da OS','450,00','Assinatura do cliente','Não comprova pagamento','Verificar sensores.']){assert.ok(html.includes(label),label);assert.ok(decoded.includes(label),label)}
 assert.doesNotMatch(html,/Custo da peça|150,00|DECLARAÇÃO DE PROCEDÊNCIA/);
 assert.doesNotMatch(decoded,/Custo da peça|150,00|DECLARAÇÃO DE PROCEDÊNCIA/);
 assert.match(pdf.toString('ascii'),/\/Count 1 >>/);
 sandbox.os['Descrição do serviço']='Descrição longa. '.repeat(600)+' FIM DO SERVIÇO';
 const longPdf=Buffer.from(run("pdfBytes(legacyReceipt('os',os))")).toString('ascii');
 assert.match(longPdf,/\/Count [2-9][0-9]* >>/);
 assert.ok([...longPdf.matchAll(/<([0-9a-f]+)> Tj/g)].map(m=>Buffer.from(m[1],'hex').toString('latin1')).join(' ').includes('FIM DO SERVIÇO'));
});

test('aba financeiro assistência mostra lucro das OS separado dos serviços do caixa',async()=>{
 const {run,sandbox}=panelContext();
 sandbox.report={resumo:{faturamento:500,custo:200,lucro:300,concluidas:1,emAberto:1,semCusto:0},resumoAvulsos:{faturamento:120,custo:20,lucro:100,concluidas:1},ordens:[{id:'OS-1',date:'2026-12-19',description:'Tela',status:'Entregue',revenue:500,cost:200,profit:300}],avulsos:[{id:'PDV-1',date:'2026-12-19',description:'Película',status:'Venda registrada',revenue:120,cost:20,profit:100}]};
 run("user={perfil:'Administrador'};api=async a=>{if(a!=='financeiroAssistencia')throw Error(a);return report};shell=html=>{globalThis.rendered=html}");
 await run("renderNative('serviceFinance',generation)");
 assert.match(sandbox.rendered,/Lucro bruto das OS/);assert.match(sandbox.rendered,/300,00/);assert.match(sandbox.rendered,/Lucro bruto avulso/);assert.match(sandbox.rendered,/100,00/);
 assert.match(sandbox.rendered,/não somamos/);assert.match(sandbox.rendered,/OS-1/);assert.match(sandbox.rendered,/PDV-1/);
});
