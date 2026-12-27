(function(){
const u=document.getElementById('urgent'), r=document.getElementById('request'), feedback=document.getElementById('status');
function update(){
 const s=document.querySelector('input[name="service"]:checked');
 const price=Number(s.value)*(u.checked?1.5:1);
 const total=price.toLocaleString('ru-RU')+' ₽';
 document.getElementById('calc-price').textContent=total;
 document.getElementById('total').classList.add('js-ready');
 r.value='НаучСтандарт: '+s.dataset.label+'\nОриентир: '+total+'\nСрочность: '+(u.checked?'да':'нет')+'\nОбъём, требования и срок: ';
 document.getElementById('send-wa').href='https://wa.me/79875569563?text='+encodeURIComponent(r.value);
 document.getElementById('send-tg').href='https://t.me/+79875569563?text='+encodeURIComponent(r.value);
 document.getElementById('send-mail').href='mailto:iv.kri1234567890@gmail.com?subject='+encodeURIComponent('Заявка — НаучСтандарт')+'&body='+encodeURIComponent(r.value);
 feedback.textContent='';
}
document.querySelectorAll('input[name="service"],#urgent').forEach(el=>{el.addEventListener('change',update);el.addEventListener('input',update)});
document.getElementById('copy').addEventListener('click',async()=>{update();try{await navigator.clipboard.writeText(r.value);feedback.textContent='Заявка скопирована.'}catch(e){r.focus();r.select();feedback.textContent='Выделите и скопируйте текст вручную.'}});
document.getElementById('max-copy').addEventListener('click',async()=>{const s=document.getElementById('max-status');try{await navigator.clipboard.writeText('+79875569563');s.textContent='Номер скопирован.'}catch(e){s.textContent='Скопируйте +7 987 556-95-63 вручную.'}});
update();
})();