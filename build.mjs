import {build} from 'esbuild';
import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for(const file of ['manifest.json','icon.svg','index.html','style.css','engine.js','critical.js','app.js','background.html','owlbear.css']) await copyFile(file,'dist/'+file);
const source=await readFile('index.html','utf8');
await writeFile('dist/action.html',source.replace('</head>','<link rel="stylesheet" href="owlbear.css"></head>').replace('<body>','<body class="owlbear"><div id="connection">Подключение к Owlbear Rodeo…</div>').replace('<script src="app.js"></script>','<script src="action-entry.js"></script>'));
await build({entryPoints:['action-entry.js','background.js'],outdir:'dist',bundle:true,platform:'browser',format:'iife',target:'es2020'});
