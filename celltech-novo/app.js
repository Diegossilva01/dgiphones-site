'use strict'
const asset=name=>'/celltech-novo/assets/'+name+'.jpg'
const $=q=>document.querySelector(q)
const icons={
 arrow:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',out:'M5 19 19 5M6 5h13v13',
 next:'m9 5 7 7-7 7',menu:'M3 7h18M3 16h18',close:'M5 5l14 14M19 5 5 19',
 pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 bag:'M4 8h16l1 13H3L4 8Zm4 1V6a4 4 0 0 1 8 0v3',
 sell:'M14 3H6a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-4M9 19h3m0-8L21 2m-6 0h6v6',
 tool:'M21 6a6 6 0 0 1-7.6 7.7l-7.1 7.1a2.3 2.3 0 0 1-3.2-3.3l7-7A6 6 0 0 1 18 3l-4 4 3 3z',
 whatsapp:'M21.5 11.6a9.5 9.5 0 0 1-14 8.5L2 21.5l1.5-5.2a9.5 9.5 0 1 1 18-4.7ZM8 7c-2 1.5.4 5 2 6.6s5.5 3.8 6.6 1.5l.3-1-3-1.5-1.1 1.2a8.4 8.4 0 0 1-3.2-3.2l1-1.1-1.2-2.7Z',
 search:'M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 0 1 15 0ZM16 16l5 5',check:'m4 12 5 5L20 6',
 shield:'M12 2 3 6v5c0 6 5 9 9 11 4-2 9-5 9-11V6ZM8 12l3 3 5-6',
 card:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM2 10h20M6 15h4',
 phone:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM10 19h4M10 5h4',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 battery:'M2 7h17v10H2zM22 10v4M6 10v4m4-4v4',camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 power:'M12 2v10M6 5a9 9 0 1 0 12 0',sound:'M2 9h5l5-5v16l-5-5H2ZM16 8q4 4 0 8M19 5q6 7 0 14',
 drop:'M12 2C9 7 5 10 5 15a7 7 0 0 0 14 0c0-5-4-8-7-13Z',
 plug:'M8 3v5m8-5v5M5 8h14v3a7 7 0 0 1-14 0ZM12 18v4',
 face:'M3 8V4q0-1 1-1h4m8 0h4q1 0 1 1v4M3 16v4q0 1 1 1h4m8 0h4q1 0 1-1v-4M8 9v2m8-2v2m-7 4q3 3 6 0',
 plus:'M4 12h16M12 4v16',copy:'M9 9h12v12H9zM5 15H3V3h12v2',chip:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3'
}
const icon=(key,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[key]}"/></svg>`
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const money=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'')
const logo=`<a class="logo" href="#inicio" aria-label="CellTech Panamby, início"><svg width="35" height="35" viewBox="0 0 36 36" fill="none"><path d="M30 9a15 15 0 1 0 0 18" stroke="#15171a" stroke-width="5.5" stroke-linecap="round"/><path d="M23 13a7 7 0 1 0 0 10" stroke="#efae00" stroke-width="5" stroke-linecap="round"/><circle cx="31" cy="18" r="3" fill="#efae00"/></svg><span>CellTech<small>PANAMBY</small></span></a>`
const maps='https://www.google.com/maps/search/?api=1&query=CellTech+Panamby+Rua+Itapai%C3%BAna+2960+Vila+Andrade+Sao+Paulo'
const wa='https://wa.me/5511960688383'
const liveHost=['www.celltechpanamby.com.br','celltechpanamby.com.br'].includes(location.hostname)
const nav=[['comprar','Comprar'],['vender','Vender'],['assistencia','Assistência técnica'],['loja','Nossa loja']]
const contact=`<a class="btn contact" href="${wa}" target="_blank" rel="noopener">${icon('whatsapp',18)} Contato</a>`
const adminLink='<a class="adminLink" href="/painel.html">Acessar painel</a>'
const btn=(route,label,cls='btn')=>`<a class="${cls}" href="#${route}">${label} ${icon('arrow',18)}</a>`
const publicRoutes={comprar:"/vendas.html",assistencia:"/manutencao.html",vender:"/#vender",loja:"/#loja"}
const links=nav.map(([path,label])=>`<a href="${liveHost?publicRoutes[path]:'#'+path}" data-route-link="${path}">${label}</a>`).join('')
 $('header').innerHTML=`<div class="wrap row">${logo}<nav id="nav">${links}</nav>${adminLink}${contact}<button class="hamb" aria-controls="nav" aria-expanded="false" aria-label="Menu">${icon('menu',25)}</button></div>`
$('footer').innerHTML=`<div class="wrap"><div class="foot"> <div>${logo}<p>Vila Andrade, São Paulo · SP</p></div><div><b>Explore</b>${links}</div><div><b>Atendimento</b><a href="${wa}" target="_blank" rel="noopener">Vender iPhone: (11) 96068-8383</a><a href="https://wa.me/5511977030517" target="_blank" rel="noopener">Compras e assistência: (11) 97703-0517</a><a href="#duvidas">Perguntas frequentes</a><a href="${maps}" target="_blank" rel="noopener">Como chegar ↗</a></div></div><div class="end"><span>© 2026 CellTech Panamby</span><span>Fotos reais quando disponíveis</span><button data-action="privacy">Privacidade</button></div></div>`
let products=[], catalogError='', catalogLoading=true
const safePhoto=x=>{if(typeof x!=='string'||!x.trim())return '';try{const u=new URL(x.trim(),location.origin);return !u.username&&!u.password&&(u.protocol==='https:'||u.origin===location.origin)?u.href:''}catch{return ''}}
function photoArray(x){try{const a=Array.isArray(x)?x:JSON.parse(x||'[]');return Array.isArray(a)?a:[]}catch{return []}}
function storageGB(v){const raw=String(v??'').trim(),number=parseFloat(raw.replace(',','.'));return Number.isFinite(number)&&number>0?Math.round(number*(/tb/i.test(raw)?1024:1)):0}
const storageLabel=gb=>gb>=1024&&gb%1024===0?(gb/1024)+' TB':gb?gb+' GB':'Capacidade não informada';
function catalogEntry(x,i){
 const photos=[...new Set([...photoArray(x.fotos),x.foto].map(safePhoto).filter(Boolean))];
 return {id:encodeURIComponent(String(x.id)),stockId:x.id,name:esc(x.modelo),gb:storageGB(x.armazenamento),color:esc(x.cor),battery:parseInt(x.bateria)||0,pix:Number(x.preco),monthly:Math.round(Math.round(Number(x.preco)*114)/12)/100,photos,img:photos[0]??(/iphone/i.test(String(x.modelo))?i%6:null),reserved:x.status==='Reservado'};
}
// Preserva a regra de preço no cartão que já existia no catálogo.
function installmentPlan(p,n){
 const total=Math.round(p.pix*114),part=Math.round(total/n);
 return {n,total,part,last:total-part*(n-1)};
}
function installmentsHTML(p){
 const plans=Array.from({length:12},(_,i)=>installmentPlan(p,i+1));
 return `<div class="installmentList" aria-label="Parcelas no cartão">${plans.map(({n,part,last})=>`<div class="installmentRow ${n===12?'featured':''}"${last!==part?` title="Última parcela: ${money(last/100)}"`:''}><b>${n}x</b><strong>${money(part/100)}</strong></div>`).join('')}${plans.some(x=>x.last!==x.part)?'<small class="installmentNote">A última parcela pode variar alguns centavos.</small>':''}</div>`;
}
const installmentButton=p=>`<details class="installmentDetails"><summary class="viewInstallments">Ver parcelas ${icon('next',13)}</summary>${installmentsHTML(p)}</details>`;
const visibleCatalog=items=>items.filter(x=>['Publicado','Reservado'].includes(x.status)&&Number(x.preco)>0).map(catalogEntry);
async function refresh(){
 try{
  const r=await fetch('/api/produtos',{cache:'no-store'}),v=await r.json()
  if(!r.ok||!v.sucesso||!Array.isArray(v.produtos))throw Error()
  products=visibleCatalog(v.produtos)
  catalogError=''
 }catch{products=[];catalogError='Não foi possível carregar o estoque. Consulte a equipe.'}
 catalogLoading=false
 compare.clear()
 if(['inicio','comprar','produto'].includes(route))render(false)
}
const art=(i,desc,alt=false)=>i===null?'<span class="photoUnavailable">Sem foto cadastrada</span>':typeof i==='string'?'<img class="custom" src="'+esc(i)+'" alt="'+esc(desc)+'">':`<span class="device"><img decoding="async" alt="${esc(desc)}, imagem ilustrativa" src="${asset(alt?'catalog':'phones')}" style="left:-${i%3*100}%;top:-${i>=3?100:0}%"></span>`
const stamp='Consulte disponibilidade e condições com a loja.'
const catalogNote=()=>catalogLoading?'Carregando catálogo…':catalogError||'Nenhum aparelho disponível no momento.'
function miniPhotos(p,interactive=false){
 if(p.photos.length<2)return '';
 return '<div class="galleryThumbs" aria-label="Fotos do aparelho">'+p.photos.map((url,i)=>{
  const image='<img class="galleryImage" src="'+esc(url)+'" alt="Foto '+(i+1)+'" loading="lazy">';
  return interactive?'<button type="button" data-photo="'+i+'" aria-label="Ver foto '+(i+1)+'" aria-pressed="'+(i===photoIndex)+'">'+image+'</button>':'<a href="#produto/'+p.id+'/'+i+'" aria-label="Ver foto '+(i+1)+' de '+p.name+'">'+image+'</a>';
 }).join('')+'</div>';
}
function product(p){
 return `<div class="product"><a href="#produto/${p.id}"><div class="photo">${art(p.img,p.name)}<span class="health">${icon("battery",16)} ${p.battery?p.battery+"%":"Não informada"}</span>${p.photos.length>1?'<span class="photoCount">'+icon('camera',14)+' '+p.photos.length+' fotos</span>':''}</div></a>${miniPhotos(p)}<a class="description" href="#produto/${p.id}"><span class="minor">${storageLabel(p.gb)} · ${p.color}</span><h3>${p.name}</h3><span class="pixPrice"><strong>${money(p.pix)}</strong><span class="pixLabel">no Pix</span></span>${p.reserved?'<small>Reservado</small>':""}<small class="installmentPrice">ou 12x de ${money(p.monthly)} sem juros</small>${icon('out')}</a>${installmentButton(p)}</div>`
}
const services=[['vender','sell','Vender meu iPhone','Faça uma avaliação gratuita'],['comprar','bag','Comprar um iPhone','Seminovos revisados em até 12x'],['assistencia','tool','Consertar meu iPhone','Assistência técnica na loja']]
const questions=[
 ['Como funciona a venda do meu iPhone?','Responda às perguntas da avaliação e revise o resumo. A equipe analisa as informações pelo WhatsApp e confirma o valor na loja após examinar o aparelho.'],
 ['Posso vender um iPhone com defeito?','Sim. Informe o que aconteceu, mesmo se ele não ligar. A equipe avalia a possibilidade de compra conforme o estado do aparelho.'],
 ['Quando recebo o pagamento?','O pagamento é feito por Pix após a conferência presencial e a aprovação da venda.'],
 ['Os seminovos têm garantia?','Sim. Todos passam por testes antes da venda. Consulte a equipe sobre o prazo e a cobertura do aparelho escolhido.'],
 ['Posso parcelar ou retirar na loja?','Você pode parcelar em até 12 vezes no cartão e combinar a retirada na Vila Andrade. O preço no Pix é informado separadamente.'],
 ['Quanto tempo leva um reparo?','O prazo depende do diagnóstico e da disponibilidade da peça. Descreva o problema para receber uma orientação antes de ir à loja.']
]
function faq(){return `<section class="wrap faq" id="duvidas"><h2>Perguntas <br>frequentes<span>.</span></h2><div>${questions.map(([q,a])=>`<details><summary>${q}${icon('plus')}</summary><p>${a}</p></details>`).join('')}</div></section>`}
function locationBlock(){return `<section class="wrap location" id="loja"><div class="editorial"><img decoding="sync" alt="Ilustração de uma loja de celulares" src="${asset('store')}"><small>Imagem ilustrativa</small></div><div class="details"><div class="eyebrow">${icon('pin',16)} Vila Andrade, SP</div><h2>Conheça a<br>CellTech Panamby<span>.</span></h2><p>Rua Itapaiúna, 2960<br>Vila Andrade, São Paulo – SP</p><p>Segunda a sexta, das 10h às 20h<br>Sábado, das 10h às 14h</p><a class="btn" target="_blank" rel="noopener" href="${maps}">Como chegar ${icon('out',17)}</a></div></section>`}
function home(){return `<section class="showcase"><div class="intro"><a class="eyebrow" href="#loja">${icon('pin',17)} Panamby, São Paulo</a><h1>Tudo para<br>seu iPhone<span>.</span></h1>
<div class="paths">${[services[1],services[0],services[2]].map(([path,i,title,desc])=>`<a href="#${path}">${icon(i,22)}<div>${title}<small>${desc}</small></div>${icon('arrow',21)}</a>`).join('')}</div></div>
<div class="macro" aria-hidden="true"><img decoding="sync" class="sellShot" src="${asset('venda')}" alt=""><img decoding="sync" class="fixShot" src="${asset('store')}" alt=""><img decoding="sync" src="${asset('titanio')}" alt="Detalhes das lentes de um iPhone em titânio"></div></section>
<section class="wrap picks"><div class="sectionHead"><h2>Aparelhos em destaque<span>.</span></h2>${btn('comprar','Ver todos','inline')}</div><div class="products">${products.slice(0,3).map(product).join('')||'<p>'+catalogNote()+'</p>'}</div><small class="note">${stamp}</small></section>
<section class="benefits"><div class="wrap">${[['shield','Seminovos revisados','Aparelhos testados e com garantia.'],['card','Pagamento flexível','Desconto no Pix ou até 12x no cartão.'],['pin','Atendimento presencial','Nossa equipe na Vila Andrade.']].map(([i,t,d])=>`<div>${icon(i,29)}<h3>${t}</h3><p>${d}</p></div>`).join('')}</div></section>${locationBlock()}${faq()}`}


const compare=new Set()
function compareButton(p){
 return `<button class="compare" data-compare="${p.id}" aria-pressed="${compare.has(p.id)}">${icon(compare.has(p.id)?'check':'plus',15)} ${compare.has(p.id)?'Selecionado':'Comparar'}</button>`
}
function compareList(){
 const rows=[...compare].map(id=>products.find(x=>x.id===id))
 openBox('Compare os aparelhos',`<div class="duo">${rows.map(p=>`<a href="#produto/${p.id}">${art(p.img,p.name)}<b>${p.name}</b><small>${storageLabel(p.gb)} · ${p.color}</small><hr>Bateria ${p.battery?p.battery+"%":"Não informada"}<hr><span class="pixPrice"><strong>${money(p.pix)}</strong><span class="pixLabel">no Pix</span></span><hr>12x de ${money(p.monthly)}<small>sem juros</small><span>Ver detalhes →</span></a>`).join('')}</div><button class="inline" data-action="clearCompare">Limpar comparação</button>`,'wide')
}
const filter={q:'',mem:'',sort:'',max:'',health:false}
const options=(labels,value)=>labels.map(([v,l])=>`<option value="${v}" ${v==value?'selected':''}>${l}</option>`).join('')
const search=(id,placeholder,value='')=>`<label class="search">${icon('search')}<input id="${id}" type="search" autocomplete="off" aria-label="${placeholder}" placeholder="${placeholder}" value="${esc(value)}"></label>`
function shop(){return `<section class="wrap page"><div class="eyebrow">Seminovos revisados</div><h1>Escolha seu aparelho<span>.</span></h1><p>Garantia da loja e pagamento em até 12x sem juros.</p>
<div class="controls">${search('catalogQuery','Modelo, cor ou capacidade',filter.q)}
<select aria-label="Armazenamento" data-filter="mem">${options([['','Armazenamento'],...[...new Set(products.map(p=>+p.gb))].sort((a,b)=>a-b).map(g=>[g,storageLabel(g)])],filter.mem)}</select>
<select aria-label="Preço máximo" data-filter="max">${options([['','Preço no Pix'],[2000,'Até R$ 2.000'],[3000,'Até R$ 3.000'],[3500,'Até R$ 3.500']],filter.max)}</select>
<select aria-label="Ordenar" data-filter="sort">${options([['','Destaques'],['low','Menor preço'],['high','Maior preço'],['battery','Melhor bateria']],filter.sort)}</select></div>
<div class="resultline"><span id="count" role="status"></span><label><input type="checkbox" id="health" ${filter.health?'checked':''}> Bateria ≥ 80%</label><button data-action="reset">Limpar filtros</button></div>
<div id="compareBar"></div><div class="products" id="stock"></div><small class="note">${stamp} Quando não houver foto do estoque, a imagem será ilustrativa.</small></section>`}
function listings(){
 const names=filter.q.trim().split(/\s+/).map(normalize).map(q=>q.replace(/(\d)pm$/,'$1promax').replace(/^pm$/,'promax').replace(/^ifone/,'iphone'))
 const list=products.filter(p=>names.every(q=>normalize(p.name+storageLabel(p.gb)+p.color).includes(q))&&(!filter.mem||p.gb==filter.mem)&&(!filter.max||p.pix<=filter.max)&&(!filter.health||p.battery>=80))
 if(filter.sort)list.sort((a,b)=>filter.sort==='low'?a.pix-b.pix:filter.sort==='high'?b.pix-a.pix:b.battery-a.battery)
 $('#count').textContent=list.length+' '+(list.length===1?'aparelho':'aparelhos')
 $('#compareBar').innerHTML=compare.size?`<div class="compareBar"><button data-action="clearCompare">Limpar (${compare.size})</button>${compare.size===2?'<button class="btn" data-action="compare">Comparar agora</button>':'Escolha mais um aparelho'}</div>`:''
 $('#stock').innerHTML=list.map(p=>`<article>${product(p)}${compareButton(p)}</article>`).join('')||'<div class="empty"><h3>'+esc(catalogLoading||catalogError?catalogNote():'Nenhum aparelho encontrado.')+'</h3><button data-action="reset" class="inline">Ver todos os modelos</button></div>'
}
let photoIndex=0;
function galleryImage(p){return art(p.photos[photoIndex]??p.img,p.name)}
function galleryCaption(p){return p.photos.length?'Foto '+(photoIndex+1)+' de '+p.photos.length:p.img===null?'Sem foto cadastrada':'Imagem ilustrativa'}
function gallery(p){
 return `<div class="productGallery"><div class="bigphoto"><button id="galleryMain" data-action="zoom" aria-label="Ampliar foto">${galleryImage(p)}${icon('plus',25)}</button><small id="galleryCaption" aria-live="polite">${galleryCaption(p)}</small></div>${p.photos.length>1?`<div class="galleryNav"><button type="button" data-action="photoPrev" aria-label="Foto anterior">${icon('back',19)}</button><button type="button" data-action="photoNext" aria-label="Próxima foto">${icon('arrow',19)}</button></div>${miniPhotos(p,true)}`:''}</div>`
}
function selectPhoto(p,i){
 if(!p?.photos.length)return;
 photoIndex=(i%p.photos.length+p.photos.length)%p.photos.length;
 $('#galleryMain').innerHTML=galleryImage(p)+icon('plus',25);
 $('#galleryCaption').textContent=galleryCaption(p);
 document.querySelectorAll('[data-photo]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.photo)===photoIndex));
}
function detail(p){
 return `<section class="wrap page"><a class="inline" href="#comprar">${icon('back')} Voltar à vitrine</a><div class="detail">${gallery(p)}
 <div><div class="eyebrow">Seminovo · Revisado</div><h1>${p.name}<span>.</span></h1><p>${storageLabel(p.gb)} · ${p.color}</p>
 <dl><div><dt>Saúde da bateria</dt><dd>${p.battery?p.battery+"%":"Não informada"}</dd></div><div><dt>Garantia da loja</dt><dd>Consulte a cobertura</dd></div><div><dt>Retirada</dt><dd>Vila Andrade, SP</dd></div></dl>
 <div class="price pixPrice"><strong>${money(p.pix)}</strong><span class="pixLabel">no Pix</span></div><p class="installmentPrice">ou 12x de ${money(p.monthly)} sem juros<br><small>${money(installmentPlan(p,12).total/100)} no cartão</small></p>${installmentButton(p)}
 <button class="btn" data-action="buy" ${p.reserved?"disabled":""}>${icon('whatsapp')} Consultar disponibilidade</button><small class="note">${stamp}</small></div></div>
 <div class="sectionHead"><h2>Outros aparelhos<span>.</span></h2></div><div class="products">${products.filter(x=>x.name!==p.name).slice(0,3).map(product).join('')}</div></section>`
}
const models=['XR','XS','XS Max','SE',...['11','12','13','14','15','16','17'].flatMap(n=>[n,...(['12','13'].includes(n)?[n+' Mini']:['14','15','16'].includes(n)?[n+' Plus']:n==='17'?['17 Air']:[]),n+' Pro',n+' Pro Max'])].map(n=>'iPhone '+n)
function memory(m){
 if(/XS|11 Pro/.test(m))return ['64 GB','256 GB','512 GB']
 if(/XR|SE|11$|12( Mini)?$/.test(m))return ['64 GB','128 GB','256 GB']
 if(/17 Pro Max/.test(m))return ['256 GB','512 GB','1 TB','2 TB']
 if(/1[567] Pro Max|17 (Pro|Air)/.test(m))return ['256 GB','512 GB','1 TB']
 if(/17$/.test(m))return ['256 GB','512 GB']
 return ['128 GB','256 GB','512 GB',...(/1[3456] Pro/.test(m)?['1 TB']:[])]
}
function matchModels(q){
 const key=normalize(q).replace(/^iphone/,'').replace(/^appleiphone/,'').replace(/(\d)pm$/, '$1promax')
 if(!key)return ['16 Pro','15','14 Pro','13'].map(x=>'iPhone '+x)
 const score=m=>{const x=normalize(m).slice(6);return x===key?0:x.startsWith(key)?1:x.includes(key)?2:[...key].reduce((i,c)=>i<0?-1:x.indexOf(c,i)+1||-1,0)>=0?3:4}
 return models.filter(m=>score(m)<4).sort((a,b)=>score(a)-score(b)).slice(0,6)
}
const memoryImage=m=>/16 Pro/.test(m)?[0,true]:/15 Pro/.test(m)?[0,false]:/16/.test(m)?[1,false]:/15/.test(m)?[1,true]:/14 Pro/.test(m)?[2,true]:/14/.test(m)?[2,false]:/13/.test(m)?[3,false]:[4,false]
function modelThumb(m){const [n,alt]=memoryImage(m);return art(n,m,alt)}
const faults=[['Tela ou display','phone'],['Bateria','battery'],['Conector de carga','plug'],['Placa ou circuito','chip'],['Câmera','camera'],['Vidro traseiro','phone'],['Face ID','face'],['Áudio ou microfone','sound'],['Não liga','power'],['Contato com líquido','drop'],['Outro problema','plus']]
const colors={'Preto':'#27282b','Branco':'#fcfcf9','Azul':'#7ba2c8','Roxo':'#c9b8db','Verde':'#8baba3','Vermelho':'#c53649','Titânio':'#c1b8ac','Outra':'#e5cf9c'}
const sale=[
 ['Modelo','Qual é o seu iPhone?'],
 ['Armazenamento','Qual é a capacidade?'],
 ['Cor','Qual é a cor dele?',Object.keys(colors)],
 ['Funcionamento','Ele liga normalmente?',['Sim, liga normalmente','Não liga']],
 ['Tela','Como está a tela?',['Tela perfeita','Vidro trincado','Riscos','Manchas','Falha no toque','Tela descolando'],true],
 ['Traseira','E a parte de trás?',['Traseira perfeita','Vidro quebrado','Riscos','Amassados','Descascando','Traseira descolando'],true],
 ['Bateria','Qual é a saúde da bateria?',['Acima de 80%','80% ou menos','Não sei informar']],
 ['Peças','Alguma peça foi trocada?',['Nenhuma peça','Tela','Bateria','Carcaça','Outra peça'],true],
 ['Resumo','Confira sua avaliação.']
]
const repair=[sale[0],['Problemas','O que precisa de reparo?',faults.map(x=>x[0]),true],['Resumo','Confira sua solicitação.']]
const forms={vender:{a:[],step:0},assistencia:{a:[],step:0}}
function diagram(i,back){
 const details=['<path d="m10 25 5 5 10-12"/>','<path d="m5 12 11 7-4 5 9 4-4 13m-1-22 9-7 4 1"/>','<path d="m11 25 9-13m-6 21 10-14"/>',back?'<path d="M27 23q-12 5 0 10"/>':'<path fill="currentColor" opacity=".5" d="M5 38q2-14 9-8t15-7v15z"/>',back?'<path d="M6 30l7-6-1 7 6-2-3 11"/>':'<path d="M12 22q4-7 8 0v6m-12-3 7 7 1-10m4 4 6 3v8"/>','<path d="m9 7 22-5 5 34-7 3"/>']
 return `<svg class="diagram" width="36" height="45" viewBox="0 0 38 45" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="24" height="37" rx="5"/>${back?'<circle cx="11" cy="10" r="2.4"/><circle cx="11" cy="16" r="2.4"/>':'<path d="M14 8h6"/>'}${details[i]}</svg>`
}
function thumb(step,x,i,fix){
 if(fix)return icon(faults[i][1],25)
 if(step===1)return '<span class="memory">GB</span>'.replace('GB',x.split(' ')[1])
 if(step===2)return `<i class="swatch" style="background:${colors[x]}"></i>`
 if(step===4||step===5)return diagram(i,step===5)
 return icon(step===3?'power':step===6?'battery':['check','phone','battery','chip','tool'][i],25)
}
function selectedModelList(query){
 const hits=matchModels(query)
 $('#suggestions').innerHTML=hits.map(m=>`<button data-model="${m}">${modelThumb(m)}<span>${m}</span>${icon('next',16)}</button>`).join('')||'<p>Não encontramos esse modelo. Tente só o número ou confira a lista.</p>'
}
function estimate(){return '<div class="simulation"><strong>Diagnóstico personalizado</strong><small>O valor será informado pela equipe após a análise do problema.</small></div>'}
function summary(steps,f){
 return `<dl class="summary">${steps.slice(0,-1).map(([label],i)=>`<div><dt>${label}</dt><dd>${esc([f.a[i]].flat().join(', '))}<button aria-label="Editar ${label}" data-step="${i}">Editar</button></dd></div>`).join('')}${f.notes?'<div><dt>Detalhes</dt><dd>'+esc(f.notes)+'</dd></div>':''}</dl>`
}
function quoteSuccess(f){return '<div class="quoteSuccess"><b>Cotação registrada!</b><p>Seu pedido foi salvo. Se o WhatsApp não abrir, use o botão abaixo.</p><a class="btn full" href="'+esc(f.waUrl)+'">Abrir WhatsApp '+icon('whatsapp')+'</a></div>'}
function quoteContact(f){
 if(f.waUrl)return quoteSuccess(f);
 return '<form id="quoteContact" class="quoteContact"><h2>Seus dados</h2><label>Nome completo<input id="visitor" name="nome" autocomplete="name" maxlength="160" required value="'+esc(f.contact?.name)+'"></label><label>WhatsApp com DDD<input id="phone" name="telefone" type="tel" autocomplete="tel" inputmode="tel" maxlength="20" required value="'+esc(f.contact?.phone)+'"></label><small>Ao finalizar, salvaremos sua cotação e abriremos o WhatsApp com os dados da avaliação.</small><p id="requestStatus" role="status" aria-live="polite"></p><button type="submit" class="btn full">Finalizar cotação '+icon('whatsapp')+'</button></form>';
}
function quoteMessage(f,name,phone,protocol){
 return 'Olá, CellTech Panamby! Gostaria de receber uma cotação para vender meu iPhone.\n\nNome: '+name+'\nWhatsApp: '+phone+'\n\n'+sale.slice(0,-1).map(([label],i)=>label+': '+[f.a[i]].flat().join(', ')).join('\n')+'\n\nProtocolo: '+protocol+'\nQual valor vocês pagam pelo meu aparelho?';
}
async function sendQuote(form,f){
 const name=form.elements.nome.value.trim(),phone=form.elements.telefone.value.trim(),status=form.querySelector('#requestStatus'),button=form.querySelector('button[type="submit"]');
 if(f.sending||f.waUrl)return;
 f.contact={name,phone};
 if(!name||phone.replace(/\D/g,'').length<10||phone.replace(/\D/g,'').length>13){status.textContent='Informe nome e WhatsApp válidos.';return}
 if(!liveHost){status.textContent='Envios disponíveis apenas no site oficial.';return}
 if(!sale.slice(0,-1).every((_,i)=>Array.isArray(f.a[i])?f.a[i].length>0:Boolean(f.a[i]))){status.textContent='Confira todas as respostas da avaliação.';return}
 f.requestId ||= crypto.randomUUID();
 const params=new URLSearchParams(location.search),tracking=Object.fromEntries(['utm_source','utm_medium','utm_campaign','gclid','fbclid'].map(k=>[k,params.get(k)||'']));
 const d={acao:'receberCotacaoSite',idCotacao:'COT-'+f.requestId,nome:name,telefone:phone,modelo:f.a[0],armazenamento:f.a[1],cor:f.a[2],liga:f.a[3],tela:f.a[4].join(' | '),traseira:f.a[5].join(' | '),bateria:f.a[6],pecas:f.a[7].join(' | '),...tracking,pagina:location.pathname,dispositivo:navigator.userAgent};
 f.sending=true;button.disabled=true;status.textContent='Salvando sua cotação…';
 try{
  const r=await fetch('/api/interna',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}),v=await r.json();
  if(!r.ok||!v.sucesso||!v.idCotacao)throw Error(v.mensagem||'Não foi possível salvar a cotação.');
  f.waUrl='https://wa.me/5511960688383?text='+encodeURIComponent(quoteMessage(f,name,phone,v.idCotacao));
  form.outerHTML=quoteSuccess(f);
  try{location.assign(f.waUrl)}catch{}
 }catch(e){status.textContent=e.message||'Não foi possível salvar. Tente novamente.';button.disabled=false}
 finally{f.sending=false}
}
function flow(fix){
 const f=forms[fix?'assistencia':'vender'],steps=fix?repair:sale,k=f.step
 const [title,q,items,multi]=steps[k],values=k===1&&!fix?memory(f.a[0]):items
 const final=k===steps.length-1
 const how=fix?'Assistência técnica':'Vender meu iPhone'
 const picked=f.a[k]||[]
 const choices=values?.map((x,i)=>`<button class="choice" data-choice="${i}" aria-pressed="${multi?picked.includes(x):picked===x}">${thumb(k,x,i,fix)}<span>${x}</span><i>${icon('check',16)}</i></button>`).join('')
 const body=!k?`${search('modelQuery','Digite o modelo, por exemplo, 15 Pro')}<div class="suggestLine"><small id="resultsLabel">Modelos populares</small><button data-action="all">Todos os modelos</button></div><div id="suggestions"></div>`:final?`${summary(steps,f)}${fix?estimate(f):""}<small>${fix?'O orçamento depende da análise técnica na loja.':'A equipe confirma a proposta após avaliar o aparelho na loja.'}</small>${fix?'<button class="btn full" data-action="prepare">Preparar mensagem '+icon('arrow')+'</button>':quoteContact(f)}`:`${multi?'<p>Selecione todas as opções que se aplicam.</p>':''}${k===6&&!fix?'<p>Veja em Ajustes → Bateria → Saúde da Bateria.</p>':''}<div class="choices ${values.length<4?'single':''}">${choices}</div>${!fix&&k===3&&!f.review?'<button class="shortcut" data-action="perfect">Aparelho em perfeito estado? <b>Revisar condições →</b></button>':''}${fix?`<label class="notes">Detalhes adicionais (opcional)<textarea id="details" maxlength="500" placeholder="Quando começou o problema?">${esc(f.notes)}</textarea></label>`:''}${multi?`<button class="btn full" data-action="next" ${picked.length?'':'disabled'}>${fix?'Continuar':k===steps.length-2?'Revisar':'Continuar'} ${icon('arrow')}</button>`:''}`
 return `<section class="wrap wizard ${fix?'fix':''}"><aside>${fix?`<div class="repairPhoto editorial"><img decoding="sync" src="${asset('store')}" alt="Manutenção de um iPhone"></div>`:f.a[0]?modelThumb(f.a[0]):`<div class="quotePhoto portrait"><img decoding="sync" src="${asset('venda')}" alt="iPhones"></div>`}<div class="caption">${fix?'Diagnóstico em loja':esc(f.a[0]||'Avaliação gratuita')}<small>${fix?'Da tela à placa, com atendimento presencial.':esc(f.a.slice(1,3).filter(Boolean).join(' · ')||'Proposta pelo WhatsApp e pagamento via Pix.')}</small></div></aside>
 <div class="questions phase-${k}"><div class="progressHead"><button data-action="back" aria-label="Voltar">${icon('back',19)}</button><span>${how}</span><small>${k+1} de ${steps.length}</small></div><progress value="${k+1}" max="${steps.length}" aria-label="Progresso"></progress>${k?`<button class="chosen" data-step="0">${modelThumb(f.a[0])}${esc(f.a[0])} · Alterar</button>`:''}<h1>${q}</h1>${!k?`<p class="hint">${fix?'Escolha o modelo para indicar o problema e solicitar orçamento.':'Escolha o modelo para começar. A proposta será confirmada pela equipe.'}</p>`:''}${body}${!k&&f.a[0]?'<button class="inline" data-action="restart">Recomeçar avaliação</button>':''}</div></section>`
}


const main=$('main'),modal=$('#modal')
let route,productId,chatText=''
function openBox(title,body,cls=''){
 modal.className=cls
 modal.innerHTML=`<button class="x" data-action="close" aria-label="Fechar">${icon('close')}</button><h2 id="dialogTitle">${title}</h2>${body}`
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
let requestId=null
function message(t){
 chatText=t;requestId=crypto.randomUUID()
 const service=route==='vender'||route==='assistencia'
 if(!service){openBox('Fale com a CellTech',`<p class="msg">${esc(t)}</p><a class="btn full" href="https://wa.me/5511977030517?text=${encodeURIComponent(t)}" target="_blank" rel="noopener">Abrir WhatsApp</a>`);return}
 openBox('Receber atendimento',`<p class="msg">${esc(t)}</p><label>Nome<input id="visitor" maxlength="160" autocomplete="name"></label><label>WhatsApp<input id="phone" type="tel" maxlength="20" autocomplete="tel"></label><small>Seus dados serão usados para esta solicitação.</small><button class="btn full" data-action="local">Enviar e continuar no WhatsApp</button><p id="requestStatus" role="status"></p>`)
}
async function sendRequest(el,f,fix){
 const name=$('#visitor').value.trim(),phone=$('#phone').value.trim()
 if(!name||phone.replace(/\D/g,'').length<10||phone.replace(/\D/g,'').length>13){$('#requestStatus').textContent='Informe nome e WhatsApp válidos.';return}
 if(!liveHost){$('#requestStatus').textContent='Envios públicos estão desativados nesta prévia. O site oficial permanece disponível.';return}
 const params=new URLSearchParams(location.search),tracking=Object.fromEntries(['utm_source','utm_medium','utm_campaign','gclid','fbclid'].map(k=>[k,params.get(k)||'']))
 const d=fix?{acao:'receberManutencaoSite',idManutencao:'MAN-'+requestId,whatsapp:phone,modelo:f.a[0],reparos:f.a[1],detalhes:[name,f.notes].filter(Boolean).join(' · ')}:{acao:'receberCotacaoSite',idCotacao:'COT-'+requestId,nome:name,telefone:phone,modelo:f.a[0],armazenamento:f.a[1],cor:f.a[2],liga:f.a[3],tela:f.a[4].join(' | '),traseira:f.a[5].join(' | '),bateria:f.a[6],pecas:f.a[7].join(' | ')}
 el.disabled=true;$('#requestStatus').textContent='Registrando solicitação…'
 try{const r=await fetch('/api/interna',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({...d,...tracking,pagina:location.pathname,dispositivo:navigator.userAgent})}),v=await r.json();if(!r.ok||!v.sucesso)throw Error(v.mensagem||'Não foi possível registrar.');
 const dest=fix?'5511977030517':'5511960688383',msg=chatText+'\nNome: '+name+'\nWhatsApp: '+phone+'\nProtocolo: '+(v.idCotacao||v.idManutencao)
 openBox('Solicitação registrada','<p>Protocolo: '+esc(v.idCotacao||v.idManutencao)+'</p><a class="btn full" href="https://wa.me/'+dest+'?text='+encodeURIComponent(msg)+'" target="_blank" rel="noopener">Continuar pelo WhatsApp</a>')
 }catch(e){$('#requestStatus').textContent=e.message;el.disabled=false}
}
function menu(open){
 $('nav').classList.toggle('visible',open)
 $('.hamb').setAttribute('aria-expanded',open)
 $('.hamb').innerHTML=icon(open?'close':'menu',25)
}
function render(top=true){
 const parts=location.hash.slice(1).split('/')
 route=parts[0]||document.body.dataset.route||'inicio';productId=parts[1]||""
 const p=products.find(x=>x.id===productId)
 photoIndex=p?.photos.length?Math.max(0,Math.min(p.photos.length-1,parseInt(parts[2],10)||0)):0;
 if(modal.open)modal.close()
 menu(false)
 document.title=route==='produto'&&p?p.name+' | CellTech Panamby':({"inicio":"CellTech Panamby | Compra, venda e assistência de iPhone em São Paulo","loja":"CellTech Panamby | Compra, venda e assistência de iPhone em São Paulo","duvidas":"CellTech Panamby | Compra, venda e assistência de iPhone em São Paulo","comprar":"Comprar iPhone seminovo em São Paulo | CellTech Panamby","assistencia":"Assistência técnica de iPhone em São Paulo | CellTech Panamby","vender":"Venda seu iPhone em São Paulo | CellTech Panamby"})[route]||"CellTech Panamby | Compra, venda e assistência de iPhone em São Paulo"
 document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',(a.dataset.routeLink||a.hash.slice(1))===(route==='produto'?'comprar':route)?'page':'false'))
 main.innerHTML=route==='comprar'?shop():route==='produto'&&p?detail(p):forms[route]&&Object.hasOwn(forms,route)?flow(route==='assistencia'):home()
 if(route==='comprar')listings()
 if($('#modelQuery'))selectedModelList('')
 if(top){
  window.scrollTo(0,0)
  main.focus({preventScroll:true})
  if(route==='loja'||route==='duvidas')requestAnimationFrame(()=>document.getElementById(route)?.scrollIntoView())
 }
}
function toggle(current,x,exclusive){
 if(x===exclusive)return [x]
 const next=current.filter(y=>y!==exclusive)
 return next.includes(x)?next.filter(y=>y!==x):[...next,x]
}
function chooseModel(m){
 const f=forms[route]
 if(f.a[0]!==m&&route==='vender')f.a[1]=undefined
 f.a[0]=m;f.step=f.review&&(route==='assistencia'||f.a[1])?(route==='assistencia'?repair:sale).length-1:1;if(f.step!==1)f.review=false;render()
}
document.addEventListener('click',async e=>{
 const el=e.target.closest('a,button')
 if(!el){if(e.target===modal)modal.close();return}
 if(el.hash==='#contato'){e.preventDefault();message('Gostaria de falar com a equipe.');return}
 if(el.closest('nav'))menu(false)
 if(el.dataset.routeLink&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&e.button===0){e.preventDefault();const next=el.dataset.routeLink;if(location.hash==='#'+next)render();else location.hash=next;return}
 if(el.matches('.hamb')){menu(!$('nav').classList.contains('visible'));return}
 if(el.hash&&el.hash===location.hash){render();return}
 if(el.classList.contains('skip')){e.preventDefault();main.focus();return}
 const {action,model,choice,step}=el.dataset
 if(el.dataset.photo!==undefined){selectPhoto(products.find(x=>x.id===productId),Number(el.dataset.photo));return}
 const f=forms[route],fix=route==='assistencia',steps=fix?repair:sale
 if(el.dataset.compare!==undefined){
  const id=el.dataset.compare
  if(compare.has(id))compare.delete(id)
  else if(compare.size===2){compareList();return}
  else compare.add(id)
  listings()
  if(compare.size===2)compareList()
  else document.querySelector(`[data-compare="${id}"]`)?.focus({preventScroll:true})
  return
 }
 if(model){chooseModel(model);return}
 if(step!==undefined){if(f.sending)return;if(route==='vender'&&f.waUrl){delete f.waUrl;delete f.requestId}f.review=f.step===steps.length-1;f.step=+step;render();return}
 if(choice!==undefined){
  const k=f.step
  const [,,options,multi]=steps[k]
  const values=k===1&&!fix?memory(f.a[0]):options
  const x=values[+choice]
  if(multi){
   f.a[k]=toggle(f.a[k]||[],x,fix?null:values[0])
   document.querySelectorAll('[data-choice]').forEach((b,i)=>b.setAttribute('aria-pressed',f.a[k].includes(values[i])))
   $('[data-action="next"]').disabled=!f.a[k].length
  }else{f.a[k]=x;f.step=f.review?steps.length-1:k+1;f.review=false;render()}
  return
 }
 switch(action){
 case 'perfect':openBox('Está tudo certo?', '<p>Confirme que o iPhone liga normalmente, a tela e a traseira estão perfeitas, a bateria está acima de 80% e nenhuma peça foi trocada.</p><button class="btn full" data-action="confirmPerfect">Confirmar e revisar</button><button class="inline" data-action="close">Avaliar item por item</button>');break
 case 'confirmPerfect':f.a.splice(3,5,sale[3][2][0],[sale[4][2][0]],[sale[5][2][0]],sale[6][2][0],[sale[7][2][0]]);f.step=8;render();break
 case 'compare':compareList();break
 case 'clearCompare':compare.clear();modal.close();listings();break
 case 'local':await sendRequest(el,f,fix);break
 case 'close':modal.close();break
 case 'reset':Object.assign(filter,{q:'',mem:'',max:'',sort:'',health:false});render(false);break
 case 'privacy':openBox('Sua privacidade','<p>Os dados de contato informados são utilizados para responder à solicitação e prestar atendimento. Consulte a equipe para informações sobre seus dados.</p>');break
 case 'photoPrev':case 'photoNext':selectPhoto(products.find(x=>x.id===productId),photoIndex+(action==='photoNext'?1:-1));break
 case 'zoom':{const p=products.find(x=>x.id===productId);if(p)openBox(p.name,galleryImage(p)+'<small>'+galleryCaption(p)+'</small>','zoom');break}
 case 'buy':{const p=products.find(x=>x.id===productId);message(`Olá, CellTech Panamby! O ${p.name} de ${storageLabel(p.gb)}, ${p.color}, anunciado por ${money(p.pix)} no Pix ainda está disponível? Gostaria de confirmar a garantia.`);break}
 case 'back':if(f?.sending)break;if(route==='vender'&&f.waUrl){delete f.waUrl;delete f.requestId}if(f.review){f.review=false;f.step=steps.length-1;render();break}if(f.step){f.step--;render()}else location.hash='inicio';break
 case 'restart':forms[route]={a:[],step:0};render();break
 case 'all':openBox('Escolha a família',`<div class="families">${['17','16','15','14','13','12','11','X','SE'].map(x=>`<details><summary>iPhone ${x==='X'?'X / XS / XR':x} ${icon('plus',17)}</summary>${models.filter(m=>m.startsWith('iPhone '+x)).map(m=>`<button data-model="${m}">${m} ${icon('next',15)}</button>`).join('')}</details>`).join('')}</div>`);break
 case 'next':f.step=f.review?steps.length-1:f.step+1;f.review=false;render();break
 case 'prepare':message('Olá, CellTech Panamby! '+(fix?'Quero um orçamento de reparo.':'Gostaria de vender meu iPhone.')+'\n\n'+steps.slice(0,-1).map(([label],i)=>label+': '+[f.a[i]].flat().join(', ')).join('\n')+(fix&&f.notes?'\nDetalhes: '+f.notes:''));break
 case 'copy':try{await navigator.clipboard.writeText(chatText);el.textContent='Mensagem copiada'}catch{const range=document.createRange();range.selectNodeContents($('.msg'));getSelection().removeAllRanges();getSelection().addRange(range);el.textContent='Texto selecionado para copiar'}break
 }
})
document.addEventListener('submit',e=>{
 if(e.target.id==='quoteContact'){e.preventDefault();void sendQuote(e.target,forms.vender)}
})
document.addEventListener('input',e=>{
 const el=e.target
 if(el.closest?.('#quoteContact'))forms.vender.contact={name:$('#visitor')?.value||'',phone:$('#phone')?.value||''}
 if(el.id==='catalogQuery'){filter.q=el.value;listings()}
 if(el.id==='modelQuery'){selectedModelList(el.value);$('#resultsLabel').textContent=el.value?'Resultados':'Modelos populares'}
 if(el.id==='details')forms.assistencia.notes=el.value
})
document.addEventListener('change',e=>{
 const el=e.target
 if(el.dataset.filter){filter[el.dataset.filter]=el.value;listings()}
 if(el.id==='health'){filter.health=el.checked;listings()}
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')menu(false)
 if(e.key==='Enter'&&e.target.id==='modelQuery')$('#suggestions button')?.click()
})
document.addEventListener('error',e=>{if(e.target.matches?.('img.custom,img.galleryImage')){const label=document.createElement('span');label.className='photoUnavailable';label.textContent='Foto indisponível';e.target.replaceWith(label)}},true);
window.addEventListener('hashchange',()=>render())
render()
refresh()

