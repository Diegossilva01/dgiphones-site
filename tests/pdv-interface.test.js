'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..','celltech-novo',f),'utf8');
function panelContext(){
 const sandbox={document:{querySelector:()=>({addEventListener(){}}),addEventListener(){}},window:{addEventListener(){}},TextEncoder,console,Intl};
 vm.createContext(sandbox);
 vm.runInContext(read('caixa.js'),sandbox);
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
