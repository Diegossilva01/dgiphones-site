'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const pdv=require('../lib/pdv');
const user={id:'FUNC-1',nome:'Funcionário demonstração',perfil:'Funcionário'};
const admin={id:'ADMIN-1',nome:'Administrador demonstração',perfil:'Administrador'};
const phone={'ID Estoque':'PHONE-1',Modelo:'iPhone 15',Armazenamento:'128GB',Cor:'Azul',IMEI:'000000000000001','Valor de custo':1800,Status:'Disponível','Status site':'Publicado'};
const product={'ID Produto':'PROD-1',Descricao:'Capa',Quantidade:4,'Valor de custo':20,'Preço de venda':50,Status:'Ativo',Versao:'v1'};
const sample=()=>({idempotencia:crypto.randomUUID(),nome:'Cliente demonstração',cpf:'52998224725',telefone:'',itens:[
  {tipo:'celular',idEstoque:'PHONE-1',quantidade:1,precoCentavos:250000},
  {tipo:'produto',idEstoque:'PROD-1',quantidade:2,precoCentavos:5000},
  {tipo:'servico',descricao:'Serviço avulso',quantidade:1,precoCentavos:3000,custoCentavos:500},
],descontoGeralCentavos:1000,pagamentos:[{forma:'PIX',valorCentavos:200000},{forma:'Crédito',valorCentavos:62000,parcelas:2}]});
function fake(){
  const tables=new Map([['Estoque',new Map([['PHONE-1',structuredClone(phone)]])],['EstoqueProdutosPDV',new Map([['PROD-1',structuredClone(product)]])]]);
  const tab=name=>{if(!tables.has(name))tables.set(name,new Map());return tables.get(name)};
  let calls=0;
  const db={clean:r=>{const{_key,_linha,...data}=r;return structuredClone(data)},get:async(n,id)=>structuredClone(tab(n).get(id)),rows:async n=>[...tab(n).values()].map(x=>structuredClone(x)),
    add:async(n,k,d)=>{if(tab(n).has(k))return [];tab(n).set(k,structuredClone(d));return [{record_key:k}]},
    query:async (sql,args)=>{
      calls++;if(sql.startsWith('UPDATE ct_records SET data=$3::jsonb')){const [collection,key,data,previous]=args;if(JSON.stringify(tab(collection).get(key))!==previous)return [];tab(collection).set(key,JSON.parse(data));return [{record_key:key}];}if(sql===pdv.UPDATE_GROUP_SQL){const changes=JSON.parse(args[0]);if(changes.some(e=>JSON.stringify(tab(e.collection).get(e.record_key))!==JSON.stringify(e.previous)))return [];for(const e of changes)tab(e.collection).set(e.record_key,e.replacement);return changes.map(e=>({record_key:e.record_key}));}assert.equal(sql,pdv.SQL);
      const [expected,id,head,mirrors]=[JSON.parse(args[0]),args[1],JSON.parse(args[2]),JSON.parse(args[3])];
      if(expected.some(e=>JSON.stringify(tab(e.collection).get(e.record_key))!==JSON.stringify(e.previous)))return [];
      if(tab('VendasPDV').has(id))throw Error('duplicate key');
      tab('VendasPDV').set(id,head);
      for(const e of expected)tab(e.collection).set(e.record_key,e.replacement);
      for(const m of mirrors)tab(m.collection).set(m.record_key,m.data);
      return [{record_key:id,stock_count:expected.length,legacy_count:mirrors.length}];
    }};
  return {db,tab,calls:()=>calls};
}
test('centavos, desconto geral e pagamento dividido reconciliam',()=>{
 const n=pdv.normalizeSale(sample());
 assert.equal(n.totalCentavos,262000);
 assert.equal(n.itens.reduce((s,x)=>s+x.totalCentavos,0),n.totalCentavos);
 assert.equal(n.itens.reduce((s,x)=>s+x.descontoGeralCentavos,0),1000);
 assert.equal(n.pagamentos.reduce((s,p)=>s+p.valorCentavos,0),n.totalCentavos);
});
test('bloqueia valores fracionados, pagamentos incompletos e CPF inválido',()=>{
 let d=sample();d.itens[0].precoCentavos=12.5;assert.throws(()=>pdv.normalizeSale(d));
 d=sample();d.pagamentos[0].valorCentavos--;assert.throws(()=>pdv.normalizeSale(d),/soma/);
 d=sample();d.cpf='';assert.throws(()=>pdv.normalizeSale(d),/CPF/);
});
test('venda mista persiste um recibo, baixa estoque e mantém comissão de celular',async()=>{
 const {db,tab,calls}=fake(),d=sample();
 const result=await pdv.createSale(db,d,user);
 assert.equal(result.venda.totalCentavos,262000);assert.equal(result.venda.itens.length,3);
 assert.equal(tab('Estoque').get('PHONE-1').Status,'Vendido');
 assert.equal(tab('Estoque').get('PHONE-1')['Status site'],'Vendido');
 assert.equal(tab('EstoqueProdutosPDV').get('PROD-1').Quantidade,2);
 assert.equal(tab('Vendas').size,1);
 assert.equal([...tab('Vendas').values()][0]['Status comissão'],'Pendente');
 assert.equal(tab('VendasPDV').size,1);
 assert.equal(result.venda.assinatura,undefined);
 const again=await pdv.createSale(db,d,user);
 assert.equal(again.idVenda,result.idVenda);assert.equal(again.repetida,true);assert.equal(calls(),1);
 const changed={...d,nome:'Outro'};
 await assert.rejects(pdv.createSale(db,changed,user),/já foi usada/);
 const dashboard=await pdv.dashboardSales(db,await db.rows('Vendas'));
 assert.equal(dashboard.length,1);assert.equal(dashboard[0]['Valor da venda'],2620);
});
test('não grava quando produto está indisponível',async()=>{
 const {db,tab,calls}=fake(),d=sample();tab('EstoqueProdutosPDV').get('PROD-1').Quantidade=1;
 await assert.rejects(pdv.createSale(db,d,user),/Quantidade indisponível/);
 assert.equal(calls(),0);assert.equal(tab('Estoque').get('PHONE-1').Status,'Disponível');
 assert.equal(tab('VendasPDV').size,0);
});
test('estoque alterado no momento da gravação interrompe a venda',async()=>{
 const {db,tab}=fake(),q=db.query;
 db.query=async(...args)=>{tab('EstoqueProdutosPDV').get('PROD-1').Quantidade=1;return q(...args)};
 await assert.rejects(pdv.createSale(db,sample(),user),/estoque mudou/);
 assert.equal(tab('Estoque').get('PHONE-1').Status,'Disponível');assert.equal(tab('VendasPDV').size,0);
});
test('produto repetido soma a quantidade; telefone repetido é rejeitado',async()=>{
 const {db}=fake(),d=sample();
 d.itens.push({...d.itens[1]});d.pagamentos[0].valorCentavos+=10000;
 const plan=await pdv.prepare(db,pdv.normalizeSale(d),user);
 assert.equal(plan.expected.find(x=>x.collection==='EstoqueProdutosPDV').replacement.Quantidade,0);
 d.itens.push({...d.itens[0]});d.pagamentos[0].valorCentavos+=250000;
 await assert.rejects(pdv.prepare(db,pdv.normalizeSale(d),user),/selecionado duas vezes/);
});
test('histórico limita vendas PDV aos próprios funcionários e permite admin consultar',async()=>{
 const {db}=fake();await pdv.createSale(db,sample(),user);
 assert.equal((await pdv.listSales(db,{},user)).vendas.length,1);
 assert.equal((await pdv.listSales(db,{},admin)).vendas.length,1);
 assert.equal((await pdv.listSales(db,{},{id:'OTHER',perfil:'Funcionário'})).vendas.length,0);
});
test('equipe cadastrada pode cadastrar e editar acessórios; revendedores não podem',async()=>{
 const {db}=fake(),data={descricao:'Cabo',sku:'C-1',quantidade:3,custoCentavos:1000,precoCentavos:3000};
 for(const perfil of ['Revendedor','Outro',''])await assert.rejects(pdv.saveProduct(db,data,{perfil}),/administradores e funcionários/);
 const x=await pdv.saveProduct(db,data,user);assert.equal(x.produto.Quantidade,3);assert.equal(x.produto['Preço de venda'],30);assert.equal(x.produto['ID Funcionário responsável'],user.id);
 const y=await pdv.saveProduct(db,{...data,idProduto:x.idProduto,versao:x.produto.Versao,quantidade:5},admin);assert.equal(y.produto.Quantidade,5);assert.equal(y.produto['ID Funcionário responsável'],admin.id);
 await assert.rejects(pdv.saveProduct(db,{...data,idProduto:x.idProduto,versao:x.produto.Versao},user),/atualizado/);
});
test('sem estoque vinculado, caixa avulso é válido',async()=>{
 const {db,tab}=fake(),d={idempotencia:crypto.randomUUID(),nome:'Cliente',itens:[{tipo:'avulso',descricao:'Película',quantidade:1,precoCentavos:5000,custoCentavos:1000}],pagamentos:[{forma:'Dinheiro',valorCentavos:5000}]};
 const r=await pdv.createSale(db,d,user);assert.equal(r.venda.Lucro,40);assert.equal(tab('Vendas').size,0);
});

test('estorno preserva recibo, repõe estoque e exclui faturamento, sem duplicar devolução',async()=>{
 const {db,tab}=fake(),sale=await pdv.createSale(db,sample(),user),d={idVenda:sale.idVenda,motivo:'Devolução de teste'};
 await assert.rejects(pdv.cancelSale(db,d,user),/administradores/);
 await pdv.cancelSale(db,d,admin);
 assert.equal(tab('Estoque').get('PHONE-1').Status,'Disponível');
 assert.equal(tab('EstoqueProdutosPDV').get('PROD-1').Quantidade,4);
 assert.equal(tab('VendasPDV').get(sale.idVenda)['Status Venda'],'Estornada');
 assert.equal((await pdv.dashboardSales(db,await db.rows('Vendas'))).length,0);
 await pdv.cancelSale(db,d,admin);assert.equal(tab('EstoqueProdutosPDV').get('PROD-1').Quantidade,4);
});
test('estorno bloqueia venda com comissão aprovada',async()=>{
 const {db,tab}=fake(),sale=await pdv.createSale(db,sample(),user);
 [...tab('Vendas').values()][0]['Status comissão']='Aprovada';
 await assert.rejects(pdv.cancelSale(db,{idVenda:sale.idVenda,motivo:'Teste'},admin),/comissão/);
 assert.equal(tab('Estoque').get('PHONE-1').Status,'Vendido');
});

test('financeiro separa serviços avulsos de celulares e acessórios, excluindo estornos',async()=>{
 const {db}=fake(),{salesAndServices,serviceReport}=require('../lib/service-finance');
 const sale=await pdv.createSale(db,sample(),user);
 const sales=await pdv.dashboardSales(db,await db.rows('Vendas'));
 const split=salesAndServices(sales);
 assert.equal(split.products.length,1);assert.equal(split.services.length,1);
 assert.equal(split.products[0]['Valor da venda']+split.services[0].revenue/100,2620);
 assert.equal(split.products[0].Lucro+split.services[0].profit/100,sale.venda.Lucro);
 assert.equal(salesAndServices([{...sale.venda,'Status Venda':'Estornada'}]).services.length,0);
 const date=sale.venda['Data da venda'],month=require('../lib/common').iso(date).slice(0,7);
 const os=[
  {'ID OS':'OS1','Data da OS':date,Valor:500,'Custo da peça / serviço':200,Status:'Entregue'},
  {'ID OS':'OS2','Data da OS':date,Valor:100,'Custo da peça / serviço':'',Status:'Entregue'},
  {'ID OS':'OS3','Data da OS':date,Valor:400,'Custo da peça / serviço':50,Status:'Em manutenção'},
  {'ID OS':'OS4','Data da OS':date,Valor:100,'Custo da peça / serviço':0,Status:'Entregue'},
  {'ID OS':'OUTRO','Data da OS':'01/01/2000',Valor:1000,'Custo da peça / serviço':0,Status:'Entregue'},
 ];
 const r=serviceReport(os,sales,month);
 assert.equal(r.ordens.length,4);assert.equal(r.resumo.faturamento,700);assert.equal(r.resumo.custo,200);assert.equal(r.resumo.lucro,400);assert.equal(r.resumo.semCusto,1);assert.equal(r.resumo.emAberto,1);
 assert.equal(r.ordens.find(x=>x.id==='OS2').profit,null);assert.equal(r.ordens.find(x=>x.id==='OS4').profit,100);
 assert.equal(r.resumoAvulsos.lucro,split.services[0].profit/100);assert.equal(r.avulsos.length,1);
 const action=require('../api/interna')._internals.action;
 await assert.rejects(action('financeiroAssistencia',{mes:month},user),/administradores/);
});
