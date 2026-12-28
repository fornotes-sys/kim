const roles={admin:'Администратор',staff:'Сотрудник'}
const grants={
 merch:{editMerch:'Изменять и публиковать товары'},
 events:{editEvents:'Изменять и публиковать фотографии'},
 build:{editBuild:'Изменять и публиковать этапы',fund:'Менять суммы сбора'},
 notes:{retry:'Повторять отправку'},log:{},
 contacts:{exportCSV:'Выгружать CSV',removeContact:'Удалять контакты'},
 routes:{editRoutes:'Настраивать получателей'},
 bank:{checkBank:'Проверять статус платежа',editBank:'Менять и отключать терминал'},
 metrics:{editMetrics:'Менять счётчики'},backups:{snapshot:'Создавать копии'}
}
const events={note:'Новая записка',failed:'Ошибка пересылки записки',content:'Изменение материалов',backup:'Создана копия',alarm:'Ошибка копирования или проверки',access:'Вход в панель',team:'Изменение прав или уведомлений',contact:'Подтверждена подписка',unsubscribe:'Отписка',settings:'Изменение настроек'}
const sources={index:'Главная',prayer:'Молитва',merch:'Мерч',events:'Фотогалерея',build:'Строительство',other:'Другие страницы'}
const initial={"names":{"merch":"Мерч","events":"Фотогалерея","build":"Ход строительства","notes":"Записки","log":"Журнал","contacts":"Подписчики","users":"Пользователи","routes":"Уведомления","bank":"Т-Банк","metrics":"Метрики","backups":"Резервные копии"},"states":["Планируется","В работе","Завершено","Приостановлено"],"rows":[{"section":"merch","id":"product0","title":"Я человек Слова","body":"В руках святого Кирилла раскрыта книга. На её страницах первые слова Евангелия от Иоанна. Заглавная буква «С» напоминает, о каком Слове идёт речь.","image":"assets/img/merch/postcard-chelovek-slova.jpg","alt":"Открытка с изображением двух братьев","status":"","price":"","date":"","position":10,"published":true,"rev":1},{"section":"merch","id":"product1","title":"Я почитаю книги","body":"В слове «почитаю» киноварью выделено «читаю». Одно слово соединяет уважение к книге и привычку открывать её.","image":"assets/img/merch/postcard-pochitayu-knigi.jpg","alt":"Открытка с крестом и книгой","status":"","price":"","date":"","position":20,"published":true,"rev":1},{"section":"merch","id":"product2","title":"Я глаголю добро","body":"«Глаголь» и «добро» стоят рядом в старой азбуке. На открытке их имена стали пожеланием говорить друг другу добрые слова.","image":"assets/img/merch/postcard-glagolyu-dobro.jpg","alt":"Открытка с киноварной буквицей","status":"","price":"","date":"","position":30,"published":true,"rev":1},{"section":"merch","id":"shopper","title":"Шопер «Человек Слова»","body":"На одной стороне шопера изображены крест и раскрытая книга с первыми словами Евангелия от Иоанна. На другой напечатан девиз «Я человек Слова».\nРазмер шопера 35 × 38 см. Печать с двух сторон.","image":"assets/img/merch/shopper-emblem.jpg","alt":"Чёрный шопер с эмблемой храма","status":"","price":"","date":"","position":40,"published":true,"rev":1},{"section":"merch","id":"product4","title":"Чертёж на ткани и бумаге","body":"На обложке блокнота можно рассмотреть каждое окно. На худи и кружке тот же фасад стал небольшим знаком.","image":"assets/img/merch/notebook-sheet.jpg","alt":"Лист с чертежом храма для обложки блокнота","status":"","price":"","date":"","position":50,"published":true,"rev":1},{"section":"events","id":"parish","title":"Встреча на месте будущего храма","body":"Здесь, на Пулковских высотах, мы собираемся на молитву. На общем снимке самые маленькие прихожане стоят в первом ряду.","image":"assets/img/event-parish.webp","alt":"Дети и взрослые вместе со священниками машут руками на фоне Пулковских высот","status":"","price":"","date":"","position":10,"published":true,"rev":1},{"section":"events","id":"rector","title":"Молебен под открытым небом","body":"Настоятель благословляет собравшихся крестом. За его спиной поёт хор.","image":"assets/img/event-rector.webp","alt":"Настоятель в золотом облачении поднимает крест","status":"","price":"","date":"","position":20,"published":true,"rev":1},{"section":"events","id":"choir","title":"Хор поёт в поле","body":"Над Пулковскими высотами собираются тучи. Певчие следят за рукой регента.","image":"assets/img/event-choir.webp","alt":"Певчие с нотами стоят полукругом в поле","status":"","price":"","date":"","position":30,"published":true,"rev":1},{"section":"events","id":"workshop","title":"Мастер-класс «Буквица»","body":"В старинных книгах с узорной буквицы начинали главу. На занятии дети печатают такие буквы золотой краской на закладках.","image":"assets/img/event-workshop.webp","alt":"Ребёнок прижимает деревянный штамп к красной закладке","status":"","price":"","date":"","position":40,"published":true,"rev":1},{"section":"build","id":"temporary","title":"Временный храм","body":"Для первых регулярных служб нужны тёплое помещение, освещение и безопасный подход от улицы. Начать предстоит с проекта и расчёта стоимости работ.","image":"","alt":"","status":"","price":"","date":"","position":10,"published":true,"rev":1},{"section":"build","id":"temple","title":"Проект храма","body":"Как будет выглядеть каменный храм, уже можно увидеть на эскизах. Рабочие чертежи определят размеры, конструкции, материалы и расположение сетей.","image":"","alt":"","status":"","price":"","date":"","position":20,"published":true,"rev":1},{"section":"build","id":"foundation","title":"Фундамент","body":"Исследование грунта поможет выбрать конструкцию основания. До начала работ понадобится подготовить участок и организовать подъезд техники.","image":"","alt":"","status":"","price":"","date":"","position":30,"published":true,"rev":1},{"section":"build","id":"walls","title":"Стены и кровля","body":"На этом этапе предстоит возвести стены, устроить перекрытия и кровлю, установить окна и двери.","image":"","alt":"","status":"","price":"","date":"","position":40,"published":true,"rev":1},{"section":"build","id":"systems","title":"Инженерные сети","body":"Для круглогодичных служб в храме нужны электричество, отопление, вентиляция и водоснабжение.","image":"","alt":"","status":"","price":"","date":"","position":50,"published":true,"rev":1},{"section":"build","id":"finish","title":"Отделка","body":"После прокладки коммуникаций можно будет переходить к полам, штукатурке, окраске стен и столярным работам.","image":"","alt":"","status":"","price":"","date":"","position":60,"published":true,"rev":1},{"section":"build","id":"icons","title":"Иконы и утварь","body":"К открытию храма потребуется устроить иконостас, подготовить богослужебные книги, облачения и церковную утварь.","image":"","alt":"","status":"","price":"","date":"","position":70,"published":true,"rev":1}]}
const panelView=function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ;  const s=section,url='/admin/'+s,content=['merch','events','build'].includes(s),r=edit||{},photo=i=>i.image.startsWith('data:image/')?i.image:'../'+i.image 
    ; __append("\n<aside><div class=\"brand\"><img src=\"../assets/img/emblem-small.webp\" width=\"56\" alt=\"\"><span>Кирилл и Мефодий<em>Пулковские высоты</em></span></div>\n<nav>")
    ;  Object.entries(names).forEach(([key,name],i)=>{ 
    ;  if(i===0||key==='bank'){ 
    ; __append("<small>")
    ; __append(escapeFn(i?'Настройки':'Разделы'))
    ; __append("</small>")
    ;  } 
    ; __append("\n<a href=\"#")
    ; __append(escapeFn(key))
    ; __append("\" aria-current=\"")
    ; __append(escapeFn(key===s?'page':'false'))
    ; __append("\">")
    ; __append(escapeFn(name))
    ; __append("</a>")
    ;  }) 
    ; __append("</nav>\n<form method=\"post\" data-reset=\"yes\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><button class=\"exit\">Сбросить демо</button></form></aside>\n<main><header><span>Панель прихода</span><a target=\"_blank\" rel=\"noopener\" href=\"")
    ; __append(escapeFn(content?'../'+s+'.html':'../'))
    ; __append("\">Открыть сайт ↗</a></header><div class=\"demo\"><strong>ДЕМО</strong> · Изменения видны только в этом браузере. Используйте вымышленные данные. Публикация, банк и почта отключены.</div>\n<div class=\"line\"><h1>")
    ; __append(escapeFn(names[s]))
    ; __append("</h1>\n")
    ;  if(content&&!form&&write){ 
    ; __append("<a class=\"btn\" href=\"#")
    ; __append(escapeFn(s))
    ; __append("?edit=new\">＋ ")
    ; __append(escapeFn(({merch:'Добавить товар',events:'Добавить фото',build:'Добавить этап'})[s]))
    ; __append("</a>")
    ;  } 
    ; __append("</div>\n")
    ;  if(notice){ 
    ; __append("<p role=\"status\">")
    ; __append(escapeFn(notice))
    ; __append("</p>")
    ;  } 
    ; __append("\n")
    ;  if(['users','routes','contacts','log'].includes(s)){ 
    ; __append( include('team') )
    ; __append("\n")
    ;  }else if(content&&form){ 
    ; __append("\n<form method=\"post\" enctype=\"multipart/form-data\" action=\"")
    ; __append(escapeFn(url))
    ; __append("\" class=\"box\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(r.id))
    ; __append("\"><input type=\"hidden\" name=\"rev\" value=\"")
    ; __append(escapeFn(r.rev))
    ; __append("\">\n<h2>")
    ; __append(escapeFn(edit?'Редактирование':'Новая запись'))
    ; __append("</h2>\n<label>Название<input name=\"title\" maxlength=\"120\" required value=\"")
    ; __append(escapeFn(r.title))
    ; __append("\"></label>\n<label>Описание<textarea name=\"body\" rows=\"5\" maxlength=\"4000\">")
    ; __append(escapeFn(r.body))
    ; __append("</textarea></label>\n<div class=\"fields\"><label>Порядок на странице<input type=\"number\" min=\"0\" max=\"9999\" name=\"position\" required value=\"")
    ; __append(escapeFn(r.position??(items.length+1)*10))
    ; __append("\"></label>\n")
    ;  if(s==='merch'){ 
    ; __append("<label>Цена, ₽ · необязательно<input name=\"price\" type=\"number\" min=\"1\" value=\"")
    ; __append(escapeFn(r.price))
    ; __append("\"></label>\n")
    ;  }else{ 
    ; __append("<label>Дата<input type=\"date\" name=\"date\" value=\"")
    ; __append(escapeFn(r.date))
    ; __append("\"></label>")
    ;  } 
    ; __append("</div>\n")
    ;  if(s==='build'){ 
    ; __append("<label>Состояние этапа<select name=\"status\"><option value=\"\">Не указывать</option>")
    ;  states.forEach(t=>{ 
    ; __append("<option ")
    ; __append(escapeFn(t===r.status?'selected':''))
    ; __append(">")
    ; __append(escapeFn(t))
    ; __append("</option>")
    ;  }) 
    ; __append("</select></label>")
    ;  } 
    ; __append("\n")
    ;  if(r.image){ 
    ; __append("<img class=\"preview\" src=\"")
    ; __append(escapeFn(photo(r)))
    ; __append("\" alt=\"")
    ; __append(escapeFn(r.alt))
    ; __append("\">")
    ;  } 
    ; __append("\n<label>")
    ; __append(escapeFn(r.image?'Заменить фотографию':'Фотография'))
    ; __append("<input type=\"file\" name=\"photo\" accept=\"image/png,image/webp,image/jpeg\" ")
    ; __append(escapeFn(!r.image&&s!=='build'?'required':''))
    ; __append("></label><p>JPEG, PNG или WebP до 8 МБ. Для замены выберите новый файл.</p>\n<label>Описание изображения<input name=\"alt\" maxlength=\"250\" value=\"")
    ; __append(escapeFn(r.alt))
    ; __append("\"></label>\n<div class=\"actions\"><button name=\"action\" value=\"publish\">")
    ; __append(escapeFn(r.published?'Обновить на сайте':'Опубликовать'))
    ; __append("</button>\n<button class=\"sub\" name=\"action\" value=\"draft\">")
    ; __append(escapeFn(r.published?'Снять с публикации':'В черновики'))
    ; __append("</button><a href=\"#")
    ; __append(escapeFn(s))
    ; __append("\">Отмена</a></div>\n</form>\n")
    ;  }else if(content){ 
    ; __append("\n<p>На сайте · ")
    ; __append(escapeFn(items.filter(i=>i.published).length))
    ; __append("　 Черновики · ")
    ; __append(escapeFn(items.filter(i=>!i.published).length))
    ; __append("</p>\n")
    ;  if(s==='build'){ 
    ; __append("<details class=\"box\"><summary>Цель и сумма сбора</summary><fieldset ")
    ; __append(escapeFn(can("fund")?"":"disabled"))
    ; __append("><form method=\"post\" action=\"")
    ; __append(escapeFn(url))
    ; __append("\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><div class=\"fields\"><label>Цель, ₽<input type=\"number\" name=\"goal\" min=\"1\" value=\"")
    ; __append(escapeFn(fund.goal))
    ; __append("\"></label><label>Собрано, ₽<input type=\"number\" name=\"raised\" min=\"0\" value=\"")
    ; __append(escapeFn(fund.raised))
    ; __append("\"></label></div><p>Укажите проверенные суммы вручную. Очистите оба поля, чтобы скрыть цифры.</p><button name=\"action\" value=\"fund\">Сохранить</button></form></fieldset></details>")
    ;  } 
    ; __append("\n")
    ;  if(s==='merch'){ 
    ; __append("<p>На главной показан шопер. Указанная цена не включает онлайн-продажи.</p>")
    ;  } 
    ; __append("\n")
    ;  if(s==='events'){ 
    ; __append("<p>Первые четыре опубликованных фотографии попадают на главную.</p>")
    ;  } 
    ; __append("\n<div class=\"list\">")
    ;  for(const i of items){ 
    ; __append("<a class=\"row\" ")
    ;  if(write){ 
    ; __append("href=\"#")
    ; __append(escapeFn(s))
    ; __append("?edit=")
    ; __append(escapeFn(i.id))
    ; __append("\"")
    ;  } 
    ; __append(">\n")
    ;  if(i.image){ 
    ; __append("<img src=\"")
    ; __append(escapeFn(photo(i)))
    ; __append("\" alt=\"\" loading=\"lazy\">")
    ;  }else{ 
    ; __append("<strong>")
    ; __append(escapeFn(i.position))
    ; __append("</strong>")
    ;  } 
    ; __append("\n<div><h3>")
    ; __append(escapeFn(i.title))
    ; __append("</h3><p>")
    ; __append(escapeFn([i.status,i.date,i.price?i.price+' ₽':'',i.body].filter(Boolean).join(' · ')))
    ; __append("</p></div>\n<span class=\"")
    ; __append(escapeFn(i.published?'ok':'draft'))
    ; __append("\">")
    ; __append(escapeFn(i.published?'На сайте':'Черновик'))
    ; __append("</span>")
    ;  if(write){ 
    ; __append("<b>›</b>")
    ;  } 
    ; __append("</a>")
    ;  } 
    ; __append("</div>\n")
    ;  }else if(s==='notes'){ 
    ; __append("\n<p>")
    ; __append(escapeFn(ready?'Примеры записок. Отправка писем отключена.':'Приём выключен. Настройте SMTP и адрес прихода на сервере.'))
    ; __append("</p>\n")
    ;  if(!notes.length){ 
    ; __append("<p>Записок пока нет.</p>")
    ;  } 
    ; __append("\n")
    ;  for(const n of notes){ 
    ; __append("\n<article class=\"box\"><small>")
    ; __append(escapeFn(new Date(n.created).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'})))
    ; __append(" · ")
    ; __append(escapeFn(({sent:'Отправлено · пример',pending:'В очереди',failed:'Ошибка отправки'})[n.state]))
    ; __append(" · № ")
    ; __append(escapeFn(n.id.slice(0,8)))
    ; __append("</small>\n<h2>")
    ; __append(escapeFn(n.title))
    ; __append("</h2><p>")
    ; __append(escapeFn(n.body))
    ; __append("</p>\n")
    ;  if(n.state==='failed'&&ready&&write){ 
    ; __append("<form method=\"post\" action=\"/admin/notes\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(n.id))
    ; __append("\"><button>Отправить повторно</button></form>")
    ;  } 
    ; __append("</article>\n")
    ;  } 
    ; __append("\n")
    ;  }else if(s==='metrics'){ 
    ; __append("<fieldset ")
    ; __append(escapeFn(write?"":"disabled"))
    ; __append(">\n<form action=\"")
    ; __append(escapeFn(url))
    ; __append("\" method=\"post\" class=\"box\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\">\n<h2>Счётчики сайта</h2><p>Счётчики подключаются только на публичных страницах. Панель управления исключена. Вебвизор выключен.</p>\n<label>Номер Яндекс Метрики<input inputmode=\"numeric\" name=\"ya\" value=\"")
    ; __append(escapeFn(metrics.ya))
    ; __append("\" placeholder=\"12345678\"></label>\n<label>Google Analytics 4<input name=\"ga\" value=\"")
    ; __append(escapeFn(metrics.ga))
    ; __append("\" placeholder=\"G-XXXXXXXXXX\"></label>\n<label><input name=\"active\" type=\"checkbox\" ")
    ; __append(escapeFn(metrics.active?'checked':''))
    ; __append("> Включить указанные счётчики</label><button>Сохранить</button></form></fieldset>\n")
    ;  }else if(s==='bank'){ 
    ; __append("<fieldset ")
    ; __append(escapeFn(write?"":"disabled"))
    ; __append(">\n<form method=\"post\" action=\"")
    ; __append(escapeFn(url))
    ; __append("\" class=\"box\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\">\n<h2>Интернет-эквайринг</h2><p>Приём оплаты закрыт. Здесь можно сохранить параметры терминала и запросить статус уже существующего платежа. Режим обозначает тип выданных банком данных.</p>\n<label>Терминал<select name=\"mode\"><option value=\"test\">Тестовый</option><option value=\"live\" ")
    ; __append(escapeFn(bank.mode==='live'?'selected':''))
    ; __append(">Боевой</option></select></label>\n<label>Учебный ключ · DEMO-123<input name=\"terminal\" placeholder=\"DEMO-123\" pattern=\"DEMO-[0-9]+\" title=\"Введите DEMO- и цифры\" required value=\"")
    ; __append(escapeFn(bank.terminal))
    ; __append("\"></label>\n<p>Пароль терминала в демоверсии не требуется.</p>\n<button>Сохранить настройки</button></form></fieldset>\n")
    ;  if(bank.configured&&can("checkBank")){ 
    ; __append("<form method=\"post\" action=\"")
    ; __append(escapeFn(url))
    ; __append("\" class=\"box\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><label>Идентификатор платежа · PaymentId<input name=\"payment\" inputmode=\"numeric\" required></label><button name=\"action\" value=\"check\">Запросить статус</button></form>")
    ;  } 
    ;  if(bank.configured&&write){ 
    ; __append("\n<details class=\"box\"><summary>Отключить терминал</summary><form method=\"post\" action=\"")
    ; __append(escapeFn(url))
    ; __append("\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><p>Сохранённые ранее резервные копии останутся без изменений.</p><button name=\"action\" value=\"clear\">Удалить настройки терминала</button></form></details>")
    ;  } 
    ; __append("\n")
    ;  }else{ 
    ; __append("\n<form method=\"post\" action=\"")
    ; __append(escapeFn(url))
    ; __append("\" class=\"box\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><h2>")
    ; __append(escapeFn(stale?'Нужна свежая копия':'Последняя копия'))
    ; __append("</h2>\n<p>")
    ; __append(escapeFn(backups[0]?.health))
    ; __append("</p><p>Здесь можно проверить сценарий создания копии на примере. Реальные файлы не создаются. Время московское.</p>\n")
    ;  if(write){ 
    ; __append("<button>Создать и проверить копию</button>")
    ;  } 
    ; __append("</form>\n")
    ;  for(const f of backups){ 
    ; __append("<div class=\"line file\"><span>")
    ; __append(escapeFn(f.time))
    ; __append(" · ")
    ; __append(escapeFn(Math.ceil(f.size/1024)))
    ; __append(" КБ</span><span>")
    ; __append(escapeFn(f.health))
    ; __append("</span><a href=\"#backups?verify=")
    ; __append(escapeFn(f.name))
    ; __append("\">Проверить</a></div>")
    ;  } 
    ; __append("\n")
    ;  } 
    ; __append("</main>")
  }
  return __output;

}
const teamView=function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ;  const date=v=>new Date(v).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'}) 
    ; __append("\n")
    ;  if(section==='users'){ 
    ; __append("\n<p>Администратор управляет всеми разделами и пользователями. Для сотрудника отметьте доступные разделы и действия. Выбор действия автоматически даёт просмотр раздела.</p>\n")
    ;  for(const u of [{email:'',role:'staff',permissions:[]},...users]){ 
    ; __append("\n<form method=\"post\" class=\"box\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\">\n<h2>")
    ; __append(escapeFn(u.email||'Новый пользователь'))
    ; __append("</h2>\n<label>Почта для входа<input type=\"email\" name=\"email\" required value=\"")
    ; __append(escapeFn(u.email))
    ; __append("\" ")
    ; __append(escapeFn(u.email?'readonly':''))
    ; __append("></label>\n<label class=\"role-choice\">Роль<select name=\"role\">")
    ;  for(const [k,v] of Object.entries(roles)){ 
    ; __append("<option value=\"")
    ; __append(escapeFn(k))
    ; __append("\" ")
    ; __append(escapeFn(u.role===k?'selected':''))
    ; __append(">")
    ; __append(escapeFn(v))
    ; __append("</option>")
    ;  } 
    ; __append("</select></label>\n<fieldset class=\"permissions\"><legend>Доступ сотрудника</legend>\n")
    ;  for(const [key,actions] of Object.entries(grants)){ 
    ; __append("\n<div><label><input type=\"checkbox\" name=\"rights\" value=\"")
    ; __append(escapeFn(key))
    ; __append("\" ")
    ; __append(escapeFn(u.permissions.includes(key)?'checked':''))
    ; __append("><strong>")
    ; __append(escapeFn(names[key]))
    ; __append("</strong> · просмотр</label>\n")
    ;  for(const [action,label] of Object.entries(actions)){ 
    ; __append("<label><input type=\"checkbox\" name=\"rights\" value=\"")
    ; __append(escapeFn(action))
    ; __append("\" ")
    ; __append(escapeFn(u.permissions.includes(action)?'checked':''))
    ; __append(">")
    ; __append(escapeFn(label))
    ; __append("</label>")
    ;  } 
    ; __append("</div>\n")
    ;  } 
    ; __append("</fieldset>\n\n<button>")
    ; __append(escapeFn(u.email?'Сохранить':'Добавить пользователя'))
    ; __append("</button>\n")
    ;  if(u.email){ 
    ; __append("<details><summary>Отозвать доступ</summary><button name=\"action\" value=\"remove\">Удалить пользователя и убрать из уведомлений</button></details>")
    ;  } 
    ; __append("</form>\n")
    ;  } 
    ; __append("\n")
    ;  }else if(section==='routes'){ 
    ; __append("\n<p>Все события попадают в журнал. Для отправки по почте укажите адреса через запятую. Пустое поле отключает письма. Тексты записок и адреса подписчиков в уведомления не входят.</p>\n<p>")
    ; __append(escapeFn(enabled?'Демонстрационные маршруты':'Для отправки писем настройте SMTP'))
    ; __append("</p>\n")
    ;  if(users.length){ 
    ; __append("<p>Пользователи · ")
    ; __append(escapeFn(users.map(u=>u.email).join(', ')))
    ; __append("</p>")
    ;  } 
    ; __append("\n<form class=\"box\" method=\"post\"><fieldset ")
    ; __append(escapeFn(write?"":"disabled"))
    ; __append("><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\">\n")
    ;  for(const [k,v] of Object.entries(events)){ 
    ; __append("<label>")
    ; __append(escapeFn(v))
    ; __append("<input name=\"")
    ; __append(escapeFn(k))
    ; __append("\" value=\"")
    ; __append(escapeFn((routes[k]||[]).join(', ')))
    ; __append("\" placeholder=\"Только журнал\"></label>")
    ;  } 
    ; __append("\n")
    ;  if(write){ 
    ; __append("<button>Сохранить получателей</button>")
    ;  } 
    ; __append("</fieldset></form>\n")
    ;  }else if(section==='contacts'){ 
    ; __append("\n<p>Подтверждённых подписок · ")
    ; __append(escapeFn(contacts.length))
    ; __append(". Адреса из записок сюда не добавляются.</p>\n")
    ;  if(!enabled){ 
    ; __append("<p>Форма подписки появится после настройки SMTP.</p>")
    ;  } 
    ; __append("\n")
    ;  if(contacts.length&&can("exportCSV")){ 
    ; __append("<a class=\"btn\" href=\"#contacts\" data-export>Скачать пример CSV</a><p>Перед отправкой обновите список и включите в каждое письмо индивидуальную ссылку отписки.</p>")
    ;  } 
    ; __append("\n")
    ;  for(const c of contacts){ 
    ; __append("<details class=\"box\"><summary>")
    ; __append(escapeFn(c.email))
    ; __append(" · ")
    ; __append(escapeFn(sources[c.source]))
    ; __append("</summary>\n<p>Заявка ")
    ; __append(escapeFn(date(c.requested)))
    ; __append(" · Подтверждение ")
    ; __append(escapeFn(date(c.confirmed)))
    ; __append("</p>\n")
    ;  if(write){ 
    ; __append("<form method=\"post\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(c.id))
    ; __append("\"><button>Удалить контакт</button></form>")
    ;  } 
    ; __append("</details>")
    ;  } 
    ; __append("\n")
    ;  }else{ 
    ; __append("\n<p>Последние 200 событий · Московское время</p>\n")
    ;  for(const a of activity){ 
    ; __append("<article class=\"box\"><strong>")
    ; __append(escapeFn(events[a.kind]))
    ; __append("</strong><div>")
    ; __append(escapeFn(date(a.stamp)))
    ; __append(" · ")
    ; __append(escapeFn(a.actor))
    ; __append(" · ")
    ; __append(escapeFn(a.status))
    ; __append("</div></article>")
    ;  } 
    ; __append("\n")
    ;  } 
    ; __append("\n")
  }
  return __output;

}