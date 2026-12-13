(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const orders=JSON.parse($('orders').textContent),tasks=JSON.parse($('catalog').textContent);
 const labels=['Labels','Last delivery','Suppliers'];
 const money=v=>'$'+v.toLocaleString('en-US');
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const shapes=[
 'M20 1 26.2 13.2 39.5 15.4 29.9 25 32 38.5 20 32.3 8 38.5 10.1 25 .5 15.4 13.8 13.2Z',
 'M18 4 Q20 .6 22 4 L39 34 Q40.5 37.5 37.3 37.5 H2.7 Q-.5 37.5 1 34 Z',
 'M20 0 37.3 10 37.3 30 20 40 2.7 30 2.7 10Z'];
 const icon=(i)=>'<svg viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient x1="0" y1="0" x2=".35" y2="1" id="m'+i+'"><stop stop-color="var(--t3)"/><stop offset=".57" stop-color="var(--t2)"/><stop offset="1" stop-color="var(--t1)"/></linearGradient><linearGradient id="shine'+i+'" x2="0" y2="1"><stop stop-color="white" stop-opacity=".88"/><stop offset=".6" stop-color="white" stop-opacity=".12"/><stop offset="1" stop-color="white" stop-opacity=".65"/></linearGradient></defs><path d="'+shapes[i]+'" fill="url(#m'+i+')" stroke="url(#shine'+i+')" stroke-width=".9"/></svg>';
 $('measures').innerHTML=labels.map((label,i)=>'<div class="measure m'+(i+1)+'">'+icon(i)+'<div class="track" aria-hidden="true"><i></i></div><div class="readout"><b></b><small>'+label+'</small></div></div>').join('');
 let selected;
 for(const item of orders){
   const button=document.createElement('button');
   button.type='button';button.dataset.order=item.id;button.textContent=item.id;
   button.onclick=()=>choose(item);
   $('order-tabs').append(button);
 }
 function choose(item){
   selected=item;
   for(const button of $('order-tabs').children)button.setAttribute('aria-pressed',String(button.dataset.order===item.id));
   const labels=[item.quantity,'Day '+item.day,item.lines.length+' of 4'];
   const widths=[item.quantity/Math.max(...orders.map(o=>o.quantity)),item.day/Math.max(...orders.map(o=>o.day)),item.lines.length/4];
   [...$('measures').children].forEach((el,i)=>{
     el.querySelector('b').textContent=labels[i];
     el.querySelector('i').style.width=(widths[i]*100)+'%';
   });
   const byDayFive=item.lines.reduce((n,l)=>n+(l.day<=5?l.units:0),0);
   const ontime=item.day<=5, enough=item.quantity>=280;
   const accepted=ontime&&enough&&item.cost===item.optimum;
   $('outcome').parentElement.classList.toggle('bad',!accepted);
   $('outcome').textContent=(accepted?'Accept':'Return')+' · '+money(item.cost);
   $('why').textContent=!ontime?'Only '+byDayFive+' labels arrive by day 5.':!enough?'Too few labels.':accepted?'On time, at the lowest cost.':money(item.cost-item.optimum)+' more than the cheapest valid order.';
 }
 choose(orders[0]);
 function explain(){
   const o=selected;
   $('math-heading').textContent=o.id+' · '+money(o.cost);
   const rows=o.lines.map(l=>'<tr><td>'+l.vendor+'</td><td>'+l.packs+'</td><td>'+l.units+'</td><td>'+money(l.goods)+'</td><td>'+money(l.freight)+'</td><td>'+money(l.rebate)+'</td><td>'+l.day+'</td></tr>').join('');
   $('details').innerHTML='<p>Order at least 280 labels. Each supplier can deliver up to 168 labels in whole packs. Every shipment must arrive by day 5.</p><div class="scroll" tabindex="0"><table><thead><tr><th>Vendor</th><th>Packs</th><th>Labels</th><th>Goods</th><th>Freight</th><th>Rebate</th><th>Day</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
   const total=document.createElement('p'),sum=name=>o.lines.reduce((n,l)=>n+l[name],0);
   total.textContent=money(sum('goods'))+' for goods + '+money(sum('freight'))+' for freight − '+money(sum('rebate'))+' in rebates = '+money(o.cost)+'. '+o.quantity+' labels arrive by day '+o.day+'.';
   const note=document.createElement('p');note.style.marginTop='12px';
   note.textContent='The minimum is '+money(o.optimum)+' across all feasible pack combinations. The bars compare quantities and dates with the largest order and latest delivery shown, and suppliers with the four available.';
   $('details').append(total,note);$('math').showModal();
 }
 $('info').onclick=$('explain').onclick=explain;
 $('math').onclick=e=>{if(e.target===$('math')) {
   const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();
 }};
 const categories=['All',...new Set(tasks.map(t=>t.category))];
 let selectedTab='All',extended=false;
 for(const type of categories){
  const b=document.createElement('button');
  b.type='button';b.textContent=type;
  b.onclick=()=>{selectedTab=type;extended=false;draw()};
  $('tabs').append(b);
 }
 function draw(){
   const q=$('find').value.trim().toLowerCase();
   const filtered=tasks.filter(t=>(selectedTab==='All'||selectedTab===t.category)&&[t.role,t.title,t.code,t.category].join(' ').toLowerCase().includes(q));
   for(const b of $('tabs').children)b.setAttribute('aria-pressed',String(selectedTab===b.textContent));
   const displayed=extended?filtered:filtered.slice(0,6);
   $('grid').innerHTML=displayed.map(t=>{
     const colors=[['#56efd9','#17c8c126'],['#cea6ff','#a47fff27'],['#ffc588','#ff966423'],['#90c3ff','#63a5fc29']][t.color];
     return '<a class="task" data-palette="'+t.color+'" style="--dark-tone:'+colors[0]+';--glow:'+colors[1]+'" href="practice.html#/case/'+t.id+'">'+
       '<span class="task-head"><b>'+escape(t.role)+'</b><i aria-hidden="true">↗</i></span>'+
       '<div class="glyph"><svg viewBox="0 0 110 82" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+t.art+'</svg></div>'+
       '<h3>'+escape(t.title)+'</h3><span class="task-foot"><span>'+escape(t.category)+'</span><span>'+escape(t.code)+'</span></span></a>';
   }).join('');
   $('no-results').hidden=!!filtered.length;
   $('shown').textContent=displayed.length+' of '+filtered.length+' workshops';
   $('expand').hidden=filtered.length<=6;
   $('expand').setAttribute('aria-expanded',String(extended));
   $('expand').textContent=extended?'Show fewer ↑':'Show all '+filtered.length+' workshops ↓';
 }
 $('expand').onclick=()=>{extended=!extended;draw();if(!extended)$('examples').scrollIntoView()};
 $('find').oninput=()=>{extended=false;draw()};
 $('reset').onclick=()=>{selectedTab='All';$('find').value='';extended=false;draw();$('find').focus()};
 const reveal=shown=>{$('menu').hidden=!shown;$('open').setAttribute('aria-expanded',String(shown))};
 $('open').onclick=()=>reveal($('menu').hidden);
 document.addEventListener('click',e=>{if(!e.target.closest('#open'))reveal(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('menu').hidden){reveal(false);$('open').focus()}});
 window.addEventListener('resize',()=>{if(innerWidth>680)reveal(false)});
 draw();
})();
