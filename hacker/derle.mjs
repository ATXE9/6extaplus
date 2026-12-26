// src/ içindeki her şeyi tek, internetsiz çalışan index.html yapar
import {build} from 'esbuild';import {readFileSync as oku,writeFileSync} from 'node:fs';
const b=await build({entryPoints:['src/oyun.js'],bundle:true,minify:true,format:'esm',target:'es2020',charset:'utf8',legalComments:'none',write:false});
const LAT='U+0000-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122',EXT='U+0100-0130,U+0132-0151,U+0154-02BA,U+20A0-20AB,U+20AD-20C0';
let f='';for(const [ad,p,ag] of [['Caveat Brush','caveat-brush',400],['Balsamiq Sans','balsamiq-sans',400],['Balsamiq Sans','balsamiq-sans',700]])for(const [k,r] of [['latin',LAT],['latin-ext',EXT]])
  f+=`@font-face{font-family:"${ad}";font-weight:${ag};src:url(data:font/woff2;base64,${oku(`node_modules/@fontsource/${p}/files/${p}-${k}-${ag}-normal.woff2`).toString('base64')}) format("woff2");unicode-range:${r}}\n`;
const js=b.outputFiles[0].text.replaceAll('</script','<\\/script');
const h=oku('src/sayfa.html','utf8').replace('/*CSS*/',()=>f+oku('src/stil.css','utf8')).replace('/*JS*/',()=>js);
writeFileSync('index.html',h);console.log('index.html',(h.length/1024|0)+' KB');
