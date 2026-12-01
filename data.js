"use strict";
// ENIGE bron van waarheid voor alle waarden. Elke waarde heeft een bron-id (zie SOURCES) en een type:
// "direct" = letterlijk in bron, "afgeleid" = door ons berekend uit bronwaarden, "model" = formule/fit, "aanname" = zonder bron.
const SOURCES={
 S1:{short:"EnOcean ECO 260 datasheet (nov 2025)",url:"https://www.enocean.com/wp-content/uploads/downloads-produkte/en/products/enocean_modules/ECO-260/ECO_260_Datasheet_Datasheet_Nov2025.pdf"},
 S2:{short:"Fafoutis et al. (2016), BLE or IEEE 802.15.4: which is more energy-efficient? EAI Trans. IoT 16(5) e4",url:"https://doi.org/10.4108/eai.1-12-2016.151713"},
 S3:{short:"Soler-Fernández et al. (2026), LoRa Power Model for Energy Optimization in IoT Applications, Sensors 26(1) 301",url:"https://doi.org/10.3390/s26010301"},
 S4:{short:"EnOcean ECO 200 datasheet (juni 2021): 3 sub-telegrams per actuatie",url:"https://www.farnell.com/datasheets/3775943.pdf"},
 S5:{short:"Semtech AN1200.13 LoRa Modem Designer's Guide (airtime-formule, o.a. in ifTNT/lora-air-time)",url:"https://github.com/ifTNT/lora-air-time"},
 S7:{short:"EnOcean PTM 535 / 535U / 535J User Manual v1.9 (juli 2025, document F-710-017): varianten, timing, bereik",url:"https://www.enocean.com"},
 S6:{short:"siggen 0.6.0 (ronnymilleo, GPL-3.0): complexe basisband-generator met referentie-ontvanger voor BER (docs/ber-and-receiver.md)",url:"https://github.com/ronnymilleo/siggen"}
};
const ECO={min:120,max:210,volt:2,src:"S1"};
const PROTOS=[
{id:"ble",name:"BLE 1M",mod:"GFSK",f:2402,rate:1e6,ovh:8,col:"#8b5cf6",src:["S2"],
 e0:19.1,eL:39,thr:-93,note:"CC2650 @3,3 V. Energie = bovengrens (0,49 µJ/byte × 39 B, bij +2 dBm). 1% PER bij −93 dBm."},
{id:"zb",name:"IEEE 802.15.4 (Zigbee-PHY)",mod:"O-QPSK",f:2405,rate:250e3,ovh:8,col:"#84cc16",src:["S2","S6"],
 e0:47.2,eL:39,thr:-98,ber:"OQPSK",note:"Zelfde CC2650. Energie = bovengrens (1,21 µJ/byte × 39 B, bij −3 dBm). 1% PER bij −98 dBm. PER-vorm uit de gemeten siggen-BER-curve van OQPSK, verankerd aan die drempel."},
{id:"lora",name:"LoRa SX1276 (433 MHz)",mod:"CSS",f:433,bw:125,nf:6,col:"#3b82f6",src:["S3","S5"],
 ev:{0:4500,14:5400},note:"≈36 mJ (0 dBm) / ≈43 mJ (14 dBm) per event van 8×255 B → per pakket. Systeemniveau, dus bovengrens."},
{id:"enocean",name:"EnOcean PTM 535",mod:"ASK",f:868.3,col:"#10b981",src:["S1","S4","S7"],
 variants:[
  {name:"PTM 535", code:"S3001-A535",f:868.3,  mod:"ASK",tx:5,ant:86,reg:"Europa (RED/CE)"},
  {name:"PTM 535U",code:"S3051-A535",f:902.875,mod:"FSK",tx:4,ant:64,reg:"VS (FCC) en Canada (ISED)"},
  {name:"PTM 535J",code:"S3061-A535",f:928.35, mod:"FSK",tx:0,ant:64,reg:"Japan (ARIB)"}],
 nsub:{std:3,sec:2}, air:{std:0.7,sec:1.3}, win:40, maxRate:5, rate:125e3, tel:7,
 rangeFree:300, rangeIndoor:30, rangeCal:300,
 refRange:"tot 30 m binnen / 300 m vrij (datasheet)",
 note:"PTM 535 zendt per actuatie (indrukken óf loslaten) 3 identieke sub-telegrammen van ≈0,7 ms (enhanced security: 2 van ≈1,3 ms), gevoed door de ECO 260. Het aantal ligt vast door de firmware; de energie per sub-telegram is het budget (energie ÷ aantal), geen meting. De bron geeft geen gevoeligheid: bereik alleen via de optionele datasheet-kalibratie."}
];
const UI={
 ble:[{k:"pl",label:"Payload (bytes)",min:1,max:39,v:21},{k:"tx",label:"TX-vermogen (dBm) — energie geldt bij +2",min:-10,max:5,v:2}],
 zb:[{k:"pl",label:"Payload (bytes)",min:1,max:100,v:21},{k:"tx",label:"TX-vermogen (dBm) — energie geldt bij −3",min:-10,max:5,v:-3}],
 lora:[{k:"sf",label:"Spreading factor",min:7,max:12,v:7},{k:"cr",label:"Coding rate (1=4/5 … 4=4/8)",min:1,max:4,v:1},
  {k:"pl",label:"Payload (bytes, max 255)",min:1,max:255,v:10},{k:"tx",label:"TX-vermogen (0 of 14 dBm, RFO)",min:0,max:14,step:14,v:0}],
 enocean:[
  {k:"v",label:"Variant (S7 §1.3)",opts:["PTM 535 — 868,3 MHz, ASK, +5 dBm","PTM 535U — 902,875 MHz, FSK, +4 dBm","PTM 535J — 928,35 MHz, FSK, 0 dBm"],v:0},
  {k:"m",label:"Modus (S7 §3.5)",opts:["Standaard: 3 sub-telegrammen van 0,7 ms","Enhanced security: 2 sub-telegrammen van 1,3 ms"],v:0},
  {k:"cal",label:"Bereikmodel",opts:["Geen (bron geeft geen gevoeligheid)","Kalibreren op datasheet-bereik 300 m vrij veld (afgeleid, pessimistisch)"],v:0}]
};