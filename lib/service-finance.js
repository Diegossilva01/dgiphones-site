'use strict';
const c=require('./common');
// Reports only: no alteration of receipts, sales, commissions or records.
const serviceType=v=>['servico','manutencao','assistencia tecnica'].includes(c.normal(v));
const cents=v=>{
 if(v==null||c.text(v)===''||!/^[-+]?\d+(?:[.,]\d+)*$/.test(c.text(v).replace(/[R$\s]/g,'')))return null;
 const n=Math.round(c.money(v)*100);return Number.isSafeInteger(n)&&n>=0?n:null;
};
const validCent=v=>Number.isSafeInteger(v)&&v>=0?v:null;
const reais=v=>v===null?null:v/100;
const sum=(rows,field)=>rows.reduce((n,r)=>n+(r[field]??0),0);
function salesAndServices(sales){
 const products=[],services=[];
 for(const r of sales){
  if(r['Status Venda']==='Estornada')continue;
  if(!Array.isArray(r.itens)||!r.itens.length){
   if(serviceType(r['Tipo item'])){
    const revenue=cents(r['Valor da venda']),cost=cents(r['Valor de custo']);
    services.push({id:r['ID Venda'],date:c.iso(r['Data da venda']),description:r.Modelo||'Serviço',client:r['Nome do cliente'],revenue,cost,profit:revenue!==null&&cost!==null?revenue-cost:null,completed:true,status:'Venda registrada'});
   }else products.push(r);
   continue;
  }
  const lines=r.itens.filter(x=>serviceType(x.tipo));
  if(!lines.length){products.push(r);continue}
  for(const [i,l] of r.itens.entries()){
   if(!serviceType(l.tipo))continue;
   const revenue=validCent(l.totalCentavos),cost=validCent(l.custoTotalCentavos);
   services.push({id:(r['ID Caixa']||r['ID Venda'])+'-'+(i+1),date:c.iso(r['Data da venda']),description:l.descricao||'Serviço avulso',client:r['Nome do cliente'],revenue,cost,profit:revenue!==null&&cost!==null?revenue-cost:null,completed:true,status:'Venda registrada'});
  }
  const remaining=r.itens.filter(x=>!serviceType(x.tipo));
  if(remaining.length){
   const revenue=sum(remaining,'totalCentavos'),cost=sum(remaining,'custoTotalCentavos');
   products.push({...r,'Valor da venda':revenue/100,'Valor de custo':cost/100,Lucro:(revenue-cost)/100});
  }
 }
 return {products,services};
}
function serviceReport(orders,sales,requestedMonth){
 const month=/^\d{4}-(0[1-9]|1[0-2])$/.test(c.text(requestedMonth))?requestedMonth:c.today().slice(0,7);
 const os=orders.map(r=>{
  const revenue=cents(r.Valor),cost=cents(r['Custo da peça / serviço']),completed=c.normal(r.Status)==='entregue';
  return {id:r['ID OS'],date:c.iso(r['Data da OS']),description:[r['Aparelho / produto'],r['Descrição do serviço']].filter(Boolean).join(' · '),client:r['Nome do cliente'],revenue,cost,profit:completed&&revenue!==null&&cost!==null?revenue-cost:null,status:r.Status||'Recebido',completed};
 }).filter(r=>r.date.slice(0,7)===month);
 const avulsos=salesAndServices(sales).services.filter(r=>r.date.slice(0,7)===month);
 function totals(rows){
  const completed=rows.filter(r=>r.completed),known=completed.filter(r=>r.profit!==null);
  return {faturamento:reais(sum(completed,'revenue')),custo:reais(sum(known,'cost')),lucro:reais(sum(known,'profit')),concluidas:completed.length,emAberto:rows.length-completed.length,semCusto:completed.length-known.length};
 }
 function view(rows){return rows.sort((a,b)=>b.date.localeCompare(a.date)).map(r=>({...r,revenue:reais(r.revenue),cost:reais(r.cost),profit:reais(r.profit)}))}
 return {sucesso:true,mes:month,ordens:view(os),avulsos:view(avulsos),resumo:totals(os),resumoAvulsos:totals(avulsos)};
}
module.exports={salesAndServices,serviceReport};
