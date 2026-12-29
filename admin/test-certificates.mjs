// Local tests only. Never load these certificates into the system trust store.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

export function certificates(dir){
 const openssl=args=>execFileSync('openssl',args,{cwd:dir,env:{PATH:process.env.PATH},stdio:['ignore','ignore','pipe'],timeout:10000})
 const key=['-newkey','ec','-pkeyopt','ec_paramgen_curve:prime256v1','-nodes']
 openssl(['req','-x509',...key,'-days','1','-subj','/CN=KiM test CA',
  '-addext','basicConstraints=critical,CA:TRUE','-addext','keyUsage=critical,keyCertSign',
  '-keyout','ca.key','-out','ca.pem'])
 openssl(['req','-new',...key,'-subj','/CN=localhost','-keyout','server.key','-out','server.csr'])
 writeFileSync(join(dir,'server.ext'),[
  'basicConstraints=critical,CA:FALSE','extendedKeyUsage=serverAuth',
  'subjectAltName=IP:127.0.0.1,DNS:localhost,DNS:www.localhost'
 ].join('\n'))
 openssl(['x509','-req','-in','server.csr','-CA','ca.pem','-CAkey','ca.key','-CAcreateserial',
  '-days','1','-extfile','server.ext','-out','server.pem'])
 const read=f=>readFileSync(join(dir,f))
 return {ca:read('ca.pem'),key:read('server.key'),cert:read('server.pem')}
}
