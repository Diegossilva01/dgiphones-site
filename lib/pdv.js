'use strict';
const crypto = require('node:crypto');
const c = require('./common');

const COLLECTIONS = Object.freeze({ sales: 'VendasPDV', products: 'EstoqueProdutosPDV', phones: 'Estoque', legacySales: 'Vendas' });
const fail = message => { throw Error(message); };
const text = (value, label, max, required = true) => {
  const out = c.text(value);
  if ((required && !out) || out.length > max) fail('Confira ' + label + '.');
  return out;
};
const cents = (value, label, min = 0) => {
  if (!Number.isSafeInteger(value) || value < min || value > 100000000) fail('Confira ' + label + ' em centavos.');
  return value;
};
const count = value => {
  if (!Number.isSafeInteger(value) || value < 1 || value > 1000) fail('Quantidade inválida.');
  return value;
};
const centsFromDb = (value, label) => {
  if (value == null || c.text(value)==='' || !/^[-+]?\d+(?:[.,]\d+)*$/.test(c.text(value).replace(/[R$\s]/g,''))) fail('Confira '+label+' cadastrado.');
  return cents(Math.round(c.money(value) * 100), label);
};
const money = value => value / 100;
const admin = u => c.normal(u.perfil) === 'administrador';
const methods = new Set(['PIX', 'Dinheiro', 'Débito', 'Crédito', 'Transferência']);
const types = new Set(['celular', 'produto', 'avulso', 'servico']);
const signature = data => crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex');

// Requests use integer centavos. The old API and JSON records retain reais.
function normalizeSale(d) {
  const token = text(d.idempotencia, 'a identificação da venda', 36);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)) fail('Identificação da venda inválida.');
  const nome = text(d.nome, 'o nome do cliente', 160);
  const cpf = c.text(d.cpf);
  const telefone = text(d.telefone, 'o telefone', 40, false);
  if (cpf && !c.cpfOk(cpf)) fail('CPF inválido.');
  if (!Array.isArray(d.itens) || !d.itens.length || d.itens.length > 50) fail('Adicione de 1 a 50 itens.');
  const itens = d.itens.map(item => {
    if (!item || !types.has(item.tipo)) fail('Tipo de item inválido.');
    const vinculado = ['celular', 'produto'].includes(item.tipo);
    const idEstoque = vinculado ? text(item.idEstoque, 'o item de estoque', 100) : '';
    const quantidade = count(item.quantidade);
    if (item.tipo === 'celular' && quantidade !== 1) fail('Cada aparelho deve ser selecionado pelo seu estoque individual.');
    const precoCentavos = cents(item.precoCentavos, 'o preço', 1);
    const descontoCentavos = cents(item.descontoCentavos ?? 0, 'o desconto');
    const subtotal = precoCentavos * quantidade;
    if (!Number.isSafeInteger(subtotal) || subtotal > 100000000 || descontoCentavos >= subtotal) fail('Desconto ou subtotal inválido.');
    const descricao = vinculado ? '' : text(item.descricao, 'a descrição', 300);
    const custoCentavos = vinculado ? null : cents(item.custoCentavos, 'o custo');
    const garantiaDias = item.garantiaDias ?? 0;
    if (!Number.isSafeInteger(garantiaDias) || garantiaDias < 0 || garantiaDias > 3650) fail('Garantia inválida.');
    return { tipo: item.tipo, idEstoque, quantidade, precoCentavos, descontoCentavos, descricao, custoCentavos, garantiaDias };
  });
  if (itens.some(x => x.tipo === 'celular') && !c.cpfOk(cpf)) fail('Informe o CPF do cliente para a venda de celular.');
  const base = itens.map(x => x.precoCentavos * x.quantidade - x.descontoCentavos);
  const subtotal = base.reduce((sum, n) => sum + n, 0);
  const descontoGeralCentavos = cents(d.descontoGeralCentavos ?? 0, 'o desconto geral');
  if (subtotal > 100000000 || descontoGeralCentavos >= subtotal) fail('Total ou desconto geral inválido.');
  // Largest remainders allocate the entire cent amount without rounding drift.
  const slices = base.map((n,i) => ({i, valor: Number(BigInt(n) * BigInt(descontoGeralCentavos) / BigInt(subtotal)), resto: (BigInt(n) * BigInt(descontoGeralCentavos)) % BigInt(subtotal)}));
  const left = descontoGeralCentavos - slices.reduce((s,x) => s + x.valor,0);
  slices.sort((a,b) => a.resto > b.resto ? -1 : a.resto < b.resto ? 1 : a.i-b.i);
  for (let i=0;i<left;i++) slices[i].valor++;
  slices.sort((a,b) => a.i-b.i);
  if (!Array.isArray(d.pagamentos) || !d.pagamentos.length || d.pagamentos.length > 20) fail('Informe os pagamentos.');
  const pagamentos = d.pagamentos.map(p => {
    if (!p || !methods.has(p.forma)) fail('Forma de pagamento inválida.');
    const valorCentavos = cents(p.valorCentavos,'o pagamento',1);
    const parcelas = p.parcelas ?? 1;
    if (!Number.isSafeInteger(parcelas) || parcelas < 1 || parcelas > 12 || (p.forma !== 'Crédito' && parcelas !== 1)) fail('Parcelamento inválido.');
    return {forma:p.forma,valorCentavos,parcelas};
  });
  const totalCentavos = subtotal - descontoGeralCentavos;
  if (pagamentos.reduce((sum,p) => sum+p.valorCentavos,0) !== totalCentavos) fail('A soma dos pagamentos deve ser igual ao total da venda.');
  return {token:token.toLowerCase(),nome,cpf:cpf?c.cpf(cpf):'',telefone,observacoes:text(d.observacoes,'as observações',2000,false),
    itens:itens.map((x,i)=>({...x,descontoGeralCentavos:slices[i].valor,totalCentavos:base[i]-slices[i].valor})),descontoGeralCentavos,totalCentavos,pagamentos};
}

const UPDATE_GROUP_SQL = `
WITH expected AS MATERIALIZED (
 SELECT * FROM jsonb_to_recordset($1::jsonb) AS e(collection text, record_key text, previous jsonb, replacement jsonb)
), locked AS MATERIALIZED (
 SELECT r.collection,r.record_key,r.data FROM ct_records r JOIN expected e USING(collection,record_key)
 ORDER BY r.collection,r.record_key FOR UPDATE OF r
), gate AS MATERIALIZED (
 SELECT 1 WHERE (SELECT count(*) FROM locked l JOIN expected e USING(collection,record_key) WHERE l.data=e.previous)=(SELECT count(*) FROM expected)
)
UPDATE ct_records r SET data=e.replacement FROM expected e CROSS JOIN gate
WHERE r.collection=e.collection AND r.record_key=e.record_key RETURNING r.record_key
`;
const SQL = `
WITH expected AS MATERIALIZED (
  SELECT * FROM jsonb_to_recordset($1::jsonb)
  AS e(collection text, record_key text, previous jsonb, replacement jsonb)
), locked AS MATERIALIZED (
  SELECT r.collection, r.record_key, r.data
  FROM ct_records r JOIN expected e USING(collection,record_key)
  ORDER BY r.collection,r.record_key FOR UPDATE OF r
), gate AS MATERIALIZED (
  SELECT 1 WHERE (SELECT count(*) FROM locked l JOIN expected e USING(collection,record_key) WHERE l.data=e.previous)
    =(SELECT count(*) FROM expected)
), checkout AS (
  INSERT INTO ct_records(collection,record_key,source_row,data)
  SELECT 'VendasPDV',$2,nextval('ct_row_seq'),$3::jsonb FROM gate RETURNING record_key
), inventory AS (
  UPDATE ct_records r SET data=e.replacement FROM expected e CROSS JOIN checkout
  WHERE r.collection=e.collection AND r.record_key=e.record_key RETURNING r.record_key
), legacy AS (
  INSERT INTO ct_records(collection,record_key,source_row,data)
  SELECT x.collection,x.record_key,nextval('ct_row_seq'),x.data
  FROM jsonb_to_recordset($4::jsonb) AS x(collection text,record_key text,data jsonb)
  CROSS JOIN checkout RETURNING record_key
)
SELECT checkout.record_key, (SELECT count(*) FROM inventory) AS stock_count,
  (SELECT count(*) FROM legacy) AS legacy_count FROM checkout
`;

async function prepare(db, normalized, u) {
  const id = 'PDV-' + normalized.token;
  const date = c.br(c.today());
  const paymentText = normalized.pagamentos.map(p=>p.forma+(p.parcelas>1?' '+p.parcelas+'x':'')).join(' + ');
  const head = {'ID Caixa':id,'Data da venda':date,'Data de cadastro':c.now(),'Nome do cliente':normalized.nome,CPF:normalized.cpf,Telefone:normalized.telefone,
    'Forma de pagamento':paymentText,'Observações':normalized.observacoes,'Funcionário responsável':u.nome,'ID Funcionário':u.id};
  const expected = new Map(), mirrors = [], items = [];
  for (const [i,line] of normalized.itens.entries()) {
    let descricao=line.descricao,custoCentavos=line.custoCentavos,extra={};
    if (line.tipo==='celular' || line.tipo==='produto') {
      const collection=line.tipo==='celular'?COLLECTIONS.phones:COLLECTIONS.products;
      const key=collection+'\0'+line.idEstoque;
      let entry=expected.get(key);
      if (!entry) {
        const row=await db.get(collection,line.idEstoque);
        if (!row) fail('Item não encontrado no estoque. Atualize a lista.');
        const previous=db.clean(row);
        entry={collection,record_key:line.idEstoque,previous,replacement:{...previous}};
        expected.set(key,entry);
      }
      const {previous,replacement}=entry;
      if (line.tipo==='celular') {
        if (c.normal(replacement.Status)!=='disponivel') fail('O aparelho não está disponível ou foi selecionado duas vezes.');
        custoCentavos=centsFromDb(previous['Valor de custo'],'o custo do aparelho');
        descricao=[previous.Modelo,previous.Armazenamento,previous.Cor].filter(Boolean).join(' ');
        const idVenda=id+'-'+(i+1);
        extra={idVenda,modelo:previous.Modelo,armazenamento:previous.Armazenamento,cor:previous.Cor,imei:previous.IMEI,imei2:previous['IMEI 2']||''};
        Object.assign(replacement,{Status:'Vendido','ID Venda':idVenda,'Data da venda':date,'Funcionário responsável':u.nome,'Status site':'Vendido'});
        mirrors.push({collection:COLLECTIONS.legacySales,record_key:idVenda,data:{...head,'ID Venda':idVenda,'Tipo item':'celular','ID Estoque':line.idEstoque,Modelo:previous.Modelo,Armazenamento:previous.Armazenamento,Cor:previous.Cor,IMEI:previous.IMEI,'IMEI 2':extra.imei2,'Valor de custo':money(custoCentavos),'Valor da venda':money(line.totalCentavos),Lucro:money(line.totalCentavos-custoCentavos),'Status comissão':'Pendente','Comissão atualizada por':'','Comissão atualizada em':''}});
      } else {
        const available=Number(replacement.Quantidade);
        if (!Number.isSafeInteger(available) || available < line.quantidade || replacement.Status!=='Ativo') fail('Quantidade indisponível no estoque de produtos.');
        descricao=previous.Descricao;
        custoCentavos=centsFromDb(previous['Valor de custo'],'o custo do produto');
        replacement.Quantidade=available-line.quantidade;
        replacement['Atualizado em']=head['Data de cadastro'];
        replacement.Versao=crypto.randomUUID();
      }
    }
    const cost=custoCentavos*line.quantidade;
    if (!Number.isSafeInteger(cost) || cost>100000000) fail('Custo inválido.');
    items.push({...line,...extra,descricao,custoCentavos,custoTotalCentavos:cost,lucroCentavos:line.totalCentavos-cost});
  }
  const custo=items.reduce((s,x)=>s+x.custoTotalCentavos,0);
  const record={...head,'ID Venda':id,Modelo:items.map(x=>x.descricao).join(' + '),'Valor da venda':money(normalized.totalCentavos),'Valor de custo':money(custo),Lucro:money(normalized.totalCentavos-custo),itens:items,pagamentos:normalized.pagamentos,descontoGeralCentavos:normalized.descontoGeralCentavos,totalCentavos:normalized.totalCentavos,assinatura:signature(normalized)};
  return {id,record,expected:[...expected.values()],mirrors};
}
function visible(db,r) {const out=db.clean(r);delete out.assinatura;return out}
async function createSale(db,d,u) {
  const normalized=normalizeSale(d),id='PDV-'+normalized.token,hash=signature(normalized);
  const prior=async()=>{
    const row=await db.get(COLLECTIONS.sales,id);
    if (!row) return null;
    if (row.assinatura!==hash || String(row['ID Funcionário'])!==String(u.id)) fail('Esta identificação de venda já foi usada com outros dados.');
    return {sucesso:true,idVenda:id,venda:visible(db,row),repetida:true};
  };
  const previous=await prior();if(previous)return previous;
  let plan;
  try {plan=await prepare(db,normalized,u);} catch(error) {const committed=await prior();if(committed)return committed;throw error;}
  let result;
  try {result=await db.query(SQL,[JSON.stringify(plan.expected),id,JSON.stringify(plan.record),JSON.stringify(plan.mirrors)]);}
  catch (error) {
    // Do not retry an unknown commit outcome blindly. Check for the exact request.
    const committed=await prior();if(committed)return committed;throw error;
  }
  if (!result.length) {
    const committed=await prior();if(committed)return committed;
    fail('O estoque mudou durante a venda. Atualize os itens e tente novamente.');
  }
  return {sucesso:true,idVenda:id,venda:visible(db,plan.record),repetida:false};
}

async function listSales(db,d,u) {
  const q=c.normal(d.pesquisa),start=c.iso(d.dataInicial),end=c.iso(d.dataFinal);
  const vendas=(await db.rows(COLLECTIONS.sales)).filter(r=>{
    const day=c.iso(r['Data da venda']);
    return (admin(u)||String(r['ID Funcionário'])===String(u.id))&&(!start||day>=start)&&(!end||day<=end)&&(!q||[r['ID Caixa'],r['Nome do cliente'],r.Modelo].some(x=>c.normal(x).includes(q)));
  }).reverse().map(r=>visible(db,r));
  return {sucesso:true,vendas};
}
async function listProducts(db) {
  return {sucesso:true,produtos:(await db.rows(COLLECTIONS.products)).map(db.clean)};
}
async function saveProduct(db,d,u) {
  if (!['administrador','funcionario'].includes(c.normal(u?.perfil))) fail('Apenas administradores e funcionários podem cadastrar ou atualizar produtos.');
  const descricao=text(d.descricao,'a descrição',240),sku=text(d.sku,'o código',80,false);
  const quantidade=d.quantidade===0?0:count(d.quantidade),custo=cents(d.custoCentavos,'o custo'),preco=cents(d.precoCentavos,'o preço',1);
  const id=d.idProduto?text(d.idProduto,'a identificação',100):'PROD-'+crypto.randomUUID();
  const old=d.idProduto?await db.get(COLLECTIONS.products,id):null;
  if(d.idProduto&&!old)fail('Produto não encontrado.');
  const record={...(old?db.clean(old):{}),'ID Produto':id,Descricao:descricao,SKU:sku,Quantidade:quantidade,'Valor de custo':money(custo),'Preço de venda':money(preco),Status:d.status==='Inativo'?'Inativo':'Ativo','Atualizado em':c.now(),'Atualizado por':u.nome,'ID Funcionário responsável':u.id,Versao:crypto.randomUUID()};
  if(old){
    // Compare the submitted version too; never replace quantities after an intervening sale.
    if (d.versao!==old.Versao) fail('O cadastro foi atualizado. Recarregue o estoque.');
    const rows=await db.query('UPDATE ct_records SET data=$3::jsonb WHERE collection=$1 AND record_key=$2 AND data=$4::jsonb RETURNING record_key',[COLLECTIONS.products,id,JSON.stringify(record),JSON.stringify(db.clean(old))]);
    if(!rows.length)fail('O estoque mudou. Recarregue a lista.');
  }else {
    if(!(await db.add(COLLECTIONS.products,id,record)).length)fail('Não foi possível cadastrar o produto.');
  }
  return {sucesso:true,idProduto:id,produto:record};
}
async function cancelSale(db,d,u) {
  if(!admin(u))fail('Somente administradores podem estornar uma venda.');
  const id=text(d.idVenda,'a venda',100),motivo=text(d.motivo,'o motivo',500);
  const sale=await db.get(COLLECTIONS.sales,id);
  if(!sale)fail('Venda não encontrada.');
  if(sale['Status Venda']==='Estornada')return {sucesso:true,venda:visible(db,sale),repetida:true};
  const updates=new Map(), key=(collection,id)=>collection+'\0'+id;
  const add=(collection,id,row,replacement)=>updates.set(key(collection,id),{collection,record_key:id,previous:db.clean(row),replacement});
  for(const line of sale.itens) {
    if(line.tipo==='celular'){
      const p=await db.get(COLLECTIONS.phones,line.idEstoque),v=await db.get(COLLECTIONS.legacySales,line.idVenda);
      if(!p||!v||p['ID Venda']!==line.idVenda||c.normal(p.Status)!=='vendido'||v['ID Caixa']!==id)fail('Estoque ou venda alterados. Faça a conferência antes do estorno.');
      if(!['Pendente','Negada'].includes(v['Status comissão']))fail('Revise a comissão aprovada antes do estorno.');
      add(COLLECTIONS.phones,line.idEstoque,p,{...db.clean(p),Status:'Disponível','ID Venda':'','Data da venda':'','Status site':'Oculto'});
      add(COLLECTIONS.legacySales,line.idVenda,v,{...db.clean(v),'Status Venda':'Estornada','Status comissão':'Negada'});
    }else if(line.tipo==='produto'){
      const k=key(COLLECTIONS.products,line.idEstoque),e=updates.get(k);
      if(e){e.replacement.Quantidade+=line.quantidade;continue;}
      const p=await db.get(COLLECTIONS.products,line.idEstoque);
      if(!p||!Number.isSafeInteger(Number(p.Quantidade)))fail('Produto alterado. Confira o estoque.');
      add(COLLECTIONS.products,line.idEstoque,p,{...db.clean(p),Quantidade:Number(p.Quantidade)+line.quantidade,Versao:crypto.randomUUID(),'Atualizado em':c.now()});
    }
  }
  const replacement={...db.clean(sale),'Status Venda':'Estornada','Motivo estorno':motivo,'Estornada por':u.nome,'Estornada em':c.now()};
  add(COLLECTIONS.sales,id,sale,replacement);
  const result=await db.query(UPDATE_GROUP_SQL,[JSON.stringify([...updates.values()])]);
  if(!result.length)fail('Os registros mudaram. Atualize antes de estornar.');
  return {sucesso:true,venda:visible(db,replacement)};
}
async function dashboardSales(db, legacy) {
  const checkouts=(await db.rows(COLLECTIONS.sales)).map(db.clean);
  const ids=new Set(checkouts.map(r=>r['ID Caixa']));
  return legacy.filter(r=>!ids.has(r['ID Caixa'])&&r['Status Venda']!=='Estornada').concat(checkouts.filter(r=>r['Status Venda']!=='Estornada'));
}
module.exports={COLLECTIONS,normalizeSale,prepare,createSale,listSales,listProducts,saveProduct,dashboardSales,cancelSale,SQL,UPDATE_GROUP_SQL};
