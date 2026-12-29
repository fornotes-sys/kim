import test from 'node:test'
import assert from 'node:assert/strict'
import {load} from 'cheerio'
import {renderPage,seed} from './site.mjs'

const originals=seed().filter(r=>r.section==='events')
const photos=[
 {image:'/media/first',alt:'Крест на Пулковских высотах'},
 {image:'/media/cover',alt:'Семья <на снимке> & друзья'},
 {image:'/media/last',alt:''}
]
const album={section:'events',id:'meeting',title:'Встреча в приходе',body:'Воскресный день',rev:2,
 kind:'album',photos,cover:1,...photos[1],published:true}
const page=(rows,name='events')=>load(renderPage(name,rows,{},null,false,false))

test('Фотогалерея · карточка альбома с обложкой, все кадры доступны без JavaScript в заданном порядке',()=>{
 const $=page([album,...originals])
 assert.equal($('.ev-story').length,1+originals.length)
 const card=$('#meeting')
 assert.equal(card.find('img').attr('src'),album.image)
 assert.equal(card.find('.ev-badge').text(),'Альбом · 3 фото')
 assert.equal(card.attr('data-event-date'),undefined)
 const collection=$(card.attr('href'))
 assert.equal(collection.attr('id'),card.attr('data-album'))
 assert.deepEqual(collection.find('figure a').map((_,a)=>$(a).attr('href')).get(),photos.map(p=>p.image))
 assert.equal(collection.find('figure').eq(1).find('figcaption').text(),photos[1].alt)
 assert.equal(collection.find('figcaption *').length,0)
 assert.equal(collection.find('img').last().attr('alt'),album.title+' · 3')
 assert.equal(collection.find('a.link-arrow').attr('href'),'#meeting')
 assert.equal($('#parish').attr('href'),originals[0].image)
 assert.equal($('#parish[data-album]').length,0)
})

test('Фотогалерея · одно подтверждённое событие на альбом, у каждой подборки собственный состав',()=>{
 const confirmed={...album,eventConfirmed:true,date:'2027-01-03',venue:'Дом',address:'Площадь, 1'}
 const second={...album,id:'concert',title:'Концерт',photos:[photos[2]],cover:0,...photos[2]}
 const $=page([confirmed,second])
 assert.equal($('.ev-story[data-event-date]').length,1)
 assert.equal($('#meeting').attr('data-venue'),confirmed.venue)
 assert.equal($('#meeting').attr('data-address'),confirmed.address)
 assert.equal($('#album-meeting figure').length,3)
 assert.equal($('#album-concert figure').length,1)
 assert.equal($('#album-concert img').attr('src'),photos[2].image)
 assert.equal($('#concert .ev-badge').text(),'Альбом · 1 фото')
})

test('Фотогалерея · на главной только обложка, при снятии альбома его снимки и подписи закрыты',()=>{
 const $=page([album,...originals],'index')
 assert.equal($('.event-tile').length,4)
 assert.equal($('.event-tile img').first().attr('src'),photos[1].image)
 assert.equal($('.event-tile a').first().attr('href'),'events.html#meeting')
 assert.ok(!$.html().includes(photos[0].image))
 for(const name of ['events','index']){
  const hidden=page([{...album,published:false,wasPublic:true},...originals],name)
  assert.equal(hidden('.ev-album,[data-album],link[href*="albums.css"]').length,0)
  for(const photo of photos)assert.ok(!hidden.html().includes(photo.image))
  assert.ok(!hidden.html().includes(photos[0].alt))
 }
})
