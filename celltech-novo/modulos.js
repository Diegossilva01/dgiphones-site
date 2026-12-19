'use strict'
// Módulos nativos: os cálculos e as permissões continuam na API da CellTech.
let monthFilter='',moduleRows=[],modulePeople=[];
const monthNow=()=>monthFilter||day().slice(0,7);
const commissionTag=status=>{const color={aprovada:'green',negada:'negative',pendente:'amber'}[norm(status).trim()]||'';return '<span class="tag '+color+'">'+esc(status)+'</span>'};
const monthBar=()=>'<label class="monthFilter">Competência<input type="month" id="moduleMonth" value="'+esc(monthNow())+'"></label>';
const paymentOptions=['PIX','Dinheiro','Débito','Crédito','Transferência','Outros'];
const osStatuses=['Recebido','Em manutenção','Aguardando peça','Pronto para retirada','Entregue'];
const siteStatuses=['Publicado','Oculto','Reservado'];
const dateInput=x=>/^\d{2}\/\d{2}\/\d{4}$/.test(x||'')?x.split('/').reverse().join('-'):x||day();
function nativeField([key,label,kind='text',optional=false],data={}){
 const val=data[key]??'',a='name="'+esc(key)+'" '+(optional?'':'required');
 if(Array.isArray(kind))return '<label>'+esc(label)+'<select '+a+'>'+options(kind,val)+'</select></label>';
 if(kind==='textarea')return '<label>'+esc(label)+'<textarea '+a+'>'+esc(val)+'</textarea></label>';
 if(kind==='photos')return '<label>'+esc(label)+'<input name="'+esc(key)+'" type="file" accept="image/jpeg,image/png,image/webp" multiple></label>';
 return '<label>'+esc(label)+'<input '+a+' type="'+esc(kind)+'" '+(kind==='number'?'step="0.01" min="0" ':'')+(kind==='password'?'autocomplete="current-password" ':'')+'value="'+esc(val)+'"></label>';
}
const passField=['senhaConfirmacao','Confirme sua senha','password'];
async function compressedPhotos(files){
 if(!files.length)return [];
 if(files.length>6)throw Error('Selecione até seis fotos.');
 const result=[];
 for(const f of files){if(!/^image\/(jpeg|png|webp)$/.test(f.type))throw Error('Use JPEG, PNG ou WebP.');const img=await createImageBitmap(f);try{const c=document.createElement('canvas'),scale=Math.min(1,1000/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);let q=.82,src=c.toDataURL('image/jpeg',q);while(src.length>510000&&q>.3){q-=.12;src=c.toDataURL('image/jpeg',q)}if(src.length>530000)throw Error('Foto muito grande.');result.push(src)}finally{img.close()}}
 return result;
}
function nativeForm(title,spec,data,submit,{message='',label='Salvar',button='primary',inline=false}={}){
 const content=(message?'<p class="notice">'+esc(message)+'</p>':'')+'<form id="nativeForm"><div class="fields">'+spec.map(f=>nativeField(f,data)).join('')+'</div><p role="alert" id="nativeError"></p><button class="'+button+'">'+esc(label)+'</button></form>';
 if(inline)shell(panel('Dados da compra',content));else openDialog(title,content);
 $('#nativeForm').onsubmit=async e=>{e.preventDefault();const form=e.target,b=form.querySelector('button');if(b.disabled)return;b.disabled=true;try{const d=Object.fromEntries(new FormData(form));if(form.elements.fotosData){d.fotosData=await compressedPhotos([...form.elements.fotosData.files]);}const result=await submit(d);if(!inline)modal.close();notify(result?.mensagem||'Operação concluída.');if(!inline||location.hash!=='#history')await render()}catch(err){$('#nativeError').textContent=err.message;b.disabled=false}};
}
const own=r=>isAdmin()||String(r['ID Funcionário'])===String(user.id);
const nbtn=(label,action,i,cls='')=>btn(label,'native:'+action+':'+i,cls);
function switchMonth(e){if(e.target.id==='moduleMonth'){monthFilter=e.target.value;render()}}
document.addEventListener('change',switchMonth);
async function renderNative(view,gen){
 if(view==='purchase'){purchaseForm();return true;}
 if(view==='config'){shell(panel('Minha conta','<p><b>'+esc(user.nome)+'</b> · '+esc(user.perfil)+'</p><p>Usuário: '+esc(user.usuario)+'</p><p>Chave PIX: '+esc(user.chavePix||'Não cadastrada')+'</p>'+nbtn('Alterar chave PIX','pix',0,'primary')));return true;}
 if(view==='payroll'){
  const [p,a]=await Promise.all([api('listarFinanceiroEquipe',{mes:monthNow()}),api('listarVales',{mes:monthNow()})]);if(gen!==generation)return true;
  moduleRows=p.itens;const r=p.resumo;modulePeople=a.vales;
  const tot=cards([['Salários líquidos',money(r.salariosLiquidos)],['Comissões',money(r.comissoes)],['Vale-refeição',money(r.valeRefeicao)],['Total pendente',money(r.totalPagar)]]);
  const employees=p.itens.map((f,i)=>[esc(f.nome),money(f.salarioCalculado),money(f.descontoAtrasos),money(f.valesAprovados),money(f.comissaoCalculada),money(f.valeRefeicaoCalculado),money(f.totalPagar),tag(f.salarioPago?'Salário pago':'Salário pendente')+' '+tag(f.comissaoPaga?'Comissão paga':'Comissão pendente'),isAdmin()?nbtn('Gerenciar','pay',i):nbtn('Chave PIX','pix',0)]);
  const av=a.vales.map((f,i)=>[esc(f.funcionario||user.nome),esc(f.motivo),money(f.valor),tag(f.status),isAdmin()?nbtn('Alterar','advance',i):'—']);
  shell(monthBar()+tot+panel('Folha e pagamentos · '+p.dataPagamentoBR,table('Funcionário|Salário|Atrasos|Vales|Comissão|VR|A pagar|Situação|Ações',employees))+panel('Solicitações de vale',table('Funcionário|Motivo|Valor|Situação|Ação',av),!isAdmin()?nbtn('Solicitar vale','requestAdvance',0,'primary'):''));return true;
 }
 if(view==='serviceFinance'){
  if(!isAdmin())throw Error('Apenas administradores podem consultar o financeiro da assistência.');
  const v=await api('financeiroAssistencia',{mes:monthNow()});if(gen!==generation)return true;
  const r=v.resumo,ad=v.resumoAvulsos;
  const rows=list=>list.map(x=>[esc(date(x.date)),esc(x.id),esc(x.client||'—'),esc(x.description),tag(x.status),x.revenue===null?'Não informado':money(x.revenue),x.cost===null?'<span class="tag tone-warning">Não informado</span>':money(x.cost),x.profit===null?tag(x.completed?'Pendente':'Em aberto'):'<b class="'+(x.profit<0?'serviceLoss':'serviceProfit')+'">'+money(x.profit)+'</b>']);
  const headers='Data|Registro|Cliente|Serviço|Situação|Valor|Custo|Lucro bruto';
  shell(monthBar()+cards([['Faturamento das OS entregues',money(r.faturamento)],['Custo das OS apuradas',money(r.custo)],['Lucro bruto das OS',money(r.lucro)],['OS entregues',r.concluidas],['OS em aberto',r.emAberto],['Entregues sem custo informado',r.semCusto]])+
  '<p class="notice">Competência pela data de abertura da OS. O lucro considera somente ordens entregues com valor e custo informados; não é confirmação de recebimento.</p>'+
  panel('Ordens de serviço',table(headers,rows(v.ordens)))+
  panel('Serviços vendidos diretamente no Caixa',cards([['Faturamento avulso',money(ad.faturamento)],['Custo avulso',money(ad.custo)],['Lucro bruto avulso',money(ad.lucro)],['Serviços registrados',ad.concluidas]])+
  '<p class="notice">Serviços do Caixa estão separados das OS. Como não há vínculo automático entre os registros, não somamos os dois resultados para evitar duplicidade.</p>'+table(headers,rows(v.avulsos))));
  return true;
 }
 if(view==='commission'){
  const v=await api('listarVendasComissao',{mes:monthNow()});if(gen!==generation)return true;moduleRows=v.vendas;
  shell(monthBar()+cards([['Vendas',v.resumo.total],['Pendentes',v.resumo.pendentes],['Aprovadas',v.resumo.aprovadas],['Negadas',v.resumo.negadas]])+panel('Comissões das vendas · '+v.percentual+'%',table('Data|Aparelho|Responsável|Valor|Situação|Ação',v.vendas.map((r,i)=>[esc(date(r.data)),esc(r.modelo+' '+(r.armazenamento||'')),esc(r.responsavel),money(r.valor),commissionTag(r.statusComissao),isAdmin()?nbtn('Alterar','commission',i):money(r.comissaoUsuario)]))));return true;
 }
 if(view==='hours'){
  const [v,p]=await Promise.all([api(isAdmin()?'listarChegadas':'listarMinhasChegadas',{mes:monthNow()}),isAdmin()?api('listarFuncionarios'):Promise.resolve({funcionarios:[]})]);if(gen!==generation)return true;moduleRows=v.registros;modulePeople=p.funcionarios.filter(f=>!['administrador','revendedor'].includes(norm(f.perfil)));
  shell(monthBar()+panel('Registro de chegadas',table((isAdmin()?'Funcionário|':'')+'Data|Previsto|Chegada|Atraso|Desconto|Situação'+(isAdmin()?'|Ação':''),v.registros.map((r,i)=>[...(isAdmin()?[esc(r.nome)]:[]),esc(date(r.data)),esc(r.previsto),esc(r.chegada),esc(r.atrasoMinutos)+' min',money(r.desconto),tag(r.cancelado?'Cancelado':r.abonado?'Abonado':'Registrado'),...(isAdmin()?[nbtn('Editar','arrival',i)]:[])])),isAdmin()?nbtn('Registrar chegada','arrival',-1,'primary'):''));return true;
 }
 if(view==='staff'||view==='reseller'){
  const v=await api(view==='staff'?'listarFuncionarios':'listarRevendedores');if(gen!==generation)return true;moduleRows=v.funcionarios||v.revendedores;
  shell(panel(view==='staff'?'Equipe e permissões':'Revendedores',table('Nome|Usuário|Perfil|Situação|Ação',moduleRows.map((r,i)=>[esc(r.nome),esc(r.usuario),esc(r.perfil||'Revendedor'),tag(r.status),isAdmin()?nbtn('Editar','staff',i):'—'])),nbtn(view==='staff'?'Novo funcionário':'Novo revendedor','staff',-1,'primary')));return true;
 }
 if(view==='catalog'){
  const v=await api('listarCatalogoRevendedor');if(gen!==generation)return true;
  shell(panel('Aparelhos disponíveis',table('Foto|Modelo|Capacidade|Condição|Preço de revenda',v.produtos.map(r=>[thumb({photo:safePhotoURL(r.foto)}),esc(r.modelo),esc(r.armazenamento),esc(r.condicao),money(r.precoRevenda)]))));return true;
 }
 return false;
}
function purchaseForm(r){
 const editing=Boolean(r),o=r||{};
 nativeForm(editing?'Editar compra':'Nova compra',[['nome','Nome do vendedor'],['cpf','CPF'],['telefone','Telefone','text',true],['modelo','Modelo'],['armazenamento','Armazenamento'],['cor','Cor','text',true],['imei','IMEI'],['imei2','IMEI 2','text',true],['dataCompra','Data da compra','date'],['valorCompra','Valor pago','number'],['formaPagamento','Pagamento',paymentOptions],['observacoes','Observações','textarea',true],...(!editing?[['precoSite','Preço da vitrine','number',true],['statusSite','Publicação',siteStatuses],['precoRevenda','Preço de revenda','number',true],['condicaoSite','Condição'],['bateriaSite','Bateria (%)','text',true],['fotosData','Fotos (até 6)','photos',true]]:[]),passField],{nome:o['Nome do vendedor'],cpf:o.CPF,telefone:o.Telefone,modelo:o.Modelo,armazenamento:o.Armazenamento,cor:o.Cor,imei:o.IMEI,imei2:o['IMEI 2'],dataCompra:dateInput(o['Data da compra']),valorCompra:o['Valor da compra'],formaPagamento:o['Forma de pagamento']||'PIX',observacoes:o['Observações'],statusSite:'Oculto',condicaoSite:'Seminovo'},async d=>{const v=await api(editing?'editarCompra':'cadastrarCompra',{...d,idCompra:o['ID Compra']});if(!editing){pendingPurchaseReceipt=v.idCompra;location.hash='history'}return v},{inline:!editing,label:editing?'Salvar alterações':'Cadastrar compra'});
}
function stockForm(i){
 const p=db.stock[i],r=p.raw;
 const memory=String(p.gb||'').trim(),choices=['8 GB','16 GB','32 GB','64 GB','128 GB','256 GB','512 GB','1 TB','2 TB'];
 const comparable=v=>norm(v).replace(/\s/g,'').replace(/^(\d+)$/,'$1gb'),selected=choices.find(v=>comparable(v)===comparable(memory))||memory;
 const storageOptions=[['','Selecionar capacidade'],...choices,...(selected&&!choices.includes(selected)?[selected]:[])];
 nativeForm('Editar celular',[['armazenamento','Memória / armazenamento',storageOptions,true],['precoSite','Preço de venda','number'],['precoRevenda','Preço de revenda','number',true],['categoriaSite','Categoria'],['condicaoSite','Condição'],['bateriaSite','Bateria','text',true],['statusSite','Publicação',siteStatuses],['comentarioRevendedor','Observação para revenda','textarea',true],['fotosData','Substituir fotos (opcional)','photos',true],passField],{armazenamento:selected,precoSite:p.pix,precoRevenda:value(r['Preço revenda']),categoriaSite:r['Categoria site']||'iPhone',condicaoSite:r['Condição site']||'Seminovo',bateriaSite:r['Bateria site'],statusSite:r['Status site']||'Oculto',comentarioRevendedor:r['Comentário revendedor']},d=>api('atualizarProdutoSite',{...d,idEstoque:p.id}));
}
function newOS(){
 nativeForm('Nova ordem de serviço',[['nome','Nome do cliente'],['cpf','CPF','text',true],['telefone','Telefone'],['produto','Aparelho'],['descricao','Descrição do serviço','textarea'],['valor','Valor do serviço','number'],['custoPeca','Custo da peça / serviço','number',true],['dataOS','Data','date'],['formaPagamento','Forma de pagamento',paymentOptions],['status','Status',osStatuses],['observacoes','Observações','textarea',true],passField],{dataOS:day(),status:'Recebido',formaPagamento:'PIX'},d=>api('cadastrarOS',d));
}
function saleEdit(r){
 nativeForm('Editar venda',[['nome','Nome do cliente'],['cpf','CPF'],['telefone','Telefone','text',true],['dataVenda','Data','date'],['valorVenda','Valor','number'],['formaPagamento','Pagamento',paymentOptions],['observacoes','Observações','textarea',true],passField],{nome:r['Nome do cliente'],cpf:r.CPF,telefone:r.Telefone,dataVenda:dateInput(r['Data da venda']),valorVenda:r['Valor da venda'],formaPagamento:r['Forma de pagamento'],observacoes:r['Observações']},d=>api('editarVenda',{...d,idVenda:r['ID Venda']}));
}
function nativeAction(action,i){
 const row=moduleRows[i],record=activeData[i]?.raw;
 if(action==='purchase')return purchaseForm();
 if(action==='editPurchase')return purchaseForm(record);
 if(action==='editSale')return saleEdit(record);
 if(action==='stock')return stockForm(i);
 if(action==='newOS')return newOS();
 if(action==='osStatus')return nativeForm('Alterar situação da OS',[['status','Situação',osStatuses]],{status:record.Status},d=>api('alterarStatusOS',{...d,idOS:record['ID OS']}));
 if(action==='osCost')return nativeForm('Atualizar custo da OS',[['custoPeca','Custo da peça / serviço','number']],{custoPeca:record['Custo da peça / serviço']},d=>api('atualizarCustoOS',{...d,idOS:record['ID OS']}));
 if(action==='pay')return nativeForm('Pagamento de '+row.nome,[['tipo','Tipo de pagamento',[['salario','Salário + vale-refeição'],['comissao','Comissão'],['total','Pagamento completo']]],['pago','Operação',[['true','Registrar como pago'],['false','Reabrir pagamento']]],passField],{pago:'true',tipo:'total'},d=>api('registrarPagamentoEquipe',{...d,idFuncionario:row.id,mes:monthNow(),pago:d.pago==='true'}),{message:'Registre apenas valores efetivamente pagos. Esta operação não realiza transferência bancária.'});
 if(action==='advance'){const a=modulePeople[i];return nativeForm('Situação do vale',[['status','Situação',['Pendente','Aprovado','Negado']],passField],{status:a.status},d=>api('alterarStatusVale',{...d,idVale:a.id}));}
 if(action==='requestAdvance')return nativeForm('Solicitar vale',[['valor','Valor solicitado','number'],['motivo','Motivo','textarea'],passField],{},d=>api('solicitarVale',d));
 if(action==='commission')return nativeForm('Comissão da venda',[['status','Situação',['Pendente','Aprovada','Negada']],passField],{status:row.statusComissao},d=>api('alterarStatusComissaoVenda',{...d,idVenda:row.id}));
 if(action==='pix')return nativeForm('Minha chave PIX',[['tipoChavePix','Tipo',['Telefone','E-mail','CPF/CNPJ','Chave aleatória']],['chavePix','Chave PIX'],passField],{tipoChavePix:user.tipoChavePix,chavePix:user.chavePix},async d=>{const v=await api('salvarMeuPix',d);user.chavePix=v.chavePix;user.tipoChavePix=v.tipoChavePix;return v});
 if(action==='arrival'){
  const r=i<0?{}:row,people=modulePeople.map(f=>[f.id,f.nome]);
  return nativeForm(i<0?'Registrar chegada':'Corrigir chegada',[['idFuncionario','Funcionário',people],['data','Data','date'],['previsto','Horário previsto','time'],['chegada','Horário de chegada','time'],['abonado','Abono',[['false','Não'],['true','Sim']]],['cancelado','Situação',[['false','Ativo'],['true','Cancelado']]],['observacao','Justificativa','textarea',i<0]],{...r,data:r.data||day(),abonado:String(!!r.abonado),cancelado:String(!!r.cancelado)},d=>{if(i>=0&&(d.idFuncionario!==r.idFuncionario||d.data!==r.data))throw Error('Para outra data ou funcionário, crie um novo registro.');return api('salvarChegada',{...d,abonado:d.abonado==='true',cancelado:d.cancelado==='true',versao:r.versao||r.atualizadoEm||''})});
 }
 if(action==='staff'){
  const r=i<0?{}:row,rev=page==='reseller'||norm(r.perfil)==='revendedor';const attrs=[['nome','Nome'],['usuario','Usuário'],['senha',i<0?'Senha (mín. 6 caracteres)':'Nova senha (opcional)','password',i>=0],['status','Situação',['Ativo','Inativo']]];
  if(!rev)attrs.push(['perfil','Perfil',['Funcionário','Administrador']],['salario','Salário mensal','number'],['valeRefeicaoDia','Vale-refeição por dia','number'],['diasSemana','Dias por semana',[['5','5'],['6','6']]],['horarioEntrada','Entrada','time',true],['horarioSabado','Entrada sábado','time',true],['horasMensais','Horas mensais','number'],['toleranciaMinutos','Tolerância (min.)','number'],['tipoChavePix','Tipo PIX',['Telefone','E-mail','CPF/CNPJ','Chave aleatória'],true],['chavePix','Chave PIX','text',true]);
  attrs.push(passField);return nativeForm(i<0?'Novo cadastro':'Editar cadastro',attrs,{...r,perfil:r.perfil||'Funcionário',status:r.status||'Ativo',salario:r.salario||0,valeRefeicaoDia:r.valeRefeicaoDia||0,diasSemana:r.diasSemana||6,horasMensais:r.horasMensais||220,toleranciaMinutos:r.toleranciaMinutos||10},d=>api(rev&&i<0?'cadastrarRevendedor':'cadastrarFuncionario',{...d,idFuncionario:r.id,perfil:rev?'Revendedor':d.perfil||'Funcionário',... (rev?{salario:0,valeRefeicaoDia:0,diasSemana:6}:{})}));
 }
 if(action==='deleteRecord'){
  const purchase=activeData[i].kind==='purchase';
  return nativeForm('Excluir registro',[['motivo','Motivo','textarea'],passField],{},d=>api(purchase?'excluirCompra':'excluirVenda',{...d,[purchase?'idCompra':'idVenda']:record[purchase?'ID Compra':'ID Venda']}),{message:'O registro será excluído da operação e o histórico de exclusão será preservado.',label:'Confirmar exclusão',button:'dangerAction'});
 }
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="native:"]');if(!b||busy)return;const [,action,i]=b.dataset.act.split(':');nativeAction(action,Number(i))});
