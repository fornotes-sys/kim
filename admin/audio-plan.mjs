import {DatabaseSync} from 'node:sqlite'
import {articles} from './articles.mjs'
import {manifest} from './narration.mjs'
const db=new DatabaseSync(':memory:')
const plan=articles(db,ok=>{if(!ok)throw Error('Неверные данные')})
console.log(JSON.stringify(manifest(plan.view({}).missing)))
db.close()
