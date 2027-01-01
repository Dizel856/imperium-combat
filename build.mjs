import {build} from 'esbuild';
import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for(const file of ['manifest.json','icon.svg','action-skull.svg','index.html','style.css','engine.js','critical.js','app.js','background.html','owlbear.css','visuals.js','announcement.html','announcement.css']) await copyFile(file,'dist/'+file);
const source=await readFile('index.html','utf8');
await writeFile('dist/action.html',source.replace('</head>','<link rel="stylesheet" href="owlbear.css?v=0.7.0"></head>').replace('<body>','<body class="owlbear"><div id="connection">Подключение к Owlbear Rodeo…</div>').replace('<script src="app.js"></script>','<script src="action-entry.js?v=0.7.0"></script>'));
await build({entryPoints:['action-entry.js','background.js','announcement.js'],outdir:'dist',bundle:true,platform:'browser',format:'iife',target:'es2020'});
await import('./assets.mjs');

