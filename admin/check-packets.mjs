// Private input is optional for the local audit. Never used by the running site.
import {readFileSync} from 'node:fs'
import {privateProposals} from './article-proposals.mjs'

export const packets=[process.env.KIM_DRAFTS_FILE,process.env.KIM_DRAFTS_FILE_150]
 .filter(Boolean).map(file=>({file,...privateProposals(readFileSync(file))}))
if(new Set(packets.map(p=>p.batch.receipt)).size!==packets.length)throw Error('Для проверки выберите разные подборки.')
export const privateItems=packets.flatMap(p=>p.items)
export const privateBriefs=new Map(packets.flatMap(p=>[...p.notes]))
