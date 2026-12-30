// Original procedural sound effects only: metallic, non-melodic combat UI signals.
// No recordings or recognizable musical material. The asset build emits three PCM WAVs.
import {mkdir,writeFile} from 'node:fs/promises';
const SR=32000;
const tau=2*Math.PI;
function makeCue(kind){
 const duration=kind==='round'?1.35:2.4,N=Math.round(SR*duration),samples=new Float64Array(N);
 let rng=0x2468a9b3^kind.charCodeAt(0),noise=0;
 function random(){rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296*2-1;}
 function strike(offset,weight,base,decay,metal){
  const idx=Math.round(offset*SR);
  for(let i=0;idx+i<N;i++){const t=i/SR,attack=Math.min(1,t/.012),env=Math.exp(-t/decay);
   noise=noise*.77+random()*.23;
   const bass=Math.sin(tau*(base*t+18*(1-Math.exp(-t*14))/14))*Math.exp(-t/(decay*.62));
   const resonant=0.42*Math.sin(tau*base*2.71*t)*Math.exp(-t/(decay*.83))+0.28*Math.sin(tau*base*4.83*t)*Math.exp(-t/(decay*.63))+0.17*Math.sin(tau*base*7.43*t)*Math.exp(-t/(decay*.44));
   const transient=noise*Math.exp(-t/.075)*.9+random()*Math.exp(-t/.019)*.17;
   samples[idx+i]+=weight*attack*(bass*.67+metal*resonant+transient)*env;
  }
 }
 if(kind==='start'){strike(.035,.7,72,.36,.9);strike(.28,1,61,.54,1.1);}
 if(kind==='round'){strike(.035,1,124,.33,1.25);}
 if(kind==='end'){strike(.04,1,53,.68,.95);strike(.36,.34,42,.45,.66);}
 const dry=samples.slice();
 for(const [delay,gain] of [[.075,.12],[.143,.085],[.247,.06],[.393,.04]]){const d=Math.round(delay*SR);for(let i=d;i<N;i++)samples[i]+=dry[i-d]*gain;}
 let peak=0;for(let i=0;i<N;i++){samples[i]*=Math.min(1,(N-i)/(SR*.16));peak=Math.max(peak,Math.abs(samples[i]));}
 const wav=Buffer.alloc(44+N*2);wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(SR,24);wav.writeUInt32LE(SR*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(N*2,40);
 for(let i=0;i<N;i++)wav.writeInt16LE(Math.round(samples[i]/Math.max(peak,1e-6)*.8*32767),44+i*2);
 return wav;
}
await mkdir('dist/assets',{recursive:true});
for(const name of ['start','round','end']) await writeFile('dist/assets/cue-'+name+'.wav',makeCue(name));
