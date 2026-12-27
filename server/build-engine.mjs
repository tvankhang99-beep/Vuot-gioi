// Cloudflare không cho tạo mã lúc chạy (new Function), nên gói sẵn luật chơi trong index.html thành engine.gen.mjs.
// wrangler tự chạy tệp này trước mỗi lần chạy thử và đưa lên.
import {readFileSync,writeFileSync} from 'node:fs';
import {source} from './engine.mjs';
const [,rest]=readFileSync(new URL('./engine.mjs',import.meta.url),'utf8').split(/^const factory=new Function\(.*\);$/m);
if(!rest)throw Error('Không thấy dòng tạo factory trong engine.mjs');
writeFileSync(new URL('./engine.gen.mjs',import.meta.url),`// Sinh bởi build-engine.mjs, không sửa tay\nconst factory=function(document,window,Image,performance,setTimeout){${source}\n};${rest}`);
