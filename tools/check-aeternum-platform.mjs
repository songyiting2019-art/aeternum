import {strict as assert} from 'node:assert';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {core} from './aeternum-platform.mjs';

const directory=mkdtempSync(join(tmpdir(),'globe-'));
try{
  const command=fileURLToPath(new URL('./aeternum-platform.mjs',import.meta.url));
  execFileSync(process.execPath,[command,'export',directory],{stdio:'inherit'});
  assert.match(readFileSync(join(directory,'index.html'),'utf8'),/src="\.\/src\/platform-demo.js"/);
  assert(!existsSync(join(directory,'src/layout.js')));
  assert(!existsSync(join(directory,'finish')));
  for(const name of core){
    if(name.endsWith('.js')&&name!=='platform-demo.js'){
      await import(pathToFileURL(join(directory,'src',name)));
    }
  }
  assert.throws(()=>execFileSync(process.execPath,[command,'export',directory],{stdio:'pipe'}),/not empty/);
}finally{rmSync(directory,{force:true,recursive:true});}
