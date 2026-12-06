(() => {
'use strict';
const C=window.CY,E=C.escape,I=C.icon;
const $=(s,root=document)=>root.querySelector(s);
const $$=(s,root=document)=>[...root.querySelectorAll(s)];
let toastTimer,previousFocus,activeCategory='全部',articleQuery='',program=0,orderFilter='全部',notice=C.profile.notice,avatar=C.profile.avatar||'';
const overlay=$('#overlay-root');
function toast(s){const t=$('.toast');t.textContent=s;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),3500)}
const canAnimate=matchMedia('(prefers-reduced-motion:no-preference)');
let closePreview;
function openOverlay(html,trigger=document.activeElement){
  if(!overlay.firstElementChild)previousFocus=trigger;
  overlay.innerHTML=html;
  document.body.classList.add('locked');
  $$('.site-header,#main,.site-footer').forEach(el=>el.inert=true);
  const el=$('[data-action="close-overlay"],input,button',overlay);
  el?.focus({preventScroll:true});
}
function finishOverlay(){
  closePreview=null;
  overlay.innerHTML='';
  document.body.classList.remove('locked');
  $$('.site-header,#main,.site-footer').forEach(el=>el.inert=false);
  previousFocus?.focus({preventScroll:true});
}
function closeOverlay(){if(closePreview)closePreview();else finishOverlay()}
function openKnowledgePreview(card,item){
  const origin=$('img',card);
  openOverlay(`<div class="dialog-backdrop"><section role="dialog" aria-modal="true" aria-labelledby="knowledge-preview-title" class="knowledge-preview"><div class="drawer-head"><h2 id="knowledge-preview-title">${item.category}</h2><button type="button" data-action="close-overlay" aria-label="关闭图片预览">${I('close')}</button></div><img src="assets/images/${item.image}" alt="${item.alt}"><div class="knowledge-preview-copy"><p>${item.copy}</p><a class="btn" href="knowledge.html?category=${encodeURIComponent(item.category)}#archive">阅读${item.category}${I('arrow')}</a></div></section></div>`,card);
  const dialog=$('.knowledge-preview',overlay), backdrop=dialog.parentElement, photo=$('img',dialog);
  if(!canAnimate.matches||!origin.naturalWidth||!photo.complete||!photo.naturalWidth||!photo.animate)return;
  const ease='cubic-bezier(.22,1,.36,1)';
  let flight, running, closing=false;
  function morph(reverse){
    const from=origin.getBoundingClientRect(), to=photo.getBoundingClientRect();
    const width=origin.offsetWidth,height=origin.offsetHeight;
    const cardStyle=getComputedStyle(card);
    const matrix=new DOMMatrixReadOnly(cardStyle.transform==='none'?undefined:cardStyle.transform);
    const angle=Math.atan2(matrix.b,matrix.a),scale=Math.hypot(matrix.a,matrix.b);
    const x=from.left+from.width/2, y=from.top+from.height/2;
    const destinationScale=Math.min(to.width/width,to.height/height);
    if(!destinationScale||!width||!height)return null;
    flight=document.createElement('div');
    flight.className='knowledge-preview-image-flight';
    flight.style.cssText=`left:${x-width/2}px;top:${y-height/2}px;width:${width}px;height:${height}px;`;
    const img=origin.cloneNode();img.alt='';img.style.objectPosition=getComputedStyle(origin).objectPosition;
    flight.append(img);flight.setAttribute('aria-hidden','true');document.body.append(flight);
    const range=[{transform:`rotate(${angle}rad) scale(${scale})`,borderRadius:cardStyle.borderRadius,opacity:1},{transform:`translate(${to.left+to.width/2-x}px,${to.top+to.height/2-y}px) scale(${destinationScale})`,borderRadius:'16px',opacity:0}];
    dialog.classList.toggle('is-morphing',reverse);
    card.classList.add('is-preview-origin');
    return flight.animate(reverse?range.reverse():range,{duration:reverse?220:340,easing:ease,fill:'both'});
  }
  running=morph(false);
  if(!running)return;
  // Crossfade only the shared image; the dialog's controls stay usable throughout.
  photo.animate([{opacity:0},{opacity:1}],{duration:260,easing:'ease-out'});
  backdrop.animate([{backgroundColor:'#101b1700'},{backgroundColor:'#101b17aa'}],{duration:240,easing:ease});
  running.onfinish=()=>{flight?.remove();flight=null;card.classList.remove('is-preview-origin');};
  closePreview=()=>{
    if(closing)return;
    closing=true;
    if(!canAnimate.matches||flight){running.cancel();flight?.remove();card.classList.remove('is-preview-origin');finishOverlay();return;}
    running=morph(true);
    if(!running){card.classList.remove('is-preview-origin');finishOverlay();return;}
    backdrop.classList.add('is-closing-preview');
    backdrop.animate([{opacity:1},{opacity:0}],{duration:200,easing:'ease-out',fill:'forwards'});
    running.onfinish=()=>{flight?.remove();card.classList.remove('is-preview-origin');finishOverlay();};
  };
}
function dialog(title,body){openOverlay(`<div class="dialog-backdrop"><section role="dialog" aria-modal="true" aria-label="${title}" class="legal-dialog"><div class="drawer-head"><h2>${title}</h2><button data-action="close-overlay" aria-label="关闭">${I('close')}</button></div>${body}</section></div>`)}
function menu(){const groups=[['入戏，从这里开始',['home','knowledge','experience','shows','shop','about']],['走近一场好戏',['guide','booking','venue','collaborate']],['我的川韵记忆',['login','account','orders','checkout','ticket','settings']]];openOverlay(`<section class="menu-overlay" role="dialog" aria-modal="true" aria-label="全站导航"><div class="menu-top">${C.brand()}<button class="menu-close" data-action="close-overlay" aria-label="关闭全站导航">${I('close')}</button></div><div class="menu-sections">${groups.map(([title,keys])=>`<div><h3>${title}</h3>${keys.map(k=>`<a href="${C.pages[k][1]}">${C.pages[k][0]}${I('arrow')}</a>`).join('')}</div>`).join('')}</div><p class="menu-bottom">一声川韵，一次相遇。</p></section>`)}
function search(){openOverlay(`<div class="dialog-backdrop"><section role="dialog" aria-modal="true" aria-label="搜索川剧" class="search-dialog"><div class="drawer-head"><h2>你想认识川剧的哪一面？</h2><button data-action="close-overlay" aria-label="关闭搜索">${I('close')}</button></div><form id="global-search" class="search-box"><input name="q" aria-label="搜索关键词" placeholder="试试脸谱、变脸、白蛇传" required><button aria-label="开始搜索">${I('search')}</button></form><p>从脸谱、声腔到经典剧目，让一份好奇带你入戏。</p></section></div>`)}
const legal={terms:['用户协议','填写手机号和验证码后会创建当前浏览器内的演示状态，不建立真实账户，也不提供实际购票服务。请勿在演示中填写敏感信息。'],privacy:['隐私政策','本预览不连接账户服务器。资料、示例订单与购物袋保存在当前浏览器本地；清除浏览器站点数据即可移除。表单内容不会通过网络发送。'], 'purchase-terms':['购票与入场须知','请在确认前核对演出、日期、场次与座位。本预览的所有票价、场馆、座位和订单均为演示，按钮不发起真实支付。电子票上的印章与票码无实际入场效力。正式观演请通过正规售票渠道购票，并以场馆规定为准。']};
function updateCartCount(){const cart=C.read('cart',{}),n=Object.values(cart).reduce((a,b)=>a+b,0);$$('.cart-count').forEach(el=>el.textContent=n)}
function cart(){const data=C.read('cart',{}),items=C.products.filter(p=>data[p.id]);let total=items.reduce((a,p)=>a+p.price*data[p.id],0);openOverlay(`<div class="dialog-backdrop"><section class="cart-drawer" role="dialog" aria-modal="true" aria-label="我的购物袋"><div class="drawer-head"><h2>我的购物袋</h2><button data-action="close-overlay" aria-label="关闭购物袋">${I('close')}</button></div>${items.length?items.map(p=>`<article class="cart-line"><img src="assets/images/${p.image}" alt=""><div><h3>${p.name}</h3><p>¥${p.price}</p><div class="cart-line-bottom"><div class="cart-quantity"><button data-cart-change="${p.id}" data-delta="-1" aria-label="减少${p.name}数量">−</button><span>${data[p.id]}</span><button data-cart-change="${p.id}" data-delta="1" aria-label="增加${p.name}数量">+</button></div><button class="cart-remove" data-cart-remove="${p.id}">移除</button></div></div></article>`).join(''):`<div class="empty-state"><h3>购物袋还空着</h3><p>去发现一份你喜欢的川剧灵感。</p><button class="btn outline" data-action="close-overlay">继续逛逛</button></div>`}${items.length?`<div class="total-line"><span>概念商品合计</span><strong class="price">¥${total}</strong></div><p class="note">商品尚未正式发售，本地预览支持加购与修改数量。</p><button class="btn outline" data-action="close-overlay" style="width:100%;margin-top:25px">继续挑选${I('arrow')}</button>`:''}</section></div>`);updateCartCount()}
function filterArticles(){const list=C.articles.filter(a=>(activeCategory==='全部'||a.category===activeCategory)&&(a.name+a.category+a.paragraphs.join('')).includes(articleQuery));$('#article-grid').innerHTML=C.articleTiles(list);$('#article-count').textContent=`共 ${list.length} 个故事`;$$('[data-category]').forEach(b=>{const on=b.dataset.category===activeCategory;b.classList.toggle('active',on);b.setAttribute('aria-selected',on)})}
function updateSummary(){C.write('booking',C.booking);$('#summary-date').textContent=C.dateText();$('#summary-tier').textContent=C.booking.tier;$('#summary-unit').textContent=C.price();$('#summary-seats').textContent=C.seatText();$('#summary-count').textContent=C.booking.seats.length;$('#summary-total').textContent='¥'+C.price()*C.booking.seats.length;$('[data-action="confirm-seats"]').disabled=!C.booking.seats.length;$$('[data-seat]').forEach(b=>{const on=C.booking.seats.includes(b.dataset.seat);b.classList.toggle('selected',on);b.setAttribute('aria-pressed',on);if(!b.disabled)b.textContent=on?'✓':b.dataset.seat.split('-')[1]})}
function refreshOrders(){const canceled=C.read('canceled',[]);C.orders.forEach(o=>{if(canceled.includes(o.id)){o.status='已取消';o.key='booking';o.cta='重新购票'}});$('#order-list').innerHTML=C.orderRows(C.orders.filter(o=>orderFilter==='全部'||o.status===orderFilter))}
const features=[['给想象，添一笔颜色','以戏曲脸谱的颜色为线索，制作一张属于你的戏曲灵感纪念卡。','experience.html#diy','开始脸谱配色'],['把舞台，看得再近一些','移动舞台照片的视角，留意戏服、靠旗与身段之间的呼应。','experience.html#stage','打开舞台视角'],['先认识，再慢慢听懂','从五种声腔和人物情绪出发，用几道小问题打开川剧欣赏。','experience.html#voice','试试川剧小问答']];
function openExperience(kind){const target=kind==='diy'?$('#diy-workbench'):$(`[data-workbench="${kind}"]`);if(!target)return;
const close=`<button class="text-link small" data-close-workbench="${kind}">收起体验${I('close')}</button>`;
let html='';
if(kind==='diy')html=`<div class="workbench-grid"><div class="poster-preview"><img id="diy-photo" src="assets/images/mask-5675097.jpg" alt="中国戏曲通用脸谱照片"><h3 id="diy-caption">千面之间，自有川韵</h3><p class="small" style="text-align:center;color:#e1ceb1;margin-top:12px">川韵遗音 · 灵感纪念</p></div><div><h3>给今天，选一种情绪</h3><p class="note">保留真实脸谱照片，用色彩与题字制作一张纪念卡。此处是视觉灵感体验，不改变真实脸谱的角色含义。</p><div class="swatch-list" aria-label="纪念卡配色">${[['朱砂','#a3332c'],['黛青','#254541'],['墨色','#292d29'],['古金','#786237']].map(([s,c],i)=>`<button class="swatch ${i===0?'active':''}" style="background:${c}" data-swatch="${c}" data-swatch-name="${s}" aria-label="${s}" aria-pressed="${i===0}"></button>`).join('')}</div><label class="field">写一句题字<input id="diy-text" value="千面之间，自有川韵" maxlength="16" placeholder="最多16个字"></label><button class="btn" data-action="save-poster" style="margin:25px 0 18px">${I('download')}保存灵感卡</button><p class="note">脸谱照片：Esc861 / 公有领域。保存为PNG。</p>${close}</div></div>`;
if(kind==='stage')html=`<h3>在视角之间，发现细节</h3><p class="note">拖动下方滑杆移动照片视角。这是舞台照片浏览示例。</p><div class="view-stage" style="margin-top:22px"><img src="assets/images/opera-0102.jpg" alt="川剧演员在舞台上，身穿戏服背插靠旗"></div><label class="field" style="margin:20px 0">调整舞台视角<input id="pan-stage" type="range" min="-20" max="0" value="-10" aria-label="调整舞台照片水平视角"></label>${close}`;
if(kind==='voice')html=`<div id="quiz-body"></div>${close}`;
if(kind==='checkin')html=`<h3>今天，你与川剧怎样相遇？</h3><form id="checkin-form" style="margin:22px 0"><label class="field">我的川剧心情<textarea name="message" required maxlength="160" placeholder="可以写一个细节、一种颜色，或一句想说的话。">${E(C.read('checkin',''))}</textarea></label><button class="btn" style="margin-top:22px">保存这段心情${I('check')}</button><p class="form-message" role="status"></p></form>${close}`;
if(kind==='workshop')html=`<h3>预约一场手作相遇</h3><p class="note">活动为演示，预约信息仅保存在本地。</p><form id="workshop-form" style="margin:25px 0"><div class="form-grid"><label class="field">选择体验日期<select name="date"><option>2026年12月19日 14:00</option><option>2026年12月20日 14:00</option></select></label><label class="field">参与人数<select name="people"><option>1人</option><option>2人</option><option>3人</option><option>4人</option></select></label><label class="field">联系人 *<input name="name" required placeholder="你的称呼"></label><label class="field">手机号 *<input name="phone" type="tel" required placeholder="11位手机号"></label></div><button class="btn" style="margin-top:25px">保存演示预约${I('arrow')}</button><p class="form-message" role="status"></p></form>${close}`;
target.innerHTML=`<div class="workbench">${html}</div>`;if(kind==='voice'){quizIndex=0;quizScore=0;showQuiz()}target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});target.setAttribute('tabindex','-1');target.focus({preventScroll:true})}
let quizIndex=0,quizScore=0,quizAnswered=false;
function showQuiz(){quizAnswered=false;const q=window.CHUANJU_QUIZ[quizIndex];$('#quiz-body').innerHTML=`<p class="small muted" style="margin-bottom:16px">川剧小问答 · ${quizIndex+1} / 3</p><h3>${q.q}</h3><div class="quiz-options">${q.options.map((s,i)=>`<button data-answer="${i}">${s}</button>`).join('')}</div><p id="quiz-feedback" class="small" role="status"></p><button class="btn outline" data-action="next-quiz" hidden style="margin:22px 0">${quizIndex===2?'查看结果':'下一题'}${I('arrow')}</button>`}
function savePoster(){const canvas=document.createElement('canvas');canvas.width=960;canvas.height=1200;const x=canvas.getContext('2d'),photo=$('#diy-photo');x.fillStyle=$('.poster-preview').style.background||'#a3332c';x.fillRect(0,0,960,1200);x.strokeStyle='#d6bf8e';x.lineWidth=2;x.strokeRect(28,28,904,1144);const w=740,h=830,ratio=Math.min(w/photo.naturalWidth,h/photo.naturalHeight);x.drawImage(photo,(960-photo.naturalWidth*ratio)/2,70,photo.naturalWidth*ratio,photo.naturalHeight*ratio);x.fillStyle='#fff0d7';x.textAlign='center';x.font='42px ChuanSerif';x.fillText($('#diy-text').value||'千面之间，自有川韵',480,1000);x.font='22px ChuanSans';x.fillText('川韵遗音 · 灵感纪念',480,1065);x.font='14px ChuanSans';x.fillText('脸谱照片：Esc861 / 公有领域',480,1130);try{const a=document.createElement('a');a.download='川韵遗音-灵感纪念卡.png';a.href=canvas.toDataURL('image/png');a.click();toast('灵感卡已准备好，请查看浏览器下载')}catch{toast('当前浏览器限制图片下载，可截图保存这张灵感卡')}}
function validPhone(s){return /^1[3-9]\d{9}$/.test(s.replace(/\s/g,''))}
function setFormMessage(form,s,state='success'){const msg=$('.form-message',form);msg.dataset.state=state;msg.textContent=s;}
function go(url){location.href=url}
document.addEventListener('click',e=>{
const b=e.target.closest('button,a');if(!b)return;
if(b.dataset.action){const a=b.dataset.action;
if(a==='menu')menu();else if(a==='search')search();else if(a==='close-overlay')closeOverlay();else if(a==='cart')cart();else if(legal[a])dialog(legal[a][0],`<p>${legal[a][1]}</p>`);
else if(a==='credits')dialog('图片与版权',`<p>川剧舞台：David McBride / CC0；Colegota / CC BY-SA 2.5 es；Itsperrygood / CC BY-SA 4.0。脸谱：Esc861 / 公有领域，Ralbahitha / CC BY-SA 4.0。变脸：Marc Cooper / CC0。</p><p>完整作者、素材来源与授权链接请查看<a class="text-link" href="credits.html" target="_blank" rel="noopener">图片与字体授权说明</a>。字体使用 Noto Sans SC 与 Noto Serif SC，按 SIL Open Font License 授权。</p>`);
else if(a==='reset-articles'){activeCategory='全部';articleQuery='';$('#article-search input').value='';filterArticles()}
else if(a==='confirm-seats'){if(!C.booking.seats.length)return toast('请先选择至少一个座位');C.write('booking',C.booking);go(C.read('loggedIn',false)?'checkout.html':'login.html?next=checkout')}
else if(a==='send-code'){const phone=$('#login-form [name=phone]').value;if(!validPhone(phone)){setFormMessage($('#login-form'),'请填写正确的11位手机号，再获取演示验证码。','error');return}$('#code-hint').textContent='演示验证码：123456（无需接收短信）';setFormMessage($('#login-form'),'演示验证码已显示在输入框下方。');b.disabled=true;let seconds=30;b.textContent=`${seconds}秒后重试`;const timer=setInterval(()=>{seconds--;b.textContent=seconds?`${seconds}秒后重试`:'获取验证码';if(!seconds){clearInterval(timer);b.disabled=false}},1000)}
else if(a==='logout'){C.write('loggedIn',false);go('login.html')}
else if(a==='notice'){notice=!notice;b.setAttribute('aria-checked',notice)}
else if(a==='edit-phone'){$('#phone-editor').hidden=!$('#phone-editor').hidden;b.setAttribute('aria-expanded',!$('#phone-editor').hidden);if(!$('#phone-editor').hidden)$('#phone-editor input').focus()}
else if(a==='print-ticket'){window.print()}
else if(a==='copy-address'){const address='成都市 · 示例文化街区1号（不可用于导航）';if(navigator.clipboard?.writeText)navigator.clipboard.writeText(address).then(()=>toast('示例地址已复制，请勿用于实际导航')).catch(()=>dialog('示例地址',`<p>${address}</p>`));else dialog('示例地址',`<p>${address}</p>`)}
else if(a==='save-poster')savePoster();
else if(a==='next-quiz'){quizIndex++;if(quizIndex<3)showQuiz();else $('#quiz-body').innerHTML=`<h3>你已完成这段川剧小探索</h3><p style="margin:20px 0">答对 ${quizScore} / 3 题。再读一个故事，把今天的好奇继续下去。</p><a class="btn" href="knowledge.html">继续探索川剧百科${I('arrow')}</a>`}
}
if(b.dataset.feature!==undefined){const n=Number(b.dataset.feature),f=features[n];$$('[data-feature]').forEach(el=>{const on=el===b;el.classList.toggle('active',on);el.setAttribute('aria-selected',on)});$('#feature-detail').innerHTML=`<h3>${f[0]}</h3><p>${f[1]}</p><a class="text-link" href="${f[2]}">${f[3]}${I('arrow')}</a>`}
if(b.dataset.program){program=(program+Number(b.dataset.program)+3)%3;$('#program-ticket').innerHTML=C.homeProgram(program);$('#program-count').textContent=`${program+1} / 3`}
if(b.dataset.category){activeCategory=b.dataset.category;filterArticles()}
if(b.dataset.knowledgePreview!==undefined){
  const item=C.knowledgeHighlights[Number(b.dataset.knowledgePreview)];
  if(item)openKnowledgePreview(b,item);
}
if(b.dataset.showFilter){$$('[data-show-filter]').forEach(el=>{const on=el===b;el.classList.toggle('active',on);el.setAttribute('aria-selected',on)});const f=b.dataset.showFilter;$('#schedule-list').innerHTML=f==='手作工作坊'?`<div class="empty-state"><h3>周末脸谱手作体验</h3><p>2026年12月19日、20日 · 14:00 · 演示活动</p><a class="btn" href="experience.html#workshop">前往预约体验${I('arrow')}</a></div>`:C.showRows(C.shows.filter(s=>f==='全部活动'||s.kind===f))}
if(b.dataset.productFilter){$$('[data-product-filter]').forEach(el=>{const on=el===b;el.classList.toggle('active',on);el.setAttribute('aria-selected',on)});$('#product-grid').innerHTML=C.productTiles(C.products.filter(p=>b.dataset.productFilter==='全部文创'||p.cat===b.dataset.productFilter))}
if(b.dataset.add){const cart=C.read('cart',{});cart[b.dataset.add]=(cart[b.dataset.add]||0)+1;C.write('cart',cart);updateCartCount();toast('已加入购物袋，可以继续挑选')}
if(b.dataset.cartChange){const cartData=C.read('cart',{}),id=b.dataset.cartChange;cartData[id]=Math.min(99,Math.max(0,(cartData[id]||0)+Number(b.dataset.delta)));if(!cartData[id])delete cartData[id];C.write('cart',cartData);cart()}
if(b.dataset.cartRemove){const cartData=C.read('cart',{});delete cartData[b.dataset.cartRemove];C.write('cart',cartData);cart()}
if(b.dataset.route!==undefined){$$('[data-route]').forEach(el=>{const on=el===b;el.classList.toggle('active',on);el.setAttribute('aria-selected',on)});$('#route-panel').innerHTML=C.routePanel(Number(b.dataset.route))}
if(b.dataset.date){C.booking.date=b.dataset.date;$$('[data-date]').forEach(el=>{const on=el===b;el.classList.toggle('selected',on);el.setAttribute('aria-pressed',on)});updateSummary()}
if(b.dataset.tier){C.booking.tier=b.dataset.tier;$$('[data-tier]').forEach(el=>{const on=el===b;el.classList.toggle('selected',on);el.setAttribute('aria-pressed',on)});updateSummary()}
if(b.dataset.seat&&!b.disabled){const id=b.dataset.seat,idx=C.booking.seats.indexOf(id);if(idx>=0)C.booking.seats.splice(idx,1);else{if(C.booking.seats.length>=4)return toast('每笔演示订单最多选择4个座位');C.booking.seats.push(id)}updateSummary()}
if(b.dataset.orderFilter){orderFilter=b.dataset.orderFilter;$$('[data-order-filter]').forEach(el=>{const on=el===b;el.classList.toggle('active',on);el.setAttribute('aria-selected',on)});refreshOrders()}
if(b.dataset.cancelOrder){const canceled=C.read('canceled',[]);canceled.push(b.dataset.cancelOrder);C.write('canceled',canceled);refreshOrders();toast('演示订单已取消')}
if(b.dataset.pendingCheckout){C.booking={show:'white',date:'13',tier:'B',seats:['6-3']};C.write('booking',C.booking)}
if(b.dataset.experience)openExperience(b.dataset.experience);
if(b.dataset.closeWorkbench){const id=b.dataset.closeWorkbench,target=id==='diy'?$('#diy-workbench'):$(`[data-workbench="${id}"]`);target.innerHTML='';$(`[data-experience="${id}"]`)?.focus()}
if(b.dataset.swatch){$$('[data-swatch]').forEach(el=>{const on=el===b;el.classList.toggle('active',on);el.setAttribute('aria-pressed',on)});$('.poster-preview').style.background=b.dataset.swatch;toast(`已选择${b.dataset.swatchName}配色`)}
if(b.dataset.answer!==undefined&&!quizAnswered){quizAnswered=true;const q=window.CHUANJU_QUIZ[quizIndex],chosen=Number(b.dataset.answer);if(chosen===q.answer)quizScore++;$$('[data-answer]').forEach((el,i)=>{el.disabled=true;if(i===q.answer)el.classList.add('correct');else if(i===chosen)el.classList.add('wrong')});$('#quiz-feedback').textContent=(chosen===q.answer?'答对了。':'再了解一点。')+q.explain;$('[data-action="next-quiz"]').hidden=false}
});
document.addEventListener('submit',e=>{const form=e.target;if(!form.id)return;e.preventDefault();const data=Object.fromEntries(new FormData(form));
if(form.id==='global-search'){go('knowledge.html?q='+encodeURIComponent(data.q)+'#archive')}
if(form.id==='article-search'){articleQuery=$('input',form).value.trim();filterArticles()}
if(form.id==='login-form'){if(!validPhone(data.phone))return setFormMessage(form,'手机号格式不正确，请填写11位大陆手机号。','error');if(data.code!=='123456')return setFormMessage(form,'演示验证码为123456，请检查后重试。','error');C.profile.phone=data.phone;C.write('profile',C.profile);C.write('loggedIn',true);go(new URLSearchParams(location.search).get('next')==='checkout'?'checkout.html':'account.html')}
if(form.id==='settings-form'){const phone=$('[name=phone]',form).value;if(!validPhone(phone))return setFormMessage(form,'手机号格式不正确，请修改为11位大陆手机号。','error');C.profile={...C.profile,name:data.name.trim()||'川韵新朋友',bio:data.bio,phone,notice,avatar};if(C.write('profile',C.profile)){setFormMessage(form,'资料已更新，已保存到当前浏览器。');$('#phone-masked').textContent=phone.slice(0,3)+' **** '+phone.slice(-4);toast('资料已更新')}else setFormMessage(form,'本地存储空间不足，请选用更小的头像后重试。','error')}
if(form.id==='checkout-form'){if(!validPhone(data.phone))return setFormMessage(form,'请检查联系手机号，填写11位大陆手机号。','error');if(!C.booking.seats.length)return setFormMessage(form,'还没有选择座位，请返回购票页重新选座。','error');C.profile.name=data.name;C.profile.phone=data.phone;C.write('profile',C.profile);C.write('paid',{...C.booking,payment:data.payment});go('ticket.html')}
if(form.id==='collab-form'){if(!validPhone(data.contact)&&!/^\S+@\S+\.\S+$/.test(data.contact))return setFormMessage(form,'请填写有效的手机号或电子邮箱，方便后续沟通。','error');C.write('collaboration',data);setFormMessage(form,'合作需求已保存在当前浏览器。本预览不会向外发送，请保留这份内容以便后续沟通。');toast('合作需求已在本地保存')}
if(form.id==='checkin-form'){C.write('checkin',data.message);setFormMessage(form,'这段心情已保存，下次打开体验时还可以看到。');toast('今天的川剧心情，已为你留住')}
if(form.id==='workshop-form'){if(!validPhone(data.phone))return setFormMessage(form,'请填写正确的11位手机号。','error');C.write('workshop',data);setFormMessage(form,`演示预约已保存：${data.date}，${data.people}。该记录不构成实际活动报名。`)}
});
document.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;const tab=e.target.closest('[role=tab]');if(!tab)return;const tabs=$$('[role=tab]',tab.closest('[role=tablist]')),index=tabs.indexOf(tab),next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(index+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;e.preventDefault();tabs[next].focus();tabs[next].click()});
document.addEventListener('input',e=>{if(e.target.id==='diy-text')$('#diy-caption').textContent=e.target.value||'千面之间，自有川韵';if(e.target.id==='pan-stage')$('.view-stage').style.setProperty('--pan',e.target.value+'%')});
$('#avatar-file')?.addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;if(f.size>2*1024*1024||!['image/jpeg','image/png','image/webp'].includes(f.type))return toast('请选择2MB以内的JPG、PNG或WebP图片');const reader=new FileReader();reader.onload=()=>{avatar=reader.result;$('#settings-avatar').innerHTML=`<img src="${avatar}" alt="我的头像">`;toast('头像已载入，点击保存修改即可保留')};reader.readAsDataURL(f)});
overlay.addEventListener('click',e=>{if(e.target.classList.contains('dialog-backdrop'))closeOverlay()});
document.addEventListener('keydown',e=>{if(!overlay.children.length)return;if(e.key==='Escape'){closeOverlay();return}if(e.key==='Tab'){const els=$$('a[href],button:not(:disabled),input,select,textarea,[tabindex="0"]',overlay).filter(el=>el.getClientRects().length);const first=els[0],last=els.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}}});
// Use the stationary link to normalize the cursor, as in VanillaTilt. Rotating
// only the face keeps the hit area stable, including after the list is filtered.
const ticketList=$('.schedule-list');
if(ticketList){
  const tiltMotion=matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  let activeTicket, pointer, tiltFrame=0;
  function resetTicket(){
    if(tiltFrame)cancelAnimationFrame(tiltFrame);
    tiltFrame=0;
    if(!activeTicket)return;
    activeTicket.classList.remove('is-tilting');
    activeTicket.style.removeProperty('--ticket-rx');
    activeTicket.style.removeProperty('--ticket-ry');
    activeTicket=null;
  }
  function renderTilt(){
    tiltFrame=0;
    if(!activeTicket?.isConnected)return resetTicket();
    const r=activeTicket.getBoundingClientRect();
    const position=(point,origin,span)=>Math.max(0,Math.min(1,(point-origin)/span));
    const x=position(pointer.clientX,r.left,r.width),y=position(pointer.clientY,r.top,r.height);
    activeTicket.style.setProperty('--ticket-rx',`${((.5-y)*6).toFixed(2)}deg`);
    activeTicket.style.setProperty('--ticket-ry',`${((x-.5)*6).toFixed(2)}deg`);
  }
  function trackTicket(e){
    if(e.pointerType!=='mouse'||!tiltMotion.matches)return;
    const link=e.target.closest('.performance-link');
    if(!link)return;
    if(activeTicket!==link){
      resetTicket();
      activeTicket=link;
      activeTicket.classList.add('is-tilting');
    }
    pointer=e;
    if(!tiltFrame)tiltFrame=requestAnimationFrame(renderTilt);
  }
  ticketList.addEventListener('pointerover',trackTicket);
  ticketList.addEventListener('pointermove',trackTicket,{passive:true});
  ticketList.addEventListener('pointerout',e=>{if(e.pointerType==='mouse'&&activeTicket&&!activeTicket.contains(e.relatedTarget))resetTicket()});
  ticketList.addEventListener('pointercancel',resetTicket);
  window.addEventListener('blur',resetTicket);
  tiltMotion.addEventListener('change',resetTicket);
}
// The lead image finishes the opening; let the following chapter settle as one group.
const motion=matchMedia('(min-width: 761px) and (prefers-reduced-motion: no-preference)');
const storyPanels=$('#stories .hanging-panels');
if(storyPanels?.animate&&'IntersectionObserver' in window){
  const observer=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return;
    observer.disconnect();
    if(motion.matches&&!storyPanels.contains(document.activeElement)){
      const entrance=storyPanels.animate([{translate:'0 18px',opacity:.84},{translate:'none',opacity:1}],{duration:420,easing:'cubic-bezier(.22,1,.36,1)'});
      storyPanels.addEventListener('focusin',()=>entrance.cancel(),{once:true});
    }
  },{threshold:.28});
  observer.observe(storyPanels);
}
const gallery=$('#stories .hanging-panels');
if(gallery){
  let selected=$('.is-expanded',gallery);
  let lastX, lastY;
  function expand(target){
    const card=target.closest('.hanging-panel');
    if(!card||card===selected)return;
    selected.classList.remove('is-expanded');
    card.classList.add('is-expanded');
    selected=card;
  }
  gallery.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||(e.clientX===lastX&&e.clientY===lastY))return;
    lastX=e.clientX;lastY=e.clientY;
    expand(e.target);
  },{passive:true});
  gallery.addEventListener('pointerleave',()=>{lastX=lastY=undefined;});
  gallery.addEventListener('focusin',e=>expand(e.target));
}

// Keep one accessible label; the incoming line is a visual copy only.
const rollingButtons='button:not(.seat,.swatch,.switch), a:is(.btn,.book-nav,.text-link,.opening-next,.tool), .performance-cta';
function prepareRoll(control){
  for(const node of [...control.childNodes]){
    if(node.nodeType!==Node.TEXT_NODE||!(/\p{L}/u.test(node.data)))continue;
    const clip=document.createElement('span');
    const line=document.createElement('span');
    const copy=document.createElement('span');
    clip.className='button-roll';line.className='button-roll-line';copy.className='button-roll-copy';
    copy.setAttribute('aria-hidden','true');
    copy.textContent=node.data.trim();
    node.replaceWith(clip);
    line.append(node,copy);clip.append(line);
  }
}
const rollRoot=$('#app');
const prepareButtons=root=>{
  if(root.matches(rollingButtons))prepareRoll(root);
  root.querySelectorAll(rollingButtons).forEach(prepareRoll);
};
prepareButtons(rollRoot);
new MutationObserver(records=>{
  const controls=new Set();
  for(const {target,addedNodes} of records){
    if(target.nodeType===Node.ELEMENT_NODE&&target.matches(rollingButtons))controls.add(target);
    for(const node of addedNodes)if(node.nodeType===Node.ELEMENT_NODE&&node.isConnected)prepareButtons(node);
  }
  controls.forEach(prepareRoll);
}).observe(rollRoot,{childList:true,subtree:true});

const footerRail=$('.home-footer-rail');
if(footerRail&&'IntersectionObserver' in window){
  const track=$('.home-rail-track',footerRail);
  let visible=false, lastY=window.scrollY;
  // Each copy of a panel shares the same flip phase, including at the loop seam.
  const timings=[2.6,6.1,4.2,7.6,5.4,8.5];
  const flipDuration=1050;
  const flips=footerRail.classList.contains('rail-dark')?timings.map((delay,index)=>{
    const axis=index%2===0?'Y':'X';
    const half=flipDuration+delay*1000;
    const idle=1-flipDuration/half;
    const ease='cubic-bezier(.45,0,.2,1)';
    const frames=[
      {transform:`rotate${axis}(0deg)`,offset:0},
      {transform:`rotate${axis}(0deg)`,offset:idle/2,easing:ease},
      {transform:`rotate${axis}(180deg)`,offset:.5},
      {transform:`rotate${axis}(180deg)`,offset:(1+idle)/2,easing:ease},
      {transform:`rotate${axis}(360deg)`,offset:1},
    ];
    const options={duration:half*2,iterations:Infinity,fill:'both'};
    const animations=$$(`[data-rail-tile="${index}"] .home-rail-rotor`,track).filter(el=>el.animate).flatMap(rotor=>{
      const animation=rotor.animate(frames,options);
      animation.pause();
      animation.currentTime=0;
      return [animation];
    });
    return {animations,half};
  }):[];
  track.addEventListener('pointerover',e=>{
    if(e.pointerType!=='mouse'||!footerRail.classList.contains('is-playing'))return;
    const tile=e.target.closest('[data-rail-tile]');
    if(!tile||tile.contains(e.relatedTarget))return;
    const flip=flips[Number(tile.dataset.railTile)];
    if(!flip)return;
    const {animations,half}=flip;
    const time=animations[0]?.currentTime;
    if(typeof time!=='number')return;
    const remaining=half-time%half;
    if(remaining<=flipDuration)return;
    const start=time+remaining-flipDuration;
    animations.forEach(animation=>{animation.currentTime=start;});
  });
  function syncRail(){
    const playing=visible&&canAnimate.matches&&!document.hidden;
    footerRail.classList.toggle('is-playing',playing);
    flips.forEach(({animations})=>animations.forEach(animation=>{if(playing)animation.play();else animation.pause();}));
  }
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;syncRail();});
  observer.observe(footerRail);
  canAnimate.addEventListener('change',syncRail);
  document.addEventListener('visibilitychange',syncRail);
  // A small scroll boost advances the same loop without taking over page scroll.
  window.addEventListener('scroll',()=>{
    const distance=Math.abs(window.scrollY-lastY);
    lastY=window.scrollY;
    if(footerRail.classList.contains('rail-morph')||!distance||!footerRail.classList.contains('is-playing'))return;
    const loop=track.getAnimations?.()[0];
    if(typeof loop?.currentTime==='number')loop.currentTime+=Math.min(distance*2,95);
  },{passive:true});
}
const regions=$$('.home-opening,.chapter,.editorial-hero');
const header=$('.site-header'), opening=$('.home-opening'), stage=$('.opening-stage');
const nativeTimeline=CSS.supports('view-timeline-name: --opening')&&CSS.supports('animation-range: contain');
const openingCTA=$('.opening-copy a'), openingNext=$('.opening-next'), openingShow=$('.opening-show'), chapterNav=$('.chapter-nav');
let scrollQueued=false;
function scrollState(){
  scrollQueued=false;
  const sectionLine=header.offsetHeight+24;
  const current=regions.find(el=>{const r=el.getBoundingClientRect();return r.top<=sectionLine&&r.bottom>sectionLine});
  const moving=Boolean(opening&&motion.matches);
  let progress=1;
  if(moving){
    const r=opening.getBoundingClientRect();
    progress=Math.max(0,Math.min(1,-r.top/Math.max(1,r.height-stage.offsetHeight)));
    if(!nativeTimeline)stage.style.setProperty('--opening-progress',progress);
  }
  const isOpening=current===opening&&Boolean(opening);
  const isDark=isOpening?moving&&progress<.37:current?.dataset.dark==='true';
  header.classList.toggle('dark',isDark);
  header.classList.toggle('opening-nav',isOpening&&isDark);
  if(openingCTA){
    const settled=!moving||progress>=.45;
    const showFeatured=!moving||progress<.36, showNext=moving&&progress<.82;
    if(settled)openingCTA.inert=false;
    if(showNext)openingNext.inert=false;
    if(showFeatured)openingShow.inert=false;
    const focused=document.activeElement;
    if((!settled&&openingCTA===focused)||(!showFeatured&&openingShow===focused)||(!showNext&&openingNext===focused)){
      const target=settled?openingCTA:openingNext;
      target.focus({preventScroll:true});
    }
    openingCTA.inert=!settled;
    openingShow.inert=!showFeatured;
    openingNext.inert=!showNext;
  }
  if(chapterNav){
    chapterNav.classList.toggle('at-footer',Boolean(footerRail&&footerRail.getBoundingClientRect().top<innerHeight/2+110));
    chapterNav.classList.toggle('on-dark',isDark);
    $$('a',chapterNav).forEach(a=>{const on=a.hash==='#'+current?.id;a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
  }
}
function queueScrollState(){if(!scrollQueued){scrollQueued=true;requestAnimationFrame(scrollState)}}
window.addEventListener('scroll',queueScrollState,{passive:true});
if(opening){window.addEventListener('resize',queueScrollState,{passive:true});motion.addEventListener('change',queueScrollState);}
scrollState();updateCartCount();
if(C.page==='knowledge'&&$('#article-grid')){const p=new URLSearchParams(location.search);activeCategory=p.get('category')||'全部';if(!$$('[data-category]').some(b=>b.dataset.category===activeCategory))activeCategory='全部';articleQuery=p.get('q')||'';$('#article-search input').value=articleQuery;filterArticles()}
if(C.page==='orders')refreshOrders();
if(C.page==='collaborate'){const d=C.read('collaboration',null);if(d)Object.entries(d).forEach(([k,v])=>{const el=$(`[name="${k}"]`);if(el)el.value=v})}
if(location.hash){requestAnimationFrame(()=>{const target=document.getElementById(decodeURIComponent(location.hash.slice(1)));target?.scrollIntoView({behavior:'instant',block:'start'})})}
})();
