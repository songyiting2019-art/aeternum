import {pavingCell} from './look/paving-cell.js';

self.onmessage=({data:{id,input}})=>{
  const result=pavingCell(input);
  const buffers=result?Object.values(result).map(a=>a.buffer):[];
  self.postMessage({id,result},buffers);
};
