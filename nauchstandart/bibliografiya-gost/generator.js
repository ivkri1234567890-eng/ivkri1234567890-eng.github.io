/* Local bibliographic description builder: no API, no analytics. */
(function(){
"use strict";
function clean(v){return String(v??"").trim().replace(/\s+/g," ")}
function ending(v){return /[.!?]$/.test(v)?v:v+"."}
function zone(v){return " — "+v}
function isDate(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false; const [y,m,d]=s.split("-").map(Number), dt=new Date(Date.UTC(y,m-1,d));return y>=1000&&dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d}
function localToday(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")}
function dateFormat(v){return v.split("-").reverse().join(".")}
function generateRecord(type,raw,today=localToday()){
 const x=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,clean(v)]));
 const errors=[];
 function need(k,label){if(!x[k])errors.push("Укажите "+label+".")}
 function checkYear(k,label,required=true){
  if(required)need(k,label);
  if(x[k]&&(!/^\d{4}$/.test(x[k])||Number(x[k])<1000||Number(x[k])>Number(today.slice(0,4))+1))errors.push(label+": введите четырёхзначный год (1000–"+(Number(today.slice(0,4))+1)+").");
 }
 function checkUrl(){
  if(!x.url){errors.push("Укажите URL страницы.");return}
  try{const u=new URL(x.url);if(!/^https?:\/\//i.test(x.url)||!["http:","https:"].includes(u.protocol)||!u.hostname||u.username||u.password||/\s/.test(x.url))throw Error()}catch{errors.push("URL должен начинаться с http:// или https:// и не содержать пробелов или учётных данных.")}
  if(!x.accessed)errors.push("Укажите фактическую дату обращения к странице.");
  else if(!isDate(x.accessed)||x.accessed>today)errors.push("Дата обращения должна быть действительной и не позднее сегодняшней.");
 }
 function doi(v){
  if(!v)return "";
  const d=v.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,"").replace(/^DOI\s*:\s*/i,"");
  if(!/^10\.\d{4,9}\/[^\s<>]+$/i.test(d))errors.push("DOI: укажите идентификатор вида 10.1234/abc или ссылку https://doi.org/…");
  return d;
 }
 function titled(){let t=x.title;if(x.subtitle)t+=" : "+x.subtitle;if(x.authors)t+=" / "+x.authors;return ending(t)}
 function online(){return zone("URL: "+x.url+" (дата обращения: "+dateFormat(x.accessed)+").")}
 need("title","название");
 if(type==="book"){
  need("city","место издания");need("publisher","издательство");checkYear("year","Год издания");
  if(x.pages&&(!/^[1-9]\d{0,5}$/.test(x.pages)))errors.push("Объём книги: введите целое число страниц.");
  if(x.isbn&&!/^[0-9Xx -]{10,25}$/.test(x.isbn))errors.push("ISBN: введите номер только с цифрами, дефисами или X.");
  if(errors.length)return{errors};
  let s=titled();if(x.edition)s+=zone(ending(x.edition));
  s+=zone(x.city+" : "+x.publisher+", "+x.year+".");
  if(x.pages)s+=zone(x.pages+" с.");
  if(x.isbn)s+=zone("ISBN "+x.isbn+".");
  return{record:s+zone("Текст : непосредственный."),errors:[]};
 }
 if(type==="article"){
  need("journal","название журнала");checkYear("year","Год выпуска");
  if(!x.pages && !x.articleNo && x.medium!=="electronic")errors.push("Укажите страницы статьи или её номер.");
  const match=x.pages?.match(/^([1-9]\d{0,6})(?:\s*[-–—]\s*([1-9]\d{0,6}))?$/);
  if(x.pages&&(!match||(match[2]&&Number(match[2])<Number(match[1]))))errors.push("Страницы: укажите номер или возрастающий диапазон, например 12–18.");
  const d=doi(x.doi);
  if(x.medium==="electronic"){if(!x.url&&!d)errors.push("Для электронной статьи укажите URL или DOI.");if(x.url)checkUrl();}
  if(errors.length)return{errors};
  let s=titled()+(d?zone("DOI "+d+"."):"")+zone("Текст : "+(x.medium==="electronic"?"электронный":"непосредственный")+" // "+ending(x.journal));
  let issue=x.year;
  if(x.volume)issue+=", Т. "+x.volume;
  if(x.issue)issue+=", № "+x.issue;
  s+=zone(ending(issue));
  if(x.pages)s+=zone("С. "+match[1]+(match[2]?"–"+match[2]:"")+".");
  if(x.articleNo)s+=zone("Номер статьи: "+ending(x.articleNo));
  if(x.medium==="electronic"&&x.url)s+=online();
  return{record:s,errors:[]};
 }
 if(type==="site"){
  need("siteName","название сайта");checkUrl();
  if(x.published&&!isDate(x.published))errors.push("Дата публикации должна быть действительной.");
  if(x.published&&x.published>today)errors.push("Дата публикации не может быть позднее текущей даты.");
  if(x.published&&x.accessed&&x.published>x.accessed)errors.push("Дата публикации не может быть позднее даты обращения.");
  if(errors.length)return{errors};
  let s=titled()+zone("Текст : электронный // "+ending(x.siteName));
  if(x.published)s+=zone(dateFormat(x.published)+".");
  return{record:s+online(),errors:[]};
 }
 return{errors:["Неизвестный вид источника."]};
}
if(typeof module!=="undefined"&&module.exports){module.exports={generateRecord};return}
const form=document.getElementById("bib-form"),kind=document.getElementById("bib-type"),result=document.getElementById("bib-result"),status=document.getElementById("bib-status"),err=document.getElementById("bib-errors"),copy=document.getElementById("bib-copy"),save=document.getElementById("bib-save"),examples=document.getElementById("bib-example"),panels=[...form.querySelectorAll("fieldset[data-kind]")];
function clearResult(){result.value="";copy.disabled=true;save.disabled=true;status.textContent="";err.textContent=""}
function switchMedium(){
 const article=panels.find(x=>x.dataset.kind==="article"),electronic=article.querySelector('[name="medium"]').value==="electronic", net=article.querySelector(".net-fields");
 net.hidden=!electronic;net.querySelectorAll("input").forEach(i=>i.disabled=article.disabled||!electronic);
}
function changeType(){panels.forEach(p=>{p.hidden=p.dataset.kind!==kind.value;p.disabled=p.hidden});switchMedium();clearResult()}
function currentPanel(){return panels.find(x=>x.dataset.kind===kind.value)}
kind.addEventListener("change",changeType);
form.addEventListener("input",e=>{if(e.target.name==="medium")switchMedium();clearResult()});
form.addEventListener("submit",e=>{
 e.preventDefault();clearResult();
 const panel=currentPanel(),raw={};panel.querySelectorAll("input,select").forEach(el=>{if(!el.disabled)raw[el.name]=el.value});
 const out=generateRecord(kind.value,raw);
 if(out.errors.length){err.textContent=out.errors.join(" ");err.focus();return;}
 result.value=out.record;copy.disabled=false;save.disabled=false;status.textContent="Запись готова. Сверьте её с источником и требованиями редакции.";
});
function setExample(){
 clearResult();kind.value="site";changeType();
 const p=currentPanel();
 p.querySelector('[name="title"]').value="ГОСТ Р 7.0.100-2018. Библиографическая запись. Библиографическое описание. Общие требования и правила составления";
 p.querySelector('[name="siteName"]').value="Росстандарт";
 p.querySelector('[name="url"]').value="https://protect.gost.ru/gost/details/389dfd5a-535a-458a-81c3-14b729b1cee1";
 p.querySelector('[name="accessed"]').value="";
 p.querySelector('[name="published"]').value="";
 p.querySelector('[name="authors"]').value="";
 p.querySelector('[name="subtitle"]').value="";
 status.textContent="Заполнен пример по официальному каталогу. Укажите дату, когда вы открыли страницу.";
 p.querySelector('[name="accessed"]').focus();
}
examples.addEventListener("click",setExample);
document.getElementById("bib-clear").addEventListener("click",()=>{form.reset();changeType();kind.focus()});
copy.addEventListener("click",async()=>{if(!result.value)return;try{await navigator.clipboard.writeText(result.value);status.textContent="Запись скопирована."}catch{result.focus();result.select();status.textContent="Текст выделен — скопируйте вручную."}});
save.addEventListener("click",()=>{if(!result.value)return;const u=URL.createObjectURL(new Blob(["\uFEFF"+result.value+"\r\n"],{type:"text/plain;charset=utf-8"}));const a=document.createElement("a");a.href=u;a.download="bibliografiya-gost.txt";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);status.textContent="Файл TXT подготовлен."});
changeType();
})();