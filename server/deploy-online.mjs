// Run from a networked terminal. Only deploy after the local room test passes.
import {spawn,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {stripVTControlCharacters} from 'node:util';

const cwd=fileURLToPath(new URL('../',import.meta.url));
const dry=process.argv[2]==='--dry-run';
if(process.argv.length>(dry?3:2))throw Error('Usage: node server/deploy-online.mjs [--dry-run]');
function node(script,...args){
  const result=spawnSync(process.execPath,['server/'+script+'.mjs',...args],{cwd,stdio:'inherit'});
  if(result.error)throw result.error;
  if(result.status!==0)process.exit(result.status??1);
}
node('build-engine');
node('test-room');
const installed=spawnSync('wrangler --version',{cwd,shell:true,encoding:'utf8',stdio:['ignore','pipe','ignore']});
const wrangler=installed.status===0&&/\b4\.177\.0\b/.test(installed.stdout)?'wrangler':'npx --yes wrangler@4.177.0';
const cmd=wrangler+' deploy'+(dry?' --dry-run':'');
const cli=spawn(cmd,{cwd,shell:true,stdio:['inherit','pipe','inherit'],env:{...process.env,NO_COLOR:'1',WRANGLER_HIDE_BANNER:'true'}});
let output='';
cli.stdout.setEncoding('utf8');
cli.stdout.on('data',chunk=>{output+=chunk;process.stdout.write(chunk);});
const status=await new Promise((resolve,reject)=>{cli.once('error',reject);cli.once('close',resolve);});
if(status!==0)process.exit(status??1);
if(!dry){
  const url=stripVTControlCharacters(output).match(/https:\/\/flat-hall-1f96\.[a-z\d-]+\.workers\.dev\b/i)?.[0];
  if(!url)throw Error('Deployment finished without a workers.dev URL. Run node server/test-kazane-online.mjs <https://your-game-url>');
  node('test-kazane-online',url);
  console.log('Deployment and two-player test passed',url);
}
