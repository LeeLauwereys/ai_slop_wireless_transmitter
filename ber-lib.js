"use strict";
// Hulpfuncties voor de BER-curves in ber-data.js (gegenereerd door tools/make_ber.py uit siggen).
// Interpolatie gebeurt log-lineair in BER (de curves zijn glad en dalen monotoon).
const BERLIB=(()=>{
  const cache={};
  function prep(name){
    if(cache[name])return cache[name];
    const c=BER.curves[name];if(!c)return null;
    return cache[name]={g:c.g,ly:c.used.map(v=>Math.log10(Math.max(v,1e-300)))};
  }
  // BER bij Eb/N0 (dB). Onder het bereik: eerste waarde; boven het bereik: lineair verder in log10(BER).
  function at(name,g){
    const c=prep(name),x=c.g,y=c.ly,n=x.length;
    if(g<=x[0])return Math.pow(10,y[0]);
    let i=n-2;
    if(g<x[n-1]){i=0;while(x[i+1]<g)i++;}
    const s=(y[i+1]-y[i])/(x[i+1]-x[i]);
    return Math.pow(10,Math.max(y[i]+s*(g-x[i]),-300));
  }
  // Kans dat een frame van N bits minstens één bitfout heeft (onafhankelijke fouten).
  function perFrame(b,N){return -Math.expm1(N*Math.log1p(-Math.min(Math.max(b,0),0.5)));}
  // Eb/N0 (dB) waarbij BER gelijk is aan target (bisectie; BER is niet-stijgend).
  function gForBer(name,target){
    const x=prep(name).g;let lo=x[0],hi=x[x.length-1]+100;
    if(target>=at(name,lo))return lo;
    for(let k=0;k<80;k++){const m=(lo+hi)/2;if(at(name,m)>target)lo=m;else hi=m;}
    return (lo+hi)/2;
  }
  // Eb/N0 (dB) waarbij een frame van N bits PER = per haalt.
  function gForPer(name,N,per){return gForBer(name,-Math.expm1(Math.log1p(-per)/N));}
  return {prep,at,perFrame,gForBer,gForPer};
})();
