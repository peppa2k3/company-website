import { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
const file=join(resolve(process.env.DATA_DIR||'./data'),'contact.sqlite');
if(!existsSync(file)){console.log('No enquiries saved yet.');process.exit(0)}
const db=new DatabaseSync(file,{readOnly:true});
try{const limit=Math.min(500,Math.max(1,Number(process.argv[2])||50));
 console.log(JSON.stringify(db.prepare('SELECT id,name,email,company,message,locale,created_at FROM inquiries ORDER BY id DESC LIMIT ?').all(Math.trunc(limit)),null,2));
}finally{db.close()}
