'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter, useParams } from 'next/navigation';
import type { Ticket } from '@/types';
import { jsPDF } from 'jspdf';
import { sortedCountries, getFlagEmoji } from '@/data/countries';
import AdminEventMap from '@/components/eventmap/AdminEventMap';
import * as XLSX from 'xlsx';
import { ZoneCategoryConfig } from '@/data/zones';

const customAdminCSS = `
:root{
  --olive-900:#333726;
  --olive-800:#454A34;
  --olive-700:#5A6046;
  --olive-500:#7C8265;
  --olive-200:#C9CDBB;
  --cream:#F3F0E8;
  --cream-deep:#EAE5D8;
  --surface:#FFFFFF;
  --line:#E3DDCD;
  --line-soft:#EFEADC;
  --bronze:#8A6B31;
  --bronze-soft:#F6EEDC;
  --ink:#26261F;
  --ink-2:#6A695C;
  --ink-3:#96958A;
  --ok:#4B7A50;
  --ok-soft:#E7F0E6;
  --warn:#B07D1E;
  --warn-soft:#FAF0D8;
  --sold:#B24A34;
  --sold-soft:#F8E7E2;

  --r-control:5px;
  --r-surface:10px;
  --shadow:0 1px 2px rgba(51,55,38,.06), 0 8px 24px -16px rgba(51,55,38,.35);
}
*{box-sizing:border-box}
html,body{margin:0;padding:0;max-width:100vw !important;overflow-x:hidden !important}
body,.app,button,input,select,textarea{
  font-family:var(--font-nunito),"Nunito Sans",Nunito,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif !important;
}
body{
  background:var(--cream) !important;
  color:var(--ink) !important;
  font-size:14px !important;
  line-height:1.5 !important;
  -webkit-font-smoothing:antialiased !important;
}
button{color:inherit;cursor:pointer;border:0;background:none}
:focus-visible{outline:2px solid var(--bronze);outline-offset:2px;border-radius:3px}
.num{font-family:Fraunces,Georgia,serif !important;font-variant-numeric:tabular-nums !important;letter-spacing:-.01em !important}

/* ---------- Estructura ---------- */
.app{display:grid !important;grid-template-columns:236px 1fr !important;min-height:100vh !important;width:100% !important;max-width:100vw !important;overflow-x:hidden !important}

/* ---------- Rail izquierdo ---------- */
.rail{
  background:var(--olive-700) !important;
  color:#EDEBE0 !important;
  display:flex !important;flex-direction:column !important;
  position:sticky !important;top:0 !important;height:100vh !important;
  z-index: 40 !important;
}
.brand{padding:22px 20px 18px !important;border-bottom:1px solid rgba(255,255,255,.1) !important}
.brand .mark{display:flex !important;gap:6px !important;margin-bottom:10px !important;opacity:.85 !important}
.brand .mark span{font-size:15px !important}
.brand h1{
  font-family:Fraunces,Georgia,serif !important;font-weight:500 !important;font-size:19px !important;
  margin:0 !important;letter-spacing:.02em !important;color:#fff !important;
}
.brand p{margin:2px 0 0 !important;font-size:11.5px !important;color:rgba(237,235,224,.6) !important}
.rail-drawer{display:flex !important;flex-direction:column !important;flex:1 !important;min-height:0 !important}
.drawer-head,.mobile-backdrop,.menu-toggle{display:none !important}
.nav{padding:14px 12px !important;display:flex !important;flex-direction:column !important;gap:2px !important}
.nav .group{font-size:10.5px !important;letter-spacing:.08em !important;text-transform:uppercase !important;color:rgba(237,235,224,.45) !important;padding:14px 10px 6px !important}
.nav button{
  display:flex !important;align-items:center !important;gap:10px !important;width:100% !important;
  padding:9px 10px !important;border-radius:var(--r-control) !important;
  color:rgba(237,235,224,.82) !important;font-size:13.5px !important;text-align:left !important;
  transition:background .12s ease,color .12s ease !important;
  border: 0 !important; background: none !important;
}
.nav button:hover{background:rgba(255,255,255,.07) !important;color:#fff !important}
.nav button[aria-current="page"]{background:var(--olive-900) !important;color:#fff !important;font-weight:500 !important}
.nav .ic{width:16px !important;height:16px !important;flex:none !important;stroke:currentColor !important;fill:none !important;stroke-width:1.6 !important;display:inline-block !important}
.nav .count{margin-left:auto !important;font-size:11.5px !important;color:rgba(237,235,224,.55) !important}

.rail-foot{margin-top:auto !important;padding:14px !important;border-top:1px solid rgba(255,255,255,.1) !important}
.edition-card{
  background:rgba(0,0,0,.16) !important;border-radius:var(--r-surface) !important;padding:12px !important;
}
.edition-card .lbl{font-size:10.5px !important;letter-spacing:.08em !important;text-transform:uppercase !important;color:rgba(237,235,224,.5) !important}
.edition-card .name{font-family:Fraunces,Georgia,serif !important;font-size:16px !important;color:#fff !important;margin-top:3px !important}
.edition-card .live{display:flex !important;align-items:center !important;gap:6px !important;font-size:11.5px !important;color:#CFE0C6 !important;margin-top:4px !important}
.dot{width:6px !important;height:6px !important;border-radius:50% !important;background:#8FC28A !important;box-shadow:0 0 0 3px rgba(143,194,138,.2) !important;display:inline-block !important;flex:none !important}
.edition-card button{
  margin-top:10px !important;width:100% !important;justify-content:center !important;display:flex !important;
  border:1px solid rgba(255,255,255,.22) !important;border-radius:var(--r-control) !important;
  padding:7px !important;font-size:12.5px !important;color:#fff !important;
}
.edition-card button:hover{background:rgba(255,255,255,.1) !important}
.signout{display:block !important;width:100% !important;text-align:left !important;padding:10px 2px 0 !important;font-size:12.5px !important;color:rgba(237,235,224,.55) !important}
.signout:hover{color:#fff !important}

/* ---------- Barra superior ---------- */
.main{min-width:0 !important;width:100% !important;max-width:100% !important;display:flex !important;flex-direction:column !important}
.topbar{
  position:sticky !important;top:0 !important;z-index:20 !important;
  background:rgba(243,240,232,.88) !important;backdrop-filter:blur(8px) !important;
  border-bottom:1px solid var(--line) !important;
  padding:16px 28px !important;display:flex !important;align-items:flex-end !important;gap:20px !important;flex-wrap:wrap !important;
}
.topbar h2{font-family:Fraunces,Georgia,serif !important;font-weight:500 !important;font-size:22px !important;margin:0 !important;letter-spacing:-.01em !important}
.topbar .sub{font-size:12.5px !important;color:var(--ink-2) !important;margin-top:2px !important}
.topbar .actions{margin-left:auto !important;display:flex !important;gap:8px !important;flex-wrap:wrap !important}

.btn{
  display:inline-flex !important;align-items:center !important;gap:7px !important;
  padding:8px 14px !important;border-radius:var(--r-control) !important;font-size:13px !important;font-weight:500 !important;
  transition:background .12s ease,border-color .12s ease !important;
}
.btn-primary{background:var(--olive-700) !important;color:#fff !important}
.btn-primary:hover{background:var(--olive-800) !important}
.btn-ghost{border:1px solid var(--line) !important;background:var(--surface) !important;color:var(--ink) !important}
.btn-ghost:hover{border-color:var(--olive-200) !important;background:#fff !important}
.btn-bronze{background:var(--bronze) !important;color:#fff !important}
.btn-bronze:hover{background:#775B29 !important}
.btn-lg{padding:12px 18px !important;font-size:14px !important;width:100% !important;justify-content:center !important}

.view{padding:24px 28px 48px !important;display:none !important}
.view.is-active{display:block !important}
.stack{display:flex !important;flex-direction:column !important;gap:20px !important}

/* ---------- Superficies ---------- */
.card{background:var(--surface) !important;border:1px solid var(--line) !important;border-radius:var(--r-surface) !important;box-shadow:var(--shadow) !important}
.card-head{padding:16px 20px !important;border-bottom:1px solid var(--line-soft) !important;display:flex !important;align-items:center !important;gap:12px !important}
.card-head h3{margin:0 !important;font-size:14px !important;font-weight:600 !important;letter-spacing:.005em !important}
.card-head p{margin:2px 0 0 !important;font-size:12.5px !important;color:var(--ink-2) !important}
.card-head .right{margin-left:auto !important;display:flex !important;gap:8px !important;align-items:center !important}
.card-body{padding:20px !important}

/* ---------- Bloque de cifras ---------- */
.hero{display:grid !important;grid-template-columns:1.35fr 1fr !important;gap:20px !important}
.money{padding:24px !important}
.money .lbl{font-size:12.5px !important;color:var(--ink-2) !important}
.money .big{font-family:Fraunces,Georgia,serif !important;font-size:46px !important;line-height:1.05 !important;font-weight:500 !important;margin:6px 0 0 !important;font-variant-numeric:tabular-nums !important;letter-spacing:-.02em !important}
.money .cur{font-size:18px !important;color:var(--ink-3) !important;margin-left:6px !important;letter-spacing:0 !important}
.trend{display:inline-flex !important;align-items:center !important;gap:6px !important;margin-top:12px !important;font-size:12.5px !important;color:var(--ink-2) !important}
.trend b{color:var(--ok) !important;font-weight:600 !important}
.split{display:grid !important;grid-template-columns:repeat(3,1fr) !important;border-top:1px solid var(--line-soft) !important}
.split div{padding:16px 24px !important;border-right:1px solid var(--line-soft) !important}
.split div:last-child{border-right:0 !important}
.split .k{font-size:12px !important;color:var(--ink-2) !important}
.split .v{font-family:Fraunces,Georgia,serif !important;font-size:22px !important;font-variant-numeric:tabular-nums !important;margin-top:2px !important}

/* Ocupación por zona */
.zone{display:grid !important;grid-template-columns:96px 1fr 56px !important;align-items:center !important;gap:12px !important;padding:11px 0 !important;border-bottom:1px solid var(--line-soft) !important}
.zone:last-child{border-bottom:0 !important}
.zone .z-name{font-size:13px !important;font-weight:500 !important}
.zone .z-sub{font-size:11.5px !important;color:var(--ink-3) !important}
.bar{height:8px !important;background:var(--cream-deep) !important;border-radius:99px !important;overflow:hidden !important;display:flex !important}
.bar i{display:block !important;height:100% !important}
.bar .sold{background:var(--olive-700) !important}
.bar .held{background:#D9B45F !important}
.zone .z-val{text-align:right !important;font-family:Fraunces,Georgia,serif !important;font-size:14px !important;font-variant-numeric:tabular-nums !important}
.legend{display:flex !important;gap:16px !important;font-size:12px !important;color:var(--ink-2) !important;margin-top:14px !important}
.legend span{display:inline-flex !important;align-items:center !important;gap:6px !important}
.sw{width:9px !important;height:9px !important;border-radius:2px !important;display:inline-block !important}

/* ---------- Comparativa ---------- */
.compare{display:grid !important;grid-template-columns:1fr 1fr !important;gap:0 !important}
.compare > div{padding:20px !important}
.compare > div:first-child{border-right:1px solid var(--line-soft) !important}
.compare .ed{display:flex !important;align-items:center !important;gap:8px !important;margin-bottom:14px !important}
.compare .ed h4{margin:0 !important;font-family:Fraunces,Georgia,serif !important;font-size:17px !important;font-weight:500 !important}
.kv{display:flex !important;justify-content:space-between !important;padding:8px 0 !important;border-bottom:1px dashed var(--line-soft) !important;font-size:13px !important}
.kv:last-child{border-bottom:0 !important}
.kv span{color:var(--ink-2) !important}
.kv b{font-family:Fraunces,Georgia,serif !important;font-weight:500 !important;font-variant-numeric:tabular-nums !important}

/* ---------- Pills ---------- */
.pill{display:inline-flex !important;align-items:center !important;gap:5px !important;padding:2px 8px !important;border-radius:99px !important;font-size:11.5px !important;font-weight:500 !important;line-height:1.7 !important}
.pill-ok{background:var(--ok-soft) !important;color:var(--ok) !important}
.pill-warn{background:var(--warn-soft) !important;color:var(--warn) !important}
.pill-sold{background:var(--sold-soft) !important;color:var(--sold) !important}
.pill-muted{background:var(--cream-deep) !important;color:var(--ink-2) !important}
.pill-bronze{background:var(--bronze-soft) !important;color:var(--bronze) !important}

/* ---------- Formulario ---------- */
.form-grid{display:grid !important;grid-template-columns:1fr 340px !important;gap:20px !important;align-items:start !important}
.fieldset{padding:20px !important;border-bottom:1px solid var(--line-soft) !important}
.fieldset:last-child{border-bottom:0 !important}
.fieldset h4{margin:0 0 2px !important;font-size:13.5px !important;font-weight:600 !important}
.fieldset .hint{margin:0 0 16px !important;font-size:12.5px !important;color:var(--ink-2) !important}
.row{display:grid !important;grid-template-columns:1fr 1fr !important;gap:14px !important}
.row-3{grid-template-columns:1fr 1fr 1fr !important}
.field{display:flex !important;flex-direction:column !important;gap:6px !important;margin-bottom:14px !important}
.field:last-child{margin-bottom:0 !important}
label{font-size:12.5px !important;font-weight:500 !important;color:var(--ink) !important}
label em{font-style:normal !important;color:var(--ink-3) !important;font-weight:400 !important}
input:not([type="checkbox"]):not([type="radio"]),select{
  width:100% !important;padding:9px 11px !important;font:inherit !important;font-size:13.5px !important;
  border:1px solid var(--line) !important;border-radius:var(--r-control) !important;background:#fff !important;color:var(--ink) !important;
  transition:border-color .12s ease,box-shadow .12s ease !important;
}
input[type="checkbox"],input[type="radio"]{
  width:16px !important;height:16px !important;padding:0 !important;margin:0 !important;flex:none !important;cursor:pointer !important;
}
input::placeholder{color:var(--ink-3) !important}
input:not([type="checkbox"]):not([type="radio"]):focus,select:focus{border-color:var(--olive-500) !important;box-shadow:0 0 0 3px rgba(124,130,101,.15) !important;outline:none !important}
.help{font-size:11.5px !important;color:var(--ink-3) !important}
.seg{display:inline-flex !important;border:1px solid var(--line) !important;border-radius:var(--r-control) !important;overflow:hidden !important}
.seg button{padding:8px 16px !important;font-size:13px !important;color:var(--ink-2) !important}
.seg button[aria-pressed="true"]{background:var(--olive-700) !important;color:#fff !important;font-weight:500 !important}
.stepper{display:flex !important;align-items:center !important;border:1px solid var(--line) !important;border-radius:var(--r-control) !important;overflow:hidden !important;width:100% !important;background:#fff !important}
.stepper button{width:38px !important;height:38px !important;flex:none !important;font-size:16px !important;color:var(--ink-2) !important;background:#fff !important}
.stepper button:hover{background:var(--cream) !important}
.stepper input, .stepper input:not([type="checkbox"]):not([type="radio"]){flex:1 !important;width:auto !important;min-width:0 !important;height:38px !important;text-align:center !important;border:0 !important;border-left:1px solid var(--line) !important;border-right:1px solid var(--line) !important;border-radius:0 !important;padding:0 6px !important}
.stepper input:focus{box-shadow:none !important}

/* Resumen de venta */
.summary{position:sticky !important;top:96px !important}
.summary .line{display:flex !important;justify-content:space-between !important;padding:9px 0 !important;font-size:13px !important;border-bottom:1px dashed var(--line-soft) !important}
.summary .line span{color:var(--ink-2) !important}
.summary .total{display:flex !important;justify-content:space-between !important;align-items:baseline !important;padding:14px 0 4px !important}
.summary .total b{font-family:Fraunces,Georgia,serif !important;font-size:26px !important;font-weight:500 !important;font-variant-numeric:tabular-nums !important}
.note{background:var(--bronze-soft) !important;border:1px solid #EADCC0 !important;border-radius:var(--r-control) !important;padding:10px 12px !important;font-size:12.5px !important;color:#6E5623 !important;margin-top:14px !important}

/* ---------- Mapa ---------- */
.map-shell{display:grid !important;grid-template-columns:1fr 300px !important;gap:20px !important;align-items:start !important;max-width:1600px !important;margin:0 auto !important}
.map-toolbar{display:flex !important;align-items:center !important;gap:10px !important;flex-wrap:wrap !important;padding:12px 20px !important;border-bottom:1px solid var(--line-soft) !important}
.chip{padding:5px 12px !important;border:1px solid var(--line) !important;border-radius:99px !important;font-size:12.5px !important;color:var(--ink-2) !important;background:#fff !important}
.chip[aria-pressed="true"]{background:var(--olive-700) !important;border-color:var(--olive-700) !important;color:#fff !important;font-weight:500 !important}
.tally{margin-left:auto !important;display:flex !important;gap:14px !important;font-size:12.5px !important;color:var(--ink-2) !important}
.tally b{font-family:Fraunces,Georgia,serif !important;font-variant-numeric:tabular-nums !important;color:var(--ink) !important}
.plan{position:relative !important;background:#4A5240 !important;border-radius:0 0 var(--r-surface) var(--r-surface) !important;overflow:hidden !important}
.plan svg{display:block !important;width:100% !important;height:auto !important}
.mk{cursor:pointer !important}
.mk circle{stroke:#fff !important;stroke-width:1.5 !important}
.mk text{font-family:var(--font-nunito),"Nunito Sans",Nunito,sans-serif !important;font-size:9px !important;font-weight:600 !important;fill:#fff !important;text-anchor:middle !important;dominant-baseline:central !important}
.mk.free circle{fill:#4B7A50 !important}
.mk.held circle{fill:#C8992E !important}
.mk.sold circle{fill:#B24A34 !important}
.mk.sel circle{stroke:#F3F0E8 !important;stroke-width:3 !important}
.plan-label{font-family:var(--font-nunito),"Nunito Sans",Nunito,sans-serif !important;font-size:8.5px !important;letter-spacing:.14em !important;fill:#F3F0E8 !important;opacity:.85 !important}
.detail .empty{padding:30px 20px !important;text-align:center !important;color:var(--ink-2) !important;font-size:13px !important}
.detail .empty strong{display:block !important;color:var(--ink) !important;font-size:13.5px !important;margin-bottom:4px !important}

/* ---------- Tabla ---------- */
.filters{display:flex !important;gap:10px !important;align-items:center !important;padding:14px 20px !important;border-bottom:1px solid var(--line-soft) !important;flex-wrap:wrap !important}
.search{position:relative !important;flex:1 !important;min-width:220px !important;max-width:340px !important}
.search input{padding-left:32px !important}
.search svg{position:absolute !important;left:10px !important;top:50% !important;transform:translateY(-50%) !important;stroke:var(--ink-3) !important;fill:none !important;stroke-width:1.7 !important;width:14px !important;height:14px !important}
.filters select{width:auto !important;min-width:130px !important}
table{width:100% !important;border-collapse:collapse !important}
thead th{
  text-align:left !important;font-size:11.5px !important;font-weight:600 !important;color:var(--ink-2) !important;
  padding:10px 16px !important;background:var(--cream) !important;border-bottom:1px solid var(--line) !important;
  position:sticky !important;top:0 !important;
}
tbody td{padding:13px 16px !important;border-bottom:1px solid var(--line-soft) !important;font-size:13px !important;vertical-align:middle !important}
tbody tr:last-child td{border-bottom:0 !important}
tbody tr:hover{background:#FBFAF6 !important}
.who{display:flex !important;flex-direction:column !important}
.who b{font-weight:500 !important}
.who span{font-size:12px !important;color:var(--ink-3) !important}
.ord{font-size:11.5px !important;color:var(--ink-3) !important;font-variant-numeric:tabular-nums !important}
.amt{text-align:right !important;font-family:Fraunces,Georgia,serif !important;font-variant-numeric:tabular-nums !important;font-size:13.5px !important}
.rowact{
  opacity:1 !important;
  display:inline-flex !important;
  align-items:center !important;
  justify-content:center !important;
  padding:6px 11px !important;
  border:1px solid var(--line) !important;
  border-radius:var(--r-control) !important;
  background:#FAF8F5 !important;
  font-size:12px !important;
  color:var(--ink) !important;
  font-weight:500 !important;
  white-space:nowrap !important;
  transition:background .12s ease, border-color .12s ease, color .12s ease !important;
}
.rowact:hover{
  background:var(--bronze-soft) !important;
  border-color:var(--bronze) !important;
  color:var(--bronze) !important;
}
tr:hover .rowact{opacity:1 !important}
.tfoot{display:flex !important;align-items:center !important;padding:14px 20px !important;font-size:12.5px !important;color:var(--ink-2) !important}
.pager{margin-left:auto !important;display:flex !important;gap:4px !important}
.pager button{min-width:30px !important;height:30px !important;border:1px solid var(--line) !important;border-radius:var(--r-control) !important;background:#fff !important;font-size:12.5px !important}
.pager button[aria-current="true"]{background:var(--olive-700) !important;border-color:var(--olive-700) !important;color:#fff !important}

/* ---------- Diálogo ediciones ---------- */
.scrim{position:fixed !important;inset:0 !important;background:rgba(38,38,31,.45) !important;display:none !important;align-items:center !important;justify-content:center !important;padding:24px !important;z-index:50 !important}
.scrim.is-open{display:flex !important}
.dialog{background:var(--surface) !important;border-radius:12px !important;width:100% !important;max-width:520px !important;max-height:90vh !important;box-shadow:0 24px 60px -20px rgba(38,38,31,.5) !important;overflow-x:hidden !important;overflow-y:auto !important}
.dialog header{padding:18px 22px !important;border-bottom:1px solid var(--line-soft) !important;display:flex !important;align-items:center !important}
.dialog header h3{margin:0 !important;font-family:Fraunces,Georgia,serif !important;font-weight:500 !important;font-size:18px !important}
.dialog header button{margin-left:auto !important;color:var(--ink-3) !important;font-size:18px !important;line-height:1 !important}
.dialog .body{padding:22px !important}
.ed-row{display:flex !important;align-items:center !important;gap:12px !important;padding:13px 14px !important;border:1px solid var(--line) !important;border-radius:var(--r-control) !important;margin-bottom:8px !important}
.ed-row.active{border-color:var(--bronze) !important;background:var(--bronze-soft) !important}
.ed-row .nm{font-weight:500 !important;font-size:13.5px !important}
.ed-row .sl{font-size:11.5px !important;color:var(--ink-3) !important}
.ed-row .rt{margin-left:auto !important}
.danger{border:1px solid #E6D3B4 !important;background:#FBF6EA !important;border-radius:var(--r-control) !important;padding:16px !important;margin-top:18px !important}
.danger h5{margin:0 0 6px !important;font-size:13px !important;font-weight:600 !important;color:#6E5623 !important}
.danger p{margin:0 0 12px !important;font-size:12.5px !important;color:#7A6535 !important;line-height:1.55 !important}
.dialog footer{padding:14px 22px !important;border-top:1px solid var(--line-soft) !important;display:flex !important;justify-content:flex-end !important;gap:8px !important}

@media (max-width:1080px){
  .hero,.form-grid,.map-shell,.compare{grid-template-columns:1fr !important}
  .summary{position:static !important}
}
@media (max-width:860px){
  .app{grid-template-columns:1fr !important;width:100% !important;max-width:100vw !important;overflow-x:hidden !important}
  .rail{
    position:sticky !important;top:0 !important;height:auto !important;width:100% !important;
    flex-direction:column !important;align-items:stretch !important;
    overflow:visible !important;z-index:60 !important;
    box-shadow:0 2px 12px rgba(0,0,0,.15) !important;
  }
  .brand{
    display:flex !important;align-items:center !important;justify-content:flex-start !important;gap:12px !important;
    border-bottom:0 !important;border-right:0 !important;padding:10px 16px !important;width:100% !important;
  }
  .brand .mark,.brand p{display:none !important}
  .menu-toggle{
    display:inline-flex !important;align-items:center !important;justify-content:center !important;
    width:38px !important;height:38px !important;padding:0 !important;
    border:1px solid rgba(255,255,255,.22) !important;
    border-radius:var(--r-control) !important;background:rgba(0,0,0,.16) !important;
    color:#fff !important;flex:none !important;
    transition:background .15s ease,transform .15s ease !important;
  }
  .menu-toggle:active{transform:scale(0.95) !important}
  .menu-toggle svg{width:20px !important;height:20px !important;stroke:currentColor !important;stroke-width:2 !important;fill:none !important}
  .mobile-backdrop{
    display:block !important;position:fixed !important;inset:0 !important;
    background:rgba(20,22,15,.48) !important;backdrop-filter:blur(2px) !important;
    z-index:90 !important;opacity:0 !important;visibility:hidden !important;pointer-events:none !important;
    transition:opacity .28s cubic-bezier(.22,1,.36,1),visibility .28s cubic-bezier(.22,1,.36,1) !important;
  }
  .rail.is-open .mobile-backdrop{
    opacity:1 !important;visibility:visible !important;pointer-events:auto !important;
  }
  .rail-drawer{
    position:fixed !important;top:0 !important;left:0 !important;bottom:0 !important;
    width:280px !important;max-width:82vw !important;
    background:var(--olive-700) !important;z-index:100 !important;
    display:flex !important;flex-direction:column !important;
    transform:translateX(-100%) !important;
    transition:transform .3s cubic-bezier(.22,1,.36,1),box-shadow .3s ease !important;
    overflow-y:auto !important;
  }
  .rail.is-open .rail-drawer{
    transform:translateX(0) !important;
    box-shadow:14px 0 38px rgba(0,0,0,.38) !important;
  }
  .drawer-head{
    display:flex !important;align-items:center !important;justify-content:space-between !important;
    padding:16px 16px 14px !important;border-bottom:1px solid rgba(255,255,255,.12) !important;
  }
  .drawer-head .drawer-title{
    font-family:Fraunces,Georgia,serif !important;font-size:18px !important;font-weight:500 !important;color:#fff !important;
  }
  .drawer-head .drawer-close{
    display:inline-flex !important;align-items:center !important;justify-content:center !important;
    width:34px !important;height:34px !important;border-radius:var(--r-control) !important;
    border:1px solid rgba(255,255,255,.2) !important;background:rgba(0,0,0,.15) !important;color:#fff !important;
  }
  .nav{
    display:flex !important;flex-direction:column !important;
    padding:10px 12px 14px !important;background:var(--olive-700) !important;
  }
  .nav .group{display:block !important;padding:8px 10px 4px !important}
  .nav button{padding:11px 12px !important;font-size:14px !important}
  .rail-foot{
    display:block !important;background:var(--olive-700) !important;
    padding:12px 14px 18px !important;border-top:1px solid rgba(255,255,255,.12) !important;margin-top:auto !important;
  }
  .view{padding:20px 16px 40px !important}
  .topbar{position:static !important;margin:-20px -16px 20px !important;padding:16px !important}
  .row,.row-3,.split{grid-template-columns:1fr !important}
  .scrim{padding:12px !important}
}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

export default function QuickSellPage() {
  const router = useRouter();
  const params = useParams();
  const currentLocale = (params?.locale as 'es' | 'en') || 'es';

  // Navigation View State: 'resumen' | 'venta' | 'mapa' | 'compras' | 'abonos' | 'promotores' | 'preregistro' | 'etapas' | 'zonas' | 'usuarios'
  const [activeView, setActiveView] = useState<'resumen' | 'venta' | 'mapa' | 'compras' | 'abonos' | 'promotores' | 'preregistro' | 'etapas' | 'zonas' | 'usuarios'>('resumen');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Authentication State
  const [checkingAuth, setCheckingAuth] = useState<boolean>(true);

  // Event Editions State
  const [editions, setEditions] = useState<any[]>([]);
  const [activeEdition, setActiveEdition] = useState<{ id: string; slug: string; name: string } | null>(null);
  const [selectedEditionFilter, setSelectedEditionFilter] = useState<string>('all');
  const [showEditionsModal, setShowEditionsModal] = useState<boolean>(false);
  const [newEditionName, setNewEditionName] = useState<string>('');
  const [newEditionDate, setNewEditionDate] = useState<string>('2026-10-18');
  const [creatingEdition, setCreatingEdition] = useState<boolean>(false);
  const [resettingInventory, setResettingInventory] = useState<boolean>(false);

  // Resumen / Dashboard State
  const [resumenLoading, setResumenLoading] = useState<boolean>(false);
  const [resumenStats, setResumenStats] = useState<{
    totalRevenue: number;
    totalSold: number;
    totalCheckIns: number;
    totalOrders: number;
    totalCapacity: number;
    totalGuests: number;
    totalGuestAttendees: number;
    totalGuestCheckIns: number;
  }>({
    totalRevenue: 0,
    totalSold: 0,
    totalCheckIns: 0,
    totalOrders: 0,
    totalCapacity: 0,
    totalGuests: 0,
    totalGuestAttendees: 0,
    totalGuestCheckIns: 0,
  });
  const [purchasedTypeFilter, setPurchasedTypeFilter] = useState<'all' | 'paid' | 'guests' | 'abonos' | 'pending'>('all');
  const [zoneStats, setZoneStats] = useState<Array<{
    zone: string;
    name: string;
    total: number;
    sold: number;
    remaining: number;
    revenue: number;
  }>>([]);
  const [editionsComparison, setEditionsComparison] = useState<any[]>([]);
  const [lastUpdatedTime, setLastUpdatedTime] = useState<string>('');

  // Sale Form State
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState<string>('');
  const [quantity, setQuantity] = useState<number | string>(1);
  const [loadingSale, setLoadingSale] = useState<boolean>(false);
  const [fetchingTickets, setFetchingTickets] = useState<boolean>(true);
  const [stages, setStages] = useState<any[]>([]);
  const [selectedStageId, setSelectedStageId] = useState<string>('');
  const [activeStageId, setActiveStageId] = useState<string | null>(null);

  // Abono (Partial Payment) State for Registrar Venta
  const [saleIsAbono, setSaleIsAbono] = useState<boolean>(false);
  const [saleAbonoAmount, setSaleAbonoAmount] = useState<string>('');
  const [saleAbonoNote, setSaleAbonoNote] = useState<string>('');
  const [salePromoterCode, setSalePromoterCode] = useState<string>('');

  // Dedicated Abonos View & Edit Modal State
  const [abonoSalesList, setAbonoSalesList] = useState<any[]>([]);
  const [abonoLocksList, setAbonoLocksList] = useState<any[]>([]);
  const [abonosLoading, setAbonosLoading] = useState<boolean>(false);
  const [editingAbonoSale, setEditingAbonoSale] = useState<any | null>(null);
  const [editAbonoMode, setEditAbonoMode] = useState<'add' | 'set' | 'full'>('add');
  const [editAbonoInputAmount, setEditAbonoInputAmount] = useState<string>('');
  const [editAbonoNote, setEditAbonoNote] = useState<string>('');
  const [savingAbonoEdit, setSavingAbonoEdit] = useState<boolean>(false);

  // Edit Lock Abono Modal State
  const [editingLockAbonoItem, setEditingLockAbonoItem] = useState<any | null>(null);
  const [editLockAbonoAmount, setEditLockAbonoAmount] = useState<string>('');
  const [editLockClientName, setEditLockClientName] = useState<string>('');
  const [savingLockAbono, setSavingLockAbono] = useState<boolean>(false);

  // Staff / Users Management State
  const [staffUsersList, setStaffUsersList] = useState<any[]>([]);
  const [staffLoading, setStaffLoading] = useState<boolean>(false);
  const [newStaffName, setNewStaffName] = useState<string>('');
  const [newStaffUsername, setNewStaffUsername] = useState<string>('');
  const [newStaffPin, setNewStaffPin] = useState<string>('');
  const [newStaffRole, setNewStaffRole] = useState<'admin' | 'bouncer'>('admin');
  const [creatingStaff, setCreatingStaff] = useState<boolean>(false);
  const [staffFeedback, setStaffFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Promoters & Referral Attribution State
  const [promotersList, setPromotersList] = useState<any[]>([]);
  const [promotersLoading, setPromotersLoading] = useState<boolean>(false);
  const [newPromoterName, setNewPromoterName] = useState<string>('');
  const [newPromoterCode, setNewPromoterCode] = useState<string>('');
  const [newPromoterPhone, setNewPromoterPhone] = useState<string>('');
  const [newPromoterNote, setNewPromoterNote] = useState<string>('');
  const [creatingPromoter, setCreatingPromoter] = useState<boolean>(false);
  const [promoterFeedback, setPromoterFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [selectedPromoterDetail, setSelectedPromoterDetail] = useState<any | null>(null);
  const [copiedPromoterCode, setCopiedPromoterCode] = useState<string | null>(null);

  // Zone Attribute Manager State
  const [zonesList, setZonesList] = useState<ZoneCategoryConfig[]>([]);
  const [zonesLoading, setZonesLoading] = useState<boolean>(false);
  const [updatingZoneKey, setUpdatingZoneKey] = useState<string | null>(null);
  const [editingZoneData, setEditingZoneData] = useState<Record<string, { licor: string; agua: number; redbull: number; persons: number; description: string }>>({});
  const [zoneSuccessMsg, setZoneSuccessMsg] = useState<string | null>(null);
  const [fetchingStages, setFetchingStages] = useState<boolean>(true);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    confirmEmail: '',
    docType: 'C.C',
    docNumber: '',
    phonePrefix: '+57',
    locale: 'es',
  });

  const [errors, setErrors] = useState<Partial<typeof form & { ticket: string; quantity?: string }>>({});

  // Success Modal State
  const [showSuccessModal, setShowSuccessModal] = useState<boolean>(false);
  const [modalData, setModalData] = useState<{
    orderId: string;
    buyerName: string;
    buyerEmail: string;
    ticketName: string;
    qrUrl: string;
    qrImageUrl: string;
    isIndividual: boolean;
    quantity: number;
    locale: string;
  } | null>(null);

  // Search Buyer and Resend/Download QR State
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showDropdown, setShowDropdown] = useState<boolean>(false);
  const [searching, setSearching] = useState<boolean>(false);
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [resending, setResending] = useState<boolean>(false);
  const [resendStatus, setResendStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Purchases List Module State
  const [purchasedList, setPurchasedList] = useState<any[]>([]);
  const [purchasedLoading, setPurchasedLoading] = useState<boolean>(false);
  const [purchasedError, setPurchasedError] = useState<string | null>(null);
  const [purchasedZones, setPurchasedZones] = useState<string[]>([]);
  const [selectedZone, setSelectedZone] = useState<string>('all');
  const [purchasedSearch, setPurchasedSearch] = useState<string>('');
  const [purchasedPage, setPurchasedPage] = useState<number>(1);
  const [purchasedLimit, setPurchasedLimit] = useState<number>(10);
  const [purchasedTotal, setPurchasedTotal] = useState<number>(0);
  const [purchasedTotalPages, setPurchasedTotalPages] = useState<number>(1);

  // Pending Orders / Wompi Reconciliation State
  const [pendingOrdersList, setPendingOrdersList] = useState<any[]>([]);
  const [pendingOrdersLoading, setPendingOrdersLoading] = useState<boolean>(false);
  const [reconcilingOrderId, setReconcilingOrderId] = useState<string | null>(null);
  const [syncingAllWompi, setSyncingAllWompi] = useState<boolean>(false);
  const [reconcileFeedback, setReconcileFeedback] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  // Pre-registers Module State
  const [preRegisterList, setPreRegisterList] = useState<any[]>([]);
  const [preRegisterLoading, setPreRegisterLoading] = useState<boolean>(false);
  const [preRegisterError, setPreRegisterError] = useState<string | null>(null);
  const [preRegisterSearch, setPreRegisterSearch] = useState<string>('');
  const [preRegisterPage, setPreRegisterPage] = useState<number>(1);
  const [preRegisterLimit, setPreRegisterLimit] = useState<number>(10);
  const [preRegisterTotal, setPreRegisterTotal] = useState<number>(0);
  const [preRegisterTotalPages, setPreRegisterTotalPages] = useState<number>(1);

  // Stages Module State
  const [stagesList, setStagesList] = useState<any[]>([]);
  const [stagesLoading, setStagesLoading] = useState<boolean>(false);
  const [activatingStageId, setActivatingStageId] = useState<string | null>(null);
  const [editingStage, setEditingStage] = useState<any | null>(null);
  const [editingPrices, setEditingPrices] = useState<Record<string, number>>({});
  const [editingEnabledIndividual, setEditingEnabledIndividual] = useState<Record<string, boolean>>({
    early: true,
    anytime: true,
    general: false,
  });
  const [editingEnabledSpecialZones, setEditingEnabledSpecialZones] = useState<Record<string, boolean>>({
    vip: true,
    candela: true,
  });
  const [savingPrices, setSavingPrices] = useState<boolean>(false);

  // Modal de Agregar Pre-registros State
  const [showAddPreRegisterModal, setShowAddPreRegisterModal] = useState<boolean>(false);
  const [preRegisterModalTab, setPreRegisterModalTab] = useState<'manual' | 'excel'>('manual');
  const [manualNombre, setManualNombre] = useState<string>('');
  const [manualEmail, setManualEmail] = useState<string>('');
  const [excelFileName, setExcelFileName] = useState<string>('');
  const [parsedExcelRows, setParsedExcelRows] = useState<Array<{ nombre_completo: string; email: string }>>([]);
  const [excelParseError, setExcelParseError] = useState<string>('');
  const [submittingPreRegister, setSubmittingPreRegister] = useState<boolean>(false);
  const [preRegisterModalMessage, setPreRegisterModalMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  // Cargar y procesar Excel/CSV
  const handleExcelFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setExcelFileName(file.name);
    setExcelParseError('');
    setParsedExcelRows([]);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json<any>(ws, { header: 1 });

        if (!data || data.length < 2) {
          setExcelParseError('El archivo está vacío o no contiene filas de datos.');
          return;
        }

        const headers: string[] = (data[0] || []).map((h: any) => String(h || '').trim().toLowerCase());
        
        let nameIdx = headers.findIndex(h => h.includes('nomb') || h.includes('name') || h.includes('interesado') || h.includes('persona'));
        let emailIdx = headers.findIndex(h => h.includes('mail') || h.includes('correo') || h.includes('email'));

        if (nameIdx === -1) nameIdx = 0;
        if (emailIdx === -1) emailIdx = 1;

        const rows: Array<{ nombre_completo: string; email: string }> = [];
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        for (let i = 1; i < data.length; i++) {
          const row = data[i];
          if (!row || !Array.isArray(row)) continue;
          
          const rawName = String(row[nameIdx] || '').trim();
          const rawEmail = String(row[emailIdx] || '').trim();

          if (rawName && rawEmail && emailRegex.test(rawEmail)) {
            rows.push({ nombre_completo: rawName, email: rawEmail });
          }
        }

        if (rows.length === 0) {
          setExcelParseError('No se encontraron filas con nombre y correo electrónico válidos.');
        } else {
          setParsedExcelRows(rows);
        }
      } catch (err: any) {
        console.error('Error leyendo archivo Excel:', err);
        setExcelParseError('Error al leer el archivo Excel/CSV. Verifica que sea un archivo válido.');
      }
    };
    reader.readAsBinaryString(file);
  };

  // Enviar formulario manual o masivo
  const handleSavePreRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setPreRegisterModalMessage(null);

    const token = localStorage.getItem('admin_token') || '';

    if (preRegisterModalTab === 'manual') {
      if (!manualNombre.trim() || !manualEmail.trim()) {
        setPreRegisterModalMessage({ type: 'error', text: 'Por favor completa el nombre y el correo electrónico.' });
        return;
      }

      setSubmittingPreRegister(true);
      try {
        const res = await fetch('/api/admin/pre-register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-token': token,
          },
          body: JSON.stringify({
            mode: 'single',
            nombre_completo: manualNombre,
            email: manualEmail,
          }),
        });

        const data = await res.json();
        if (res.ok && data.success) {
          setPreRegisterModalMessage({ type: 'success', text: data.message || 'Pre-registro guardado con éxito.' });
          setManualNombre('');
          setManualEmail('');
          fetchPreRegisterData(preRegisterPage, preRegisterSearch, preRegisterLimit);
        } else {
          setPreRegisterModalMessage({ type: 'error', text: data.error || 'Error al guardar pre-registro.' });
        }
      } catch (err) {
        setPreRegisterModalMessage({ type: 'error', text: 'Error de red al conectar con el servidor.' });
      } finally {
        setSubmittingPreRegister(false);
      }
    } else {
      if (parsedExcelRows.length === 0) {
        setPreRegisterModalMessage({ type: 'error', text: 'Primero debes seleccionar un archivo Excel o CSV válido.' });
        return;
      }

      setSubmittingPreRegister(true);
      try {
        const res = await fetch('/api/admin/pre-register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-token': token,
          },
          body: JSON.stringify({
            mode: 'bulk',
            items: parsedExcelRows,
          }),
        });

        const data = await res.json();
        if (res.ok && data.success) {
          setPreRegisterModalMessage({ type: 'success', text: data.message || 'Proceso completado.' });
          setParsedExcelRows([]);
          setExcelFileName('');
          fetchPreRegisterData(preRegisterPage, preRegisterSearch, preRegisterLimit);
        } else {
          setPreRegisterModalMessage({ type: 'error', text: data.error || 'Error al importar archivo.' });
        }
      } catch (err) {
        setPreRegisterModalMessage({ type: 'error', text: 'Error de red al conectar con el servidor.' });
      } finally {
        setSubmittingPreRegister(false);
      }
    }
  };

  const fetchPreRegisterData = useCallback(async (
    page = preRegisterPage,
    search = preRegisterSearch,
    limit = preRegisterLimit
  ) => {
    setPreRegisterLoading(true);
    setPreRegisterError(null);
    try {
      const token = localStorage.getItem('admin_token') || '';
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        search: search,
      });

      const res = await fetch(`/api/admin/pre-register?${params.toString()}`, {
        headers: { 'x-admin-token': token },
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setPreRegisterList(data.data || []);
        setPreRegisterTotal(data.pagination?.total || 0);
        setPreRegisterTotalPages(data.pagination?.totalPages || 1);
      } else {
        setPreRegisterError(data.error || 'Error al cargar pre-registros');
      }
    } catch (err) {
      console.error('Error fetching pre-register list:', err);
      setPreRegisterError('Error de red al consultar los pre-registros');
    } finally {
      setPreRegisterLoading(false);
    }
  }, [preRegisterPage, preRegisterSearch, preRegisterLimit]);

  useEffect(() => {
    fetchPreRegisterData(1, '', 10);
  }, [fetchPreRegisterData]);

  useEffect(() => {
    if (activeView === 'preregistro') {
      const delayDebounceFn = setTimeout(() => {
        fetchPreRegisterData(preRegisterPage, preRegisterSearch, preRegisterLimit);
      }, 300);

      const channel = supabase
        .channel('preregistro_realtime')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'pre_register' },
          () => {
            fetchPreRegisterData(preRegisterPage, preRegisterSearch, preRegisterLimit);
          }
        )
        .subscribe();

      const handleVisibilityChange = () => {
        if (!document.hidden) {
          fetchPreRegisterData(preRegisterPage, preRegisterSearch, preRegisterLimit);
        }
      };

      document.addEventListener('visibilitychange', handleVisibilityChange);

      return () => {
        clearTimeout(delayDebounceFn);
        supabase.removeChannel(channel);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      };
    }
  }, [activeView, preRegisterPage, preRegisterSearch, preRegisterLimit, fetchPreRegisterData]);

  // Fetch Event Stages
  const fetchStagesData = useCallback(async () => {
    setStagesLoading(true);
    setFetchingStages(true);
    try {
      const token = localStorage.getItem('admin_token') || '';
      const res = await fetch('/api/admin/stages', {
        headers: { 'x-admin-token': token },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          const stgs = data.stages || [];
          setStagesList(stgs);
          setStages(stgs);
          const actId = data.activeStageId || (stgs.length > 0 ? stgs[0].id : null);
          setActiveStageId(actId);
          if (actId) {
            setSelectedStageId((prev) => (prev !== undefined && prev !== '' ? prev : actId));
          }
        }
      }
    } catch (err) {
      console.error('Error fetching stages:', err);
    } finally {
      setStagesLoading(false);
      setFetchingStages(false);
    }
  }, []);

  const ticketsRequestIdRef = useRef(0);

  const fetchTicketsData = useCallback(async (stageIdToUse?: string) => {
    const requestId = ++ticketsRequestIdRef.current;
    setFetchingTickets(true);
    try {
      const stgId = stageIdToUse !== undefined ? stageIdToUse : (selectedStageId || activeStageId || '');
      const url = stgId ? `/api/tickets?stageId=${stgId}&admin=true&nocache=${Date.now()}` : `/api/tickets?admin=true&nocache=${Date.now()}`;
      const res = await fetch(url);
      if (res.ok && requestId === ticketsRequestIdRef.current) {
        const data = await res.json();
        const sorted = [...data].sort((a: any, b: any) => {
          const isIndivA = a.stock !== undefined;
          const isIndivB = b.stock !== undefined;
          if (isIndivA && !isIndivB) return -1;
          if (!isIndivA && isIndivB) return 1;
          if (isIndivA && isIndivB) {
            return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
          }
          const nameCompare = a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
          if (nameCompare !== 0) return nameCompare;
          return (a.number || 0) - (b.number || 0);
        });
        setTickets(sorted);
        const available = sorted.filter((t: any) => {
          if (t.id === 'invitado_anytime' || t.id === 'invitado-anytime') return true;
          if (t.stock !== undefined) {
            const rem = t.remaining ?? t.stock;
            return rem > 0 && t.status !== 'sold';
          }
          return t.status !== 'sold';
        });

        setSelectedTicketId((prev) => {
          if (available.length > 0) {
            const stillValid = prev && available.some((t: any) => t.id === prev);
            return stillValid ? prev : available[0].id;
          }
          return '';
        });
      }
    } catch (err) {
      console.error('Error fetching tickets:', err);
    } finally {
      if (requestId === ticketsRequestIdRef.current) {
        setFetchingTickets(false);
      }
    }
  }, [selectedStageId, activeStageId]);

  const fetchZonesData = useCallback(async () => {
    setZonesLoading(true);
    try {
      const token = localStorage.getItem('admin_token') || '';
      const res = await fetch('/api/admin/zones', {
        headers: { 'x-admin-token': token },
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.zones)) {
        setZonesList(data.zones);
        const initialMap: Record<string, any> = {};
        data.zones.forEach((z: ZoneCategoryConfig) => {
          initialMap[z.key] = {
            licor: z.licor || '',
            agua: z.agua || 0,
            redbull: z.redbull || 0,
            persons: z.persons || 1,
            description: z.description || '',
          };
        });
        setEditingZoneData(initialMap);
      }
    } catch (err) {
      console.error('Error fetching zone attributes:', err);
    } finally {
      setZonesLoading(false);
    }
  }, []);

  const handleSaveZoneAttributes = async (zoneKey: string) => {
    setUpdatingZoneKey(zoneKey);
    setZoneSuccessMsg(null);
    try {
      const token = localStorage.getItem('admin_token') || '';
      const zoneState = editingZoneData[zoneKey];
      if (!zoneState) return;

      const res = await fetch('/api/admin/zones', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': token,
        },
        body: JSON.stringify({
          zone: zoneKey,
          licor: zoneState.licor,
          agua: zoneState.agua,
          redbull: zoneState.redbull,
          persons: zoneState.persons,
          description: zoneState.description,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setZoneSuccessMsg(`¡Atributos de ${zoneKey.toUpperCase()} actualizados exitosamente en todas las mesas!`);
        await fetchZonesData();
        await fetchTicketsData();
      } else {
        alert(`Error al actualizar zona: ${data.error}`);
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setUpdatingZoneKey(null);
    }
  };

  useEffect(() => {
    fetchStagesData();
  }, [fetchStagesData]);

  useEffect(() => {
    if (activeView === 'etapas' || activeView === 'venta') {
      fetchStagesData();
    } else if (activeView === 'zonas') {
      fetchZonesData();
    }
  }, [activeView, fetchStagesData, fetchZonesData]);

  const handleActivateStage = async (stageId: string, updatedPrices?: Record<string, any>) => {
    setActivatingStageId(stageId);
    try {
      const token = localStorage.getItem('admin_token') || '';
      const res = await fetch('/api/admin/stages/activate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': token,
        },
        body: JSON.stringify({ stageId, updatedPrices }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert('¡Etapa activada con éxito!');
        setSelectedStageId(stageId);
        await fetchStagesData();
        await fetchTicketsData(stageId);
      } else {
        alert(data.error || 'Error al activar la etapa');
      }
    } catch (err) {
      alert('Error de red al activar la etapa');
    } finally {
      setActivatingStageId(null);
    }
  };

  const openStagePriceEditor = (stage: any) => {
    setEditingStage(stage);
    const existingPrices = stage.prices || {};
    const savedEnabled: string[] | null = Array.isArray(existingPrices.enabled_individual)
      ? existingPrices.enabled_individual.map((id: any) => String(id).toLowerCase())
      : null;

    setEditingEnabledIndividual({
      early: savedEnabled ? savedEnabled.includes('early') : true,
      anytime: savedEnabled ? savedEnabled.includes('anytime') : true,
      general: savedEnabled ? savedEnabled.includes('general') : false,
    });

    const isStageBelievers = Boolean(
      (stage.id && String(stage.id).toLowerCase().includes('believer')) ||
      (stage.name && String(stage.name).toLowerCase().includes('believer')) ||
      (stage.slug && String(stage.slug).toLowerCase().includes('believer'))
    );
    const savedEnabledSpecialZones: string[] | null = Array.isArray(existingPrices.enabled_special_zones)
      ? existingPrices.enabled_special_zones.map((z: any) => String(z).toLowerCase())
      : null;

    setEditingEnabledSpecialZones({
      vip: savedEnabledSpecialZones ? savedEnabledSpecialZones.includes('vip') : !isStageBelievers,
      candela: savedEnabledSpecialZones ? savedEnabledSpecialZones.includes('candela') : !isStageBelievers,
    });

    setEditingPrices({
      early: Number(existingPrices.early ?? 250000),
      anytime: Number(existingPrices.anytime ?? 250000),
      general: Number(existingPrices.general ?? 250000),
      oasis: Number(existingPrices.oasis ?? 2650000),
      bohemian: Number(existingPrices.bohemian ?? 4800000),
      primitivo: Number(existingPrices.primitivo ?? 5500000),
      'vip-1': Number(existingPrices['vip-1'] ?? existingPrices.vip_1 ?? existingPrices.vip ?? 7000000),
      'vip-2': Number(existingPrices['vip-2'] ?? existingPrices.vip_2 ?? existingPrices.vip ?? 6500000),
      'vip-3': Number(existingPrices['vip-3'] ?? existingPrices.vip_3 ?? existingPrices.vip ?? 5800000),
      'vip-4': Number(existingPrices['vip-4'] ?? existingPrices.vip_4 ?? existingPrices.vip ?? 5600000),
      candela: Number(existingPrices.candela ?? 3400000),
      backstage: Number(existingPrices.backstage ?? 9000000),
    });
  };

  const handleSaveStagePrices = async (activateNow = false) => {
    if (!editingStage) return;
    setSavingPrices(true);
    try {
      const token = localStorage.getItem('admin_token') || '';
      const enabledIndividualList = (['early', 'anytime', 'general'] as const).filter(
        (key) => editingEnabledIndividual[key]
      );
      const enabledSpecialZonesList = (['vip', 'candela'] as const).filter(
        (key) => editingEnabledSpecialZones[key]
      );
      const payloadPrices = {
        ...editingPrices,
        enabled_individual: enabledIndividualList,
        enabled_special_zones: enabledSpecialZonesList,
        vip_1: Number(editingPrices['vip-1'] ?? editingPrices.vip_1 ?? 7000000),
        vip_2: Number(editingPrices['vip-2'] ?? editingPrices.vip_2 ?? 6500000),
        vip_3: Number(editingPrices['vip-3'] ?? editingPrices.vip_3 ?? 5800000),
        vip_4: Number(editingPrices['vip-4'] ?? editingPrices.vip_4 ?? 5600000),
        'vip-1': Number(editingPrices['vip-1'] ?? editingPrices.vip_1 ?? 7000000),
        'vip-2': Number(editingPrices['vip-2'] ?? editingPrices.vip_2 ?? 6500000),
        'vip-3': Number(editingPrices['vip-3'] ?? editingPrices.vip_3 ?? 5800000),
        'vip-4': Number(editingPrices['vip-4'] ?? editingPrices.vip_4 ?? 5600000),
      };

      const res = await fetch('/api/admin/stages/prices', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': token,
        },
        body: JSON.stringify({
          stageId: editingStage.id,
          prices: payloadPrices,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (activateNow) {
          await handleActivateStage(editingStage.id, payloadPrices);
        } else {
          alert('Precios pre-configurados guardados con éxito.');
          await fetchStagesData();
          await fetchTicketsData(editingStage.id);
        }
        setEditingStage(null);
      } else {
        alert(data.error || 'Error al guardar los precios');
      }
    } catch (err) {
      alert('Error de red al guardar los precios');
    } finally {
      setSavingPrices(false);
    }
  };

  function exportPreRegisterCSV() {
    if (preRegisterList.length === 0) {
      alert('No hay pre-registros para exportar.');
      return;
    }
    const headers = ['ID', 'Nombre Completo', 'Correo Electronico', 'Telefono', 'Fecha de Registro'];
    const rows = preRegisterList.map(item => [
      item.id,
      `"${(item.nombre_completo || '').replace(/"/g, '""')}"`,
      `"${(item.email || '').replace(/"/g, '""')}"`,
      `"${(item.telefono || '').replace(/"/g, '""')}"`,
      `"${new Date(item.created_at).toLocaleString('es-CO')}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `preregistros_boho_sunday_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function handleConvertPreRegisterToSale(item: any) {
    setForm({
      ...form,
      name: item.nombre_completo || '',
      email: item.email || '',
      confirmEmail: item.email || '',
      phone: (item.telefono || '').replace(/^\+\d+\s*/, ''),
    });
    setActiveView('venta');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Check auth token
  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    const role = localStorage.getItem('admin_role');
    if (!token || role === 'bouncer') {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_username');
      localStorage.removeItem('admin_role');
      router.push(`/${currentLocale}/admin/login`);
    } else {
      setCheckingAuth(false);
    }
  }, [currentLocale, router]);

  function handleLogout() {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_username');
    localStorage.removeItem('admin_role');
    router.push(`/${currentLocale}/admin/login`);
  }

  // Fetch Editions
  const fetchEditions = useCallback(async () => {
    try {
      const token = localStorage.getItem('admin_token') || '';
      const res = await fetch('/api/admin/editions', {
        headers: { 'x-admin-token': token }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setEditions(data.editions || []);
          setActiveEdition(data.activeEdition || null);
        }
      }
    } catch (err) {
      console.error('Error fetching editions:', err);
    }
  }, []);

  useEffect(() => {
    fetchEditions();
  }, [fetchEditions]);

  // Fetch Resumen Stats & Zone Metrics
  const fetchResumenData = useCallback(async () => {
    setResumenLoading(true);
    try {
      const token = localStorage.getItem('admin_token') || '';
      
      // 1. Fetch main stats & comparisons
      const resStats = await fetch('/api/admin/stats?edition=all', {
        headers: { 'x-admin-token': token }
      });
      if (resStats.ok) {
        const dataStats = await resStats.json();
        if (dataStats.success) {
          // Find stats for active edition or total
          const activeSlug = dataStats.activeEdition?.slug || 'entre-soles';
          const activeComparison = (dataStats.editionsComparison || []).find((e: any) => e.slug === activeSlug);
          
          if (activeComparison) {
            setResumenStats({
              totalRevenue: activeComparison.totalRevenue || 0,
              totalSold: activeComparison.totalSold || 0,
              totalCheckIns: activeComparison.totalCheckIns || 0,
              totalOrders: activeComparison.totalOrders || 0,
              totalCapacity: dataStats.data?.totalCapacity || 44,
              totalGuests: activeComparison.totalGuests || 0,
              totalGuestAttendees: activeComparison.totalGuestAttendees || 0,
              totalGuestCheckIns: activeComparison.totalGuestCheckIns || 0,
            });
          } else {
            setResumenStats({
              totalRevenue: dataStats.data?.totalRevenue || 0,
              totalSold: dataStats.data?.totalSold || 0,
              totalCheckIns: dataStats.data?.totalCheckIns || 0,
              totalOrders: dataStats.data?.totalOrders || 0,
              totalCapacity: dataStats.data?.totalCapacity || 44,
              totalGuests: dataStats.data?.totalGuests || 0,
              totalGuestAttendees: dataStats.data?.totalGuestAttendees || 0,
              totalGuestCheckIns: dataStats.data?.totalGuestCheckIns || 0,
            });
          }
          setEditionsComparison(dataStats.editionsComparison || []);
        }
      }

      // 2. Fetch breakdown per zone for active edition
      const resZoneStats = await fetch('/api/admin/quick-sell/stats', {
        headers: { 'x-admin-token': token }
      });
      if (resZoneStats.ok) {
        const dataZones = await resZoneStats.json();
        if (dataZones.success && dataZones.data?.zones) {
          setZoneStats(dataZones.data.zones);
        }
      }

      setLastUpdatedTime(new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }));
    } catch (err) {
      console.error('Error fetching resumen data:', err);
    } finally {
      setResumenLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeView === 'resumen') {
      fetchResumenData();
    }
  }, [activeView, fetchResumenData]);

  // Fetch Stages & Tickets for Sales Form
  useEffect(() => {
    if (!fetchingStages) {
      fetchTicketsData();
    }
  }, [selectedStageId, fetchingStages, fetchTicketsData]);

  // Fetch Purchased Tickets Table
  const fetchPurchasedTickets = useCallback(async (
    page = purchasedPage,
    zone = selectedZone,
    search = purchasedSearch,
    limit = purchasedLimit,
    edition = selectedEditionFilter,
    typeFilter = purchasedTypeFilter
  ) => {
    setPurchasedLoading(true);
    setPurchasedError(null);
    try {
      const token = localStorage.getItem('admin_token') || '';
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        zone: zone,
        search: search,
        edition: edition,
        type: typeFilter,
      });

      const res = await fetch(`/api/admin/quick-sell/purchased-tickets?${params.toString()}`, {
        headers: { 'x-admin-token': token },
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setPurchasedList(data.data || []);
        setPurchasedTotal(data.pagination?.total || 0);
        setPurchasedTotalPages(data.pagination?.totalPages || 1);
        if (data.zones) setPurchasedZones(data.zones);
        if (data.editions) setEditions(data.editions);
      } else {
        setPurchasedError(data.error || 'Error al cargar las compras');
      }
    } catch (err) {
      console.error('Error fetching purchased tickets:', err);
      setPurchasedError('Error de red al consultar la lista de compras');
    } finally {
      setPurchasedLoading(false);
    }
  }, [purchasedPage, selectedZone, purchasedSearch, purchasedLimit, selectedEditionFilter, purchasedTypeFilter]);

  // Fetch Pending Orders for Wompi Reconciliation / Manual Approval
  const fetchPendingOrders = useCallback(async (
    edition = selectedEditionFilter,
    search = purchasedSearch,
    zone = selectedZone
  ) => {
    setPendingOrdersLoading(true);
    try {
      const token = localStorage.getItem('admin_token') || '';
      const params = new URLSearchParams({
        edition,
        search,
        zone,
      });
      const res = await fetch(`/api/admin/orders/reconcile?${params.toString()}`, {
        headers: { 'x-admin-token': token },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setPendingOrdersList(data.pendingOrders || []);
        }
      }
    } catch (err) {
      console.error('Error fetching pending orders:', err);
    } finally {
      setPendingOrdersLoading(false);
    }
  }, [selectedEditionFilter, purchasedSearch, selectedZone]);

  const handleVerifyOrderWithWompi = async (orderId: string) => {
    setReconcilingOrderId(orderId);
    setReconcileFeedback(null);
    try {
      const token = localStorage.getItem('admin_token') || '';
      const res = await fetch('/api/admin/orders/reconcile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': token,
        },
        body: JSON.stringify({
          action: 'verify',
          orderId,
        }),
      });
      const data = await res.json();

      if (res.ok && data.result?.newStatus === 'approved') {
        setReconcileFeedback({
          type: 'success',
          message: data.message || `¡Orden ${orderId} verificada y aprobada exitosamente en Wompi!`,
        });
        alert(data.message || `¡Orden ${orderId} verificada y aprobada en Wompi! El QR ya fue emitido y enviado.`);
        await Promise.all([
          fetchPendingOrders(selectedEditionFilter, purchasedSearch, selectedZone),
          fetchPurchasedTickets(purchasedPage, selectedZone, purchasedSearch, purchasedLimit, selectedEditionFilter, purchasedTypeFilter),
          fetchResumenData(),
        ]);
        return;
      }

      // If automatic lookup by reference didn't find an approved transaction, offer entering Wompi Transaction ID from client receipt
      const manualTxId = window.prompt(
        `${data.message || 'No se encontró transacción aprobada automáticamente por referencia.'}\n\nSi el cliente tiene comprobante de Wompi, ingresa el ID de Transacción (ej: 179562-1792305666-18058) para consultarlo, o deja vacío para cancelar:`
      );

      if (manualTxId && manualTxId.trim()) {
        const resTx = await fetch('/api/admin/orders/reconcile', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-token': token,
          },
          body: JSON.stringify({
            action: 'verify',
            orderId,
            wompiTxId: manualTxId.trim(),
          }),
        });
        const dataTx = await resTx.json();
        if (resTx.ok && dataTx.result?.newStatus === 'approved') {
          setReconcileFeedback({
            type: 'success',
            message: dataTx.message,
          });
          alert(dataTx.message);
          await Promise.all([
            fetchPendingOrders(selectedEditionFilter, purchasedSearch, selectedZone),
            fetchPurchasedTickets(purchasedPage, selectedZone, purchasedSearch, purchasedLimit, selectedEditionFilter, purchasedTypeFilter),
            fetchResumenData(),
          ]);
        } else {
          setReconcileFeedback({
            type: 'info',
            message: dataTx.message || 'La transacción ingresada no figura como APROBADA en Wompi.',
          });
          alert(dataTx.message || 'La transacción ingresada no figura como APROBADA en Wompi.');
        }
      } else {
        setReconcileFeedback({
          type: 'info',
          message: data.message || 'La orden sigue pendiente en Wompi.',
        });
      }
    } catch (err) {
      console.error('Error verifying order with Wompi:', err);
      setReconcileFeedback({
        type: 'error',
        message: 'Error de red al verificar la orden con Wompi.',
      });
    } finally {
      setReconcilingOrderId(null);
    }
  };

  const handleForceApproveOrder = async (orderId: string, buyerName: string) => {
    const confirmed = window.confirm(
      `¿Confirmas APROBAR la orden ${orderId} de ${buyerName}?\n\nEsto registrará la venta en la edición correspondiente, habilitará su QR para el ingreso y enviará el correo de confirmación con el QR al cliente.`
    );

    if (!confirmed) return;

    setReconcilingOrderId(orderId);
    setReconcileFeedback(null);
    try {
      const token = localStorage.getItem('admin_token') || '';
      const res = await fetch('/api/admin/orders/reconcile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': token,
        },
        body: JSON.stringify({
          action: 'force_approve',
          orderId,
        }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setReconcileFeedback({
          type: 'success',
          message: data.message,
        });
        alert(data.message);
        await Promise.all([
          fetchPendingOrders(selectedEditionFilter, purchasedSearch, selectedZone),
          fetchPurchasedTickets(purchasedPage, selectedZone, purchasedSearch, purchasedLimit, selectedEditionFilter, purchasedTypeFilter),
          fetchResumenData(),
        ]);
      } else {
        setReconcileFeedback({
          type: 'error',
          message: data.error || data.message || 'No se pudo aprobar la orden.',
        });
        alert(data.error || data.message || 'No se pudo aprobar la orden.');
      }
    } catch (err) {
      console.error('Error forcing order approval:', err);
      alert('Error de red al aprobar la orden.');
    } finally {
      setReconcilingOrderId(null);
    }
  };

  const handleSyncAllWompiOrders = async () => {
    setSyncingAllWompi(true);
    setReconcileFeedback(null);
    try {
      const token = localStorage.getItem('admin_token') || '';
      const res = await fetch('/api/admin/orders/reconcile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': token,
        },
        body: JSON.stringify({
          action: 'sync_all',
          hoursBack: 72,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setReconcileFeedback({
          type: data.approvedCount > 0 ? 'success' : 'info',
          message: data.message,
        });
        alert(data.message);
        await Promise.all([
          fetchPendingOrders(selectedEditionFilter, purchasedSearch, selectedZone),
          fetchPurchasedTickets(purchasedPage, selectedZone, purchasedSearch, purchasedLimit, selectedEditionFilter, purchasedTypeFilter),
          fetchResumenData(),
        ]);
      } else {
        setReconcileFeedback({
          type: 'error',
          message: data.error || 'Error al sincronizar órdenes con Wompi.',
        });
      }
    } catch (err) {
      console.error('Error syncing all Wompi orders:', err);
      setReconcileFeedback({
        type: 'error',
        message: 'Error de red al sincronizar con Wompi.',
      });
    } finally {
      setSyncingAllWompi(false);
    }
  };

  // Fetch Dedicated Abonos Data (Sales with Abono + Locked Tables with Abono)
  const fetchAbonosData = useCallback(async (edition = selectedEditionFilter) => {
    setAbonosLoading(true);
    try {
      const token = localStorage.getItem('admin_token') || '';
      const params = new URLSearchParams({
        page: '1',
        limit: '150',
        edition: edition || 'all',
        type: 'abonos',
      });

      const [resSales, resLocks] = await Promise.all([
        fetch(`/api/admin/quick-sell/purchased-tickets?${params.toString()}`, {
          headers: { 'x-admin-token': token },
        }),
        fetch('/api/admin/quick-sell/locks', {
          headers: { 'x-admin-token': token },
        }),
      ]);

      if (resSales.ok) {
        const salesJson = await resSales.json();
        if (salesJson.success) {
          setAbonoSalesList(salesJson.data || []);
        }
      }

      if (resLocks.ok) {
        const locksJson = await resLocks.json();
        if (locksJson.success) {
          const adminLocks = (locksJson.locks || []).filter((l: any) => l.isAdminLock);
          setAbonoLocksList(adminLocks);
        }
      }
    } catch (err) {
      console.error('Error fetching abonos data:', err);
    } finally {
      setAbonosLoading(false);
    }
  }, [selectedEditionFilter]);

  const openEditAbonoModal = (saleItem: any) => {
    setEditingAbonoSale(saleItem);
    // If it was already an abono with remaining balance, default to 'add' (sumar nuevo abono).
    // If it was a 100% manual sale being converted to abono, default to 'set' (definir valor abonado).
    if (saleItem.isAbono && saleItem.remainingBalance > 0) {
      setEditAbonoMode('add');
      setEditAbonoInputAmount('');
    } else {
      setEditAbonoMode('set');
      setEditAbonoInputAmount(String(saleItem.amountPaid || saleItem.totalPrice || saleItem.ticketPrice || ''));
    }
    setEditAbonoNote(saleItem.abonoNote || '');
  };

  const handleSaveAbonoEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAbonoSale) return;

    const cleanNum = Number(String(editAbonoInputAmount).replace(/\D/g, '')) || 0;
    if ((editAbonoMode === 'add' || editAbonoMode === 'set') && cleanNum <= 0) {
      alert('Por favor ingresa un monto válido en pesos (COP).');
      return;
    }

    setSavingAbonoEdit(true);
    try {
      const token = localStorage.getItem('admin_token') || '';
      const payload: any = {
        orderId: editingAbonoSale.orderId,
        isAbono: true,
        note: editAbonoNote,
      };

      if (editAbonoMode === 'full') {
        payload.markPaidFull = true;
      } else if (editAbonoMode === 'add') {
        payload.addAmount = cleanNum;
      } else {
        payload.amountPaid = cleanNum;
      }

      const res = await fetch('/api/admin/quick-sell/purchased-tickets', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': token,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        alert(data.message);
        setEditingAbonoSale(null);
        await Promise.all([
          fetchAbonosData(selectedEditionFilter),
          fetchPurchasedTickets(
            purchasedPage,
            selectedZone,
            purchasedSearch,
            purchasedLimit,
            selectedEditionFilter,
            purchasedTypeFilter === 'pending' ? 'all' : purchasedTypeFilter
          ),
          fetchResumenData(),
        ]);
      } else {
        alert(data.error || 'Error al actualizar el abono.');
      }
    } catch (err) {
      console.error('Error saving abono edit:', err);
      alert('Error de red al guardar el abono.');
    } finally {
      setSavingAbonoEdit(false);
    }
  };

  const handleQuickLiquidateAbono = async (saleItem: any) => {
    const confirmed = window.confirm(
      `¿Confirmas que ${saleItem.buyerName} (${saleItem.ticketName} #${saleItem.ticketNumber || ''}) ya pagó el 100% del saldo pendiente ($${Number(saleItem.remainingBalance || 0).toLocaleString('es-CO')} COP)?`
    );
    if (!confirmed) return;

    try {
      const token = localStorage.getItem('admin_token') || '';
      const res = await fetch('/api/admin/quick-sell/purchased-tickets', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': token,
        },
        body: JSON.stringify({
          orderId: saleItem.orderId,
          isAbono: true,
          markPaidFull: true,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert(data.message);
        await Promise.all([
          fetchAbonosData(selectedEditionFilter),
          fetchPurchasedTickets(
            purchasedPage,
            selectedZone,
            purchasedSearch,
            purchasedLimit,
            selectedEditionFilter,
            purchasedTypeFilter === 'pending' ? 'all' : purchasedTypeFilter
          ),
        ]);
      } else {
        alert(data.error || 'Error al liquidar el saldo.');
      }
    } catch (err) {
      console.error('Error liquidating abono:', err);
      alert('Error de red al liquidar el saldo.');
    }
  };

  const handleSaveLockAbonoModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLockAbonoItem) return;

    const cleanNum = Number(String(editLockAbonoAmount).replace(/\D/g, '')) || 0;
    setSavingLockAbono(true);
    try {
      const token = localStorage.getItem('admin_token') || '';
      const res = await fetch('/api/admin/quick-sell/locks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': token,
        },
        body: JSON.stringify({
          action: 'update_abono',
          ticketId: editingLockAbonoItem.ticketId,
          hasAbono: cleanNum > 0,
          abonoAmount: cleanNum,
          clientName: editLockClientName.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert(data.message);
        setEditingLockAbonoItem(null);
        await fetchAbonosData(selectedEditionFilter);
      } else {
        alert(data.error || 'Error al actualizar el abono del bloqueo.');
      }
    } catch (err) {
      console.error('Error saving lock abono:', err);
      alert('Error de red al actualizar el abono del bloqueo.');
    } finally {
      setSavingLockAbono(false);
    }
  };

  // Staff Users Management Functions
  const fetchStaffUsers = useCallback(async () => {
    setStaffLoading(true);
    try {
      const token = localStorage.getItem('admin_token') || '';
      const res = await fetch('/api/admin/staff', {
        headers: { 'x-admin-token': token },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setStaffUsersList(data);
        }
      }
    } catch (err) {
      console.error('Error fetching staff users:', err);
    } finally {
      setStaffLoading(false);
    }
  }, []);

  const handleCreateStaffUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffFeedback(null);
    if (!newStaffName.trim() || !newStaffUsername.trim() || !newStaffPin.trim()) {
      setStaffFeedback({ type: 'error', message: 'Por favor completa nombre, usuario y contraseña.' });
      return;
    }

    setCreatingStaff(true);
    try {
      const token = localStorage.getItem('admin_token') || '';
      const res = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': token,
        },
        body: JSON.stringify({
          name: newStaffName.trim(),
          username: newStaffUsername.trim(),
          pin: newStaffPin.trim(),
          role: newStaffRole,
        }),
      });
      const data = await res.json();
      if (res.ok && data.id) {
        setStaffFeedback({
          type: 'success',
          message: `✅ Usuario "${data.username}" (${data.name}) creado exitosamente.`,
        });
        setNewStaffName('');
        setNewStaffUsername('');
        setNewStaffPin('');
        fetchStaffUsers();
      } else {
        setStaffFeedback({
          type: 'error',
          message: data.error || 'Error al crear el usuario.',
        });
      }
    } catch (err) {
      console.error('Error creating staff user:', err);
      setStaffFeedback({ type: 'error', message: 'Error de red al crear el usuario.' });
    } finally {
      setCreatingStaff(false);
    }
  };

  const handleChangeStaffPassword = async (staffUser: any) => {
    const newPass = window.prompt(
      `Ingresa la nueva contraseña para el usuario "${staffUser.username}" (${staffUser.name}):`
    );
    if (!newPass || !newPass.trim()) return;

    try {
      const token = localStorage.getItem('admin_token') || '';
      const res = await fetch('/api/admin/staff', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': token,
        },
        body: JSON.stringify({
          id: staffUser.id,
          pin: newPass.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert(`Contraseña actualizada para ${staffUser.username}.`);
      } else {
        alert(data.error || 'Error al cambiar la contraseña.');
      }
    } catch (err) {
      console.error('Error changing password:', err);
      alert('Error de red al cambiar la contraseña.');
    }
  };

  const handleDeleteStaffUser = async (staffUser: any) => {
    const confirmed = window.confirm(
      `¿Estás seguro de eliminar al usuario "${staffUser.username}" (${staffUser.name})?`
    );
    if (!confirmed) return;

    try {
      const token = localStorage.getItem('admin_token') || '';
      const res = await fetch(`/api/admin/staff?id=${encodeURIComponent(staffUser.id)}`, {
        method: 'DELETE',
        headers: { 'x-admin-token': token },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        fetchStaffUsers();
      } else {
        alert(data.error || 'Error al eliminar el usuario.');
      }
    } catch (err) {
      console.error('Error deleting staff user:', err);
      alert('Error de red al eliminar el usuario.');
    }
  };

  // Promoters Management Functions
  const fetchPromotersData = useCallback(async (edition = selectedEditionFilter) => {
    setPromotersLoading(true);
    try {
      const token = localStorage.getItem('admin_token') || '';
      const res = await fetch(`/api/admin/promoters?edition=${encodeURIComponent(edition || 'all')}`, {
        headers: { 'x-admin-token': token },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.promoters)) {
          setPromotersList(data.promoters);
        }
      }
    } catch (err) {
      console.error('Error fetching promoters:', err);
    } finally {
      setPromotersLoading(false);
    }
  }, [selectedEditionFilter]);

  useEffect(() => {
    fetchPromotersData('all');
  }, [fetchPromotersData]);

  const handleCreatePromoter = async (e: React.FormEvent) => {
    e.preventDefault();
    setPromoterFeedback(null);
    if (!newPromoterName.trim()) {
      setPromoterFeedback({ type: 'error', message: 'Por favor ingresa el nombre del promotor.' });
      return;
    }

    setCreatingPromoter(true);
    try {
      const token = localStorage.getItem('admin_token') || '';
      const res = await fetch('/api/admin/promoters', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': token,
        },
        body: JSON.stringify({
          name: newPromoterName.trim(),
          code: newPromoterCode.trim() || newPromoterName.trim(),
          phone: newPromoterPhone.trim(),
          note: newPromoterNote.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPromoterFeedback({
          type: 'success',
          message: `Promotor "${data.promoter.name}" creado con código "${data.promoter.code}".`,
        });
        setNewPromoterName('');
        setNewPromoterCode('');
        setNewPromoterPhone('');
        setNewPromoterNote('');
        await fetchPromotersData(selectedEditionFilter);
      } else {
        setPromoterFeedback({
          type: 'error',
          message: data.error || 'Error al crear el promotor.',
        });
      }
    } catch (err) {
      console.error('Error creating promoter:', err);
      setPromoterFeedback({ type: 'error', message: 'Error de red al crear el promotor.' });
    } finally {
      setCreatingPromoter(false);
    }
  };

  const handleDeletePromoter = async (promoter: any) => {
    if (String(promoter.id || '').startsWith('adhoc-')) {
      alert('Este registro proviene de ventas existentes con ese código y no tiene perfil manual que eliminar.');
      return;
    }
    const confirmed = window.confirm(
      `¿Estás seguro de eliminar el promotor "${promoter.name}" (${promoter.code})?\n\nLas ventas que ya quedaron registradas a su nombre se conservarán en el historial.`
    );
    if (!confirmed) return;

    try {
      const token = localStorage.getItem('admin_token') || '';
      const res = await fetch(`/api/admin/promoters?id=${encodeURIComponent(promoter.id)}`, {
        method: 'DELETE',
        headers: { 'x-admin-token': token },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        fetchPromotersData(selectedEditionFilter);
      } else {
        alert(data.error || 'Error al eliminar el promotor.');
      }
    } catch (err) {
      console.error('Error deleting promoter:', err);
      alert('Error de red al eliminar el promotor.');
    }
  };

  const getPromoterShareUrl = (code: string) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://bohosunday.com';
    return `${origin}/es?ref=${encodeURIComponent(code)}`;
  };

  const handleCopyPromoterLink = (code: string) => {
    const url = getPromoterShareUrl(code);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => {
        setCopiedPromoterCode(code);
        setTimeout(() => {
          setCopiedPromoterCode((prev) => (prev === code ? null : prev));
        }, 2500);
      }).catch(() => {
        window.prompt('Copia el link del promotor:', url);
      });
    } else {
      window.prompt('Copia el link del promotor:', url);
    }
  };

  useEffect(() => {
    if (activeView === 'compras') {
      const delayDebounceFn = setTimeout(() => {
        fetchPurchasedTickets(purchasedPage, selectedZone, purchasedSearch, purchasedLimit, selectedEditionFilter, purchasedTypeFilter === 'pending' ? 'all' : purchasedTypeFilter);
        fetchPendingOrders(selectedEditionFilter, purchasedSearch, selectedZone);
        fetchAbonosData(selectedEditionFilter);
      }, 300);
      return () => clearTimeout(delayDebounceFn);
    } else if (activeView === 'abonos') {
      fetchAbonosData(selectedEditionFilter);
    } else if (activeView === 'promotores' || activeView === 'venta') {
      fetchPromotersData(selectedEditionFilter);
    } else if (activeView === 'usuarios') {
      fetchStaffUsers();
    }
  }, [activeView, purchasedPage, selectedZone, purchasedSearch, purchasedLimit, selectedEditionFilter, purchasedTypeFilter, fetchPurchasedTickets, fetchPendingOrders, fetchAbonosData, fetchPromotersData, fetchStaffUsers]);

  // Handle Edition Actions
  const handleSetActiveEdition = async (slug: string) => {
    try {
      const token = localStorage.getItem('admin_token') || '';
      const res = await fetch('/api/admin/editions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': token
        },
        body: JSON.stringify({ action: 'set_active', slug })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setActiveEdition(data.activeEdition);
        fetchEditions();
        fetchResumenData();
        alert(`Edición activa cambiada a: ${data.activeEdition.name}`);
      } else {
        alert(data.error || 'Error al cambiar edición activa');
      }
    } catch (err) {
      console.error('Error setting active edition:', err);
      alert('Error de red al activar la edición');
    }
  };

  const handleCreateEdition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEditionName.trim()) return;
    setCreatingEdition(true);
    try {
      const token = localStorage.getItem('admin_token') || '';
      const res = await fetch('/api/admin/editions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': token
        },
        body: JSON.stringify({ 
          action: 'create', 
          name: newEditionName,
          startDate: newEditionDate 
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNewEditionName('');
        setNewEditionDate('2026-10-18');
        fetchEditions();
        alert(`Nueva edición "${data.edition.name}" creada exitosamente.`);
      } else {
        alert(data.error || 'Error al crear la edición');
      }
    } catch (err) {
      console.error('Error creating edition:', err);
      alert('Error de red al crear la edición');
    } finally {
      setCreatingEdition(false);
    }
  };

  const handleResetInventory = async () => {
    const confirmReset = window.confirm(
      `¿Estás seguro de reiniciar la disponibilidad del aforo de mesas y boletas para la edición activa "${activeEdition?.name || 'Entre Soles'}"?\n\nTODOS los registros históricos de clientes y ventas pasadas permanecerán 100% GUARDADOS.`
    );
    if (!confirmReset) return;

    setResettingInventory(true);
    try {
      const token = localStorage.getItem('admin_token') || '';
      const res = await fetch('/api/admin/editions', {
        method: 'PUT',
        headers: { 'x-admin-token': token }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert(data.message || 'Inventario e información de aforo reiniciados con éxito para la nueva edición.');
        setShowEditionsModal(false);
        fetchResumenData();
      } else {
        alert(data.error || 'Error al reiniciar inventario');
      }
    } catch (err) {
      console.error('Error resetting inventory:', err);
      alert('Error de red al reiniciar inventario');
    } finally {
      setResettingInventory(false);
    }
  };

  // Buyer Autocomplete Search Logic
  useEffect(() => {
    if (searchTerm.trim().length < 2) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setSearching(true);
      try {
        const token = localStorage.getItem('admin_token') || '';
        const res = await fetch(`/api/admin/quick-sell/search?q=${encodeURIComponent(searchTerm)}`, {
          headers: { 'x-admin-token': token }
        });
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.data) {
            setSearchResults(data.data);
            setShowDropdown(true);
          }
        }
      } catch (err) {
        console.error('Error searching buyers:', err);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm]);

  // Resend QR Code via Email
  async function handleResendQR(orderId: string) {
    setResending(true);
    setResendStatus(null);
    try {
      const token = localStorage.getItem('admin_token') || '';
      const res = await fetch('/api/admin/quick-sell/resend-qr', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-admin-token': token
        },
        body: JSON.stringify({ orderId }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setResendStatus({ type: 'success', message: data.message || 'El código QR ha sido reenviado con éxito.' });
        alert(data.message || 'El código QR ha sido reenviado con éxito.');
      } else {
        setResendStatus({ type: 'error', message: data.error || 'Error al reenviar el código QR.' });
        alert(data.error || 'Error al reenviar el código QR.');
      }
    } catch (err) {
      console.error('Error resending QR:', err);
      setResendStatus({ type: 'error', message: 'Error de red al reenviar el código QR.' });
      alert('Error de red al reenviar el código QR.');
    } finally {
      setResending(false);
    }
  }

  // Download QR Code PNG Image
  async function downloadQRImage(orderId: string, buyerName: string, ticketName?: string) {
    try {
      const siteUrl = window.location.origin;
      const qrUrl = `${siteUrl}/api/qrs/${orderId}`;
      const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(qrUrl)}`;

      const response = await fetch(qrImageUrl);
      if (!response.ok) throw new Error('Network response was not ok');
      const blob = await response.blob();
      
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      const cleanBuyer = (buyerName || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');

      const cleanTicket = (ticketName || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');

      const parts = ['QR', cleanBuyer, cleanTicket, orderId].filter(Boolean);
      const fileName = `${parts.join('_')}.png`;

      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error('Error downloading QR image:', err);
      const siteUrl = window.location.origin;
      const qrUrl = `${siteUrl}/api/qrs/${orderId}`;
      const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(qrUrl)}`;
      window.open(qrImageUrl, '_blank');
    }
  }

  // Delete Purchase / Order and restore stock / table availability
  async function handleDeletePurchase(item: {
    orderId: string;
    ticketId?: string;
    ticketName?: string;
    ticketNumber?: number;
    buyerName?: string;
  }) {
    const ticketLabel = item.ticketNumber
      ? `${item.ticketName || item.ticketId} #${item.ticketNumber}`
      : item.ticketName || item.ticketId || 'Entrada';

    const confirmed = window.confirm(
      `¿Estás seguro de eliminar la compra ${item.orderId} de ${item.buyerName || 'este cliente'} (${ticketLabel})?\n\nEsta acción eliminará el registro de la venta, invalidará su código QR y restaurará automáticamente el stock o la disponibilidad de la mesa/boleta.`
    );
    if (!confirmed) return;

    try {
      const token = localStorage.getItem('admin_token') || '';
      const params = new URLSearchParams({
        orderId: item.orderId,
        ...(item.ticketId ? { ticketId: item.ticketId } : {}),
      });

      const res = await fetch(`/api/admin/quick-sell/purchased-tickets?${params.toString()}`, {
        method: 'DELETE',
        headers: { 'x-admin-token': token },
      });
      const data = await res.json();

      if (res.ok && data.success) {
        alert(data.message || 'Compra eliminada y stock restaurado exitosamente.');
        await Promise.all([
          fetchPurchasedTickets(
            purchasedPage,
            selectedZone,
            purchasedSearch,
            purchasedLimit,
            selectedEditionFilter,
            purchasedTypeFilter === 'pending' ? 'all' : purchasedTypeFilter
          ),
          fetchPendingOrders(selectedEditionFilter, purchasedSearch, selectedZone),
          fetchAbonosData(selectedEditionFilter),
          fetchResumenData(),
          fetchTicketsData(),
          fetchPromotersData(selectedEditionFilter),
        ]);
      } else {
        alert(data.error || 'No se pudo eliminar la compra.');
      }
    } catch (err) {
      console.error('Error deleting purchase:', err);
      alert('Error de red al eliminar la compra.');
    }
  }

  // Download PDF Report
  function downloadMetricsPDF() {
    try {
      const doc = new jsPDF();
      const margin = 20;
      let y = 20;

      // Header Banner
      doc.setFillColor(90, 96, 70); // --olive-700
      doc.rect(0, 0, 210, 35, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.text('REPORTE DE VENTAS - BOHO SUNDAY', margin, 22);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.text(`Edición: ${activeEdition?.name || 'Entre Soles'} · Generado el: ${new Date().toLocaleString('es-CO')}`, margin, 29);

      doc.setTextColor(38, 38, 31);
      y = 48;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('Resumen General', margin, y);
      y += 8;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.text(`Recaudado Total: ${resumenStats.totalRevenue.toLocaleString('es-CO')} COP`, margin, y);
      y += 6;
      doc.text(`Boletas Vendidas: ${resumenStats.totalSold}`, margin, y);
      y += 6;
      doc.text(`Órdenes Procesadas: ${resumenStats.totalOrders}`, margin, y);
      y += 6;
      doc.text(`Check-ins Totales: ${resumenStats.totalCheckIns}`, margin, y);
      y += 6;
      doc.text(`Boletas Invitados (Cortesía): ${resumenStats.totalGuests || 0} (${resumenStats.totalGuestAttendees || 0} personas aforo)`, margin, y);
      y += 6;
      doc.text(`Check-ins Invitados: ${resumenStats.totalGuestCheckIns || 0}`, margin, y);
      y += 12;

      // Ocupación por Zona
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('Ocupación de Mesas por Zona', margin, y);
      y += 8;

      doc.setFontSize(10);
      doc.setFillColor(243, 240, 232);
      doc.rect(margin, y - 5, 170, 7, 'F');
      doc.text('Zona', margin + 2, y);
      doc.text('Vendidas', margin + 60, y);
      doc.text('Disponibles', margin + 95, y);
      doc.text('Recaudado (COP)', margin + 130, y);
      y += 8;

      doc.setFont('helvetica', 'normal');
      zoneStats.forEach((z) => {
        doc.text(z.name || z.zone, margin + 2, y);
        doc.text(`${z.sold}/${z.total}`, margin + 60, y);
        doc.text(String(z.remaining), margin + 95, y);
        doc.text(`$${z.revenue.toLocaleString('es-CO')}`, margin + 130, y);
        
        doc.setDrawColor(227, 221, 205);
        doc.line(margin, y + 2, margin + 170, y + 2);
        y += 8;
      });

      doc.save(`reporte_boho_sunday_${activeEdition?.slug || 'entre_soles'}_${Date.now()}.pdf`);
    } catch (err) {
      console.error('Error generating PDF:', err);
      alert('Error al generar el reporte PDF.');
    }
  }

  // Selected Ticket Info Calculation
  const availableTickets = tickets.filter((t: any) => {
    if (t.id === 'invitado_anytime' || t.id === 'invitado-anytime') return true;
    if (t.stock !== undefined) {
      const rem = (t as any).remaining ?? t.stock;
      return rem > 0 && t.status !== 'sold';
    }
    return t.status !== 'sold';
  });
  const effectiveTicketId = selectedTicketId || (availableTickets[0]?.id ?? '');
  const selectedTicket = tickets.find(t => t.id === effectiveTicketId);
  const isGuestTicket = selectedTicket?.id === 'invitado_anytime' || selectedTicket?.id === 'invitado-anytime';
  const isIndividual = selectedTicket?.stock !== undefined || isGuestTicket;
  const unitPrice = isGuestTicket ? 0 : (selectedTicket?.price || 0);
  const totalPrice = isIndividual ? unitPrice * (Number(quantity) || 1) : unitPrice;

  function validateForm() {
    const newErrors: Partial<typeof form & { ticket: string; quantity?: string }> = {};
    if (!effectiveTicketId) newErrors.ticket = 'Debes seleccionar una boleta o mesa.';
    if (!form.name.trim()) newErrors.name = 'El nombre es obligatorio.';
    if (!form.docNumber.trim()) newErrors.docNumber = 'El documento es obligatorio.';

    const phoneDigits = form.phone.replace(/\D/g, '');
    if (phoneDigits.length < 7 || phoneDigits.length > 15) {
      newErrors.phone = 'Número de teléfono inválido (7 a 15 dígitos).';
    }

    const cleanEmail = form.email.replace(/[\s\u200B-\u200D\uFEFF]/g, '').toLowerCase();
    const cleanConfirmEmail = form.confirmEmail.replace(/[\s\u200B-\u200D\uFEFF]/g, '').toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      newErrors.email = 'Correo electrónico inválido.';
    }
    if (cleanEmail !== cleanConfirmEmail) {
      newErrors.confirmEmail = 'Los correos electrónicos no coinciden.';
    }
    if (isIndividual) {
      const qtyNum = Number(quantity);
      if (quantity === '' || isNaN(qtyNum) || qtyNum < 1) {
        newErrors.quantity = 'Cantidad inválida.';
      } else if (qtyNum > 50) {
        newErrors.quantity = 'Máximo 50 por venta.';
      }
    }
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      const firstFieldId = newErrors.ticket
        ? 'boleta'
        : newErrors.quantity
        ? 'cant'
        : newErrors.name
        ? 'nom'
        : newErrors.docNumber
        ? 'ndoc'
        : newErrors.phone
        ? 'tel'
        : newErrors.email
        ? 'mail'
        : 'mail2';
      const el = typeof document !== 'undefined' ? document.getElementById(firstFieldId) : null;
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus({ preventScroll: true });
      }
      return false;
    }

    return true;
  }

  async function handleRegisterSale(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    if (!validateForm()) return;

    const cleanAbonoNum = Number(String(saleAbonoAmount).replace(/\D/g, '')) || 0;
    if (saleIsAbono && !isGuestTicket && cleanAbonoNum <= 0) {
      setSubmitError('Por favor ingresa el valor abonado por el cliente para registrar la venta con abono.');
      return;
    }

    setLoadingSale(true);

    const prefixDigits = form.phonePrefix.replace(/\D/g, '');
    let phoneDigits = form.phone.replace(/\D/g, '');
    if (prefixDigits && phoneDigits.startsWith(prefixDigits) && phoneDigits.length - prefixDigits.length >= 7) {
      phoneDigits = phoneDigits.slice(prefixDigits.length);
    }

    const cleanEmail = form.email.replace(/[\s\u200B-\u200D\uFEFF]/g, '').toLowerCase();

    const buyerInfo = {
      name: form.name.trim(),
      phone: `${form.phonePrefix} ${phoneDigits}`,
      email: cleanEmail,
      docType: form.docType,
      docNumber: form.docNumber.trim(),
      locale: form.locale,
    };

    const finalQty = isIndividual ? (Number(quantity) || 1) : 1;

    try {
      const token = localStorage.getItem('admin_token') || '';
      const res = await fetch('/api/admin/quick-sell', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-admin-token': token
        },
        body: JSON.stringify({
          ticketId: effectiveTicketId,
          quantity: finalQty,
          buyerInfo,
          stageId: selectedStageId,
          isAbono: saleIsAbono && !isGuestTicket,
          abonoAmount: saleIsAbono && !isGuestTicket ? cleanAbonoNum : totalPrice,
          abonoNote: saleAbonoNote.trim(),
          promoterCode: salePromoterCode || undefined,
        }),
      });

      let data: any = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (!res.ok || !data?.orderId) {
        setSubmitError(data?.error || 'Error al procesar la venta. Intenta nuevamente.');
        setLoadingSale(false);
        return;
      }

      const siteUrl = window.location.origin;
      const qrUrl = `${siteUrl}/api/qrs/${data.orderId}`;
      const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(qrUrl)}`;

      setModalData({
        orderId: data.orderId,
        buyerName: buyerInfo.name,
        buyerEmail: buyerInfo.email,
        ticketName: selectedTicket?.stock === undefined && !isGuestTicket
          ? `${selectedTicket?.name || 'Mesa'} - ${selectedTicket?.number}`
          : selectedTicket?.name || (isGuestTicket ? 'Invitado Anytime' : 'Boleta'),
        qrUrl,
        qrImageUrl,
        isIndividual,
        quantity: finalQty,
        locale: form.locale,
      });
      setShowSuccessModal(true);
      setLoadingSale(false);
      fetchResumenData();
      fetchTicketsData();
      fetchAbonosData(selectedEditionFilter);
      fetchPromotersData(selectedEditionFilter);

    } catch (err) {
      console.error('Error submitting quick sell:', err);
      setSubmitError('Error de red al procesar el registro. Verifica tu conexión e intenta nuevamente.');
      setLoadingSale(false);
    }
  }

  function handleResetForm() {
    setForm({
      ...form,
      name: '',
      phone: '',
      email: '',
      confirmEmail: '',
      docNumber: '',
    });
    setQuantity(1);
    setSaleIsAbono(false);
    setSaleAbonoAmount('');
    setSaleAbonoNote('');
    setSalePromoterCode('');
    setShowSuccessModal(false);
    setModalData(null);
    setErrors({});
    setSubmitError(null);
    fetchTicketsData();
  }

  function handleCopyQR() {
    if (!modalData) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(modalData.qrUrl).then(() => {
        alert('¡Enlace del código QR copiado al portapapeles!');
      }).catch(() => {
        window.prompt('Copia el enlace del código QR:', modalData.qrUrl);
      });
    } else {
      window.prompt('Copia el enlace del código QR:', modalData.qrUrl);
    }
  }

  function handleShareWhatsApp() {
    if (!modalData) return;
    let message = '';
    if (modalData.locale === 'en') {
      message = modalData.isIndividual
        ? `Hello! Your ticket entry (${modalData.ticketName} - Qty: ${modalData.quantity}) for Boho Sunday is confirmed. Access Code: ${modalData.orderId}. View your QR code here: ${modalData.qrUrl}`
        : `Hello! Your table reservation (${modalData.ticketName}) for Boho Sunday is confirmed. Access Code: ${modalData.orderId}. View your QR code here: ${modalData.qrUrl}`;
    } else {
      message = modalData.isIndividual
        ? `¡Hola! Tu entrada (${modalData.ticketName} - Cant: ${modalData.quantity}) para Boho Sunday ha sido confirmada. Código de Acceso: ${modalData.orderId}. Puedes ver tu código QR de ingreso aquí: ${modalData.qrUrl}`
        : `¡Hola! Tu reserva de mesa (${modalData.ticketName}) para Boho Sunday ha sido confirmada. Código de Acceso: ${modalData.orderId}. Puedes ver tu código QR de ingreso aquí: ${modalData.qrUrl}`;
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#F3F0E8] flex flex-col items-center justify-center p-4">
        <div className="w-10 h-10 border-4 border-[#5A6046] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="font-sans text-[#26261F] text-sm">Verificando sesión...</p>
      </div>
    );
  }

  // Calculate comparisons stats for Colombiamoda & Entre Soles
  const edColombiamoda = editionsComparison.find(e => e.slug === 'colombiamoda') || {
    totalRevenue: 220630000,
    totalSold: 99,
    totalOrders: 99,
    totalCheckIns: 302,
  };
  const edEntreSoles = editionsComparison.find(e => e.slug === 'entre-soles') || {
    totalRevenue: resumenStats.totalRevenue,
    totalSold: resumenStats.totalSold,
    totalOrders: resumenStats.totalOrders,
    totalCheckIns: resumenStats.totalCheckIns,
  };

  const avgTicketColombiamoda = edColombiamoda.totalSold > 0 ? Math.round(edColombiamoda.totalRevenue / edColombiamoda.totalSold) : 0;
  const avgTicketEntreSoles = edEntreSoles.totalSold > 0 ? Math.round(edEntreSoles.totalRevenue / edEntreSoles.totalSold) : 0;
  const comparePercentage = edColombiamoda.totalRevenue > 0 ? Math.round((edEntreSoles.totalRevenue / edColombiamoda.totalRevenue) * 100) : 0;

  return (
    <>
      {/* Import Google Fonts Fraunces & Inter */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />

      {/* Complete CSS Palette & Design Tokens matching the HTML design */}
      <style dangerouslySetInnerHTML={{ __html: customAdminCSS }} />

      <div className="app">
        
        {/* ============ RAIL (LEFT SIDEBAR) ============ */}
        <aside className={`rail ${mobileMenuOpen ? 'is-open' : ''}`}>
          <div className="brand">
            <button
              type="button"
              className="menu-toggle"
              aria-expanded={mobileMenuOpen}
              aria-label="Abrir menú de navegación"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
            <div>
              <div className="mark">
                <span>&#9752;</span><span>&#10047;</span><span>&#9752;</span>
              </div>
              <h1>Boho Sunday</h1>
              <p>Venta y gestión de tickets</p>
            </div>
          </div>

          <div
            className="mobile-backdrop"
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
          />

          <div className="rail-drawer">
            <div className="drawer-head">
              <span className="drawer-title">Boho Sunday</span>
              <button
                type="button"
                className="drawer-close"
                aria-label="Cerrar menú"
                onClick={() => setMobileMenuOpen(false)}
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            <nav className="nav">
              <div className="group">Operación</div>
              <button
                type="button"
                data-view="resumen"
                aria-current={activeView === 'resumen' ? 'page' : undefined}
                onClick={() => { setActiveView('resumen'); setMobileMenuOpen(false); }}
              >
                <svg className="ic" viewBox="0 0 24 24"><path d="M3 13h6V3H3zM15 21h6V11h-6zM3 21h6v-4H3zM15 7h6V3h-6z"/></svg>
                Resumen
              </button>

              <button
                type="button"
                data-view="venta"
                aria-current={activeView === 'venta' ? 'page' : undefined}
                onClick={() => { setActiveView('venta'); setMobileMenuOpen(false); }}
              >
                <svg className="ic" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
                Registrar venta
              </button>

              <button
                type="button"
                data-view="mapa"
                aria-current={activeView === 'mapa' ? 'page' : undefined}
                onClick={() => { setActiveView('mapa'); setMobileMenuOpen(false); }}
              >
                <svg className="ic" viewBox="0 0 24 24"><path d="M9 3 3 6v15l6-3 6 3 6-3V3l-6 3zM9 3v15M15 6v15"/></svg>
                Mapa de mesas
              </button>

              <button
                type="button"
                data-view="compras"
                aria-current={activeView === 'compras' ? 'page' : undefined}
                onClick={() => { setActiveView('compras'); setMobileMenuOpen(false); }}
              >
                <svg className="ic" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
                Compras <span className="count">{purchasedTotal > 0 ? purchasedTotal : ''}</span>
              </button>

              <button
                type="button"
                data-view="abonos"
                aria-current={activeView === 'abonos' ? 'page' : undefined}
                onClick={() => { setActiveView('abonos'); setMobileMenuOpen(false); }}
              >
                <svg className="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M15 9.5c0-1.4-1.3-2.5-3-2.5s-3 1.1-3 2.5 1.3 2 3 2.5 3 1.1 3 2.5-1.3 2.5-3 2.5-3-1.1-3-2.5"/></svg>
                Abonos y Saldos
                {(abonoSalesList.filter((s) => !s.isFullyPaid).length + abonoLocksList.filter((l) => l.hasAbono).length) > 0 && (
                  <span className="count">
                    {abonoSalesList.filter((s) => !s.isFullyPaid).length + abonoLocksList.filter((l) => l.hasAbono).length}
                  </span>
                )}
              </button>

              <button
                type="button"
                data-view="promotores"
                aria-current={activeView === 'promotores' ? 'page' : undefined}
                onClick={() => { setActiveView('promotores'); setMobileMenuOpen(false); }}
              >
                <svg className="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                Promotores
                {promotersList.length > 0 && (
                  <span className="count">{promotersList.length}</span>
                )}
              </button>

              <button
                type="button"
                data-view="preregistro"
                aria-current={activeView === 'preregistro' ? 'page' : undefined}
                onClick={() => { setActiveView('preregistro'); setMobileMenuOpen(false); }}
              >
                <svg className="ic" viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/></svg>
                Pre-registros <span className="count">{preRegisterTotal > 0 ? preRegisterTotal : ''}</span>
              </button>

              <button
                type="button"
                data-view="etapas"
                aria-current={activeView === 'etapas' ? 'page' : undefined}
                onClick={() => { setActiveView('etapas'); setMobileMenuOpen(false); }}
              >
                <svg className="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                Etapas y Precios
              </button>

              <button
                type="button"
                data-view="zonas"
                aria-current={activeView === 'zonas' ? 'page' : undefined}
                onClick={() => { setActiveView('zonas'); setMobileMenuOpen(false); }}
              >
                <svg className="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M4 10h16M4 14h16M4 18h16"/></svg>
                Atributos de Zonas
              </button>

              <button
                type="button"
                data-view="usuarios"
                aria-current={activeView === 'usuarios' ? 'page' : undefined}
                onClick={() => { setActiveView('usuarios'); setMobileMenuOpen(false); }}
              >
                <svg className="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                Usuarios y Accesos
              </button>
            </nav>

            <div className="rail-foot">
              <div className="edition-card">
                <div className="lbl">Edición en venta</div>
                <div className="name">{activeEdition?.name || 'Entre Soles'}</div>
                <div className="live">Recibiendo ventas en la web</div>
                <button type="button" onClick={() => { setShowEditionsModal(true); setMobileMenuOpen(false); }}>Cambiar edición</button>
              </div>
              <button type="button" className="signout" onClick={handleLogout}>Cerrar sesión</button>
            </div>
          </div>
        </aside>

        {/* ============ MAIN CONTENT AREA ============ */}
        <div className="main">

          {/* ---------- 1. RESUMEN VIEW ---------- */}
          <div className={`view ${activeView === 'resumen' ? 'is-active' : ''}`} id="v-resumen">
            <header className="topbar" style={{ margin: '-24px -28px 24px' }}>
              <div>
                <h2>Resumen de la edición</h2>
                <div className="sub">
                  {activeEdition?.name || 'Entre Soles'} · datos en vivo{lastUpdatedTime ? `, actualizado a las ${lastUpdatedTime}` : ''}
                </div>
              </div>
              <div className="actions">
                <button type="button" className="btn btn-ghost" onClick={downloadMetricsPDF}>Descargar reporte</button>
                <button type="button" className="btn btn-primary" onClick={() => setActiveView('venta')}>Registrar venta</button>
              </div>
            </header>

            <div className="stack">
              <section className="hero">
                {/* Money & General Totals Card */}
                <div className="card">
                  <div className="money">
                    <div className="lbl">Recaudado en {activeEdition?.name || 'Entre Soles'}</div>
                    <div className="big">
                      ${resumenStats.totalRevenue.toLocaleString('es-CO')}<span className="cur">COP</span>
                    </div>
                  </div>
                  <div className="split">
                    <div>
                      <div className="k">Boletas vendidas</div>
                      <div className="v">{resumenStats.totalSold}</div>
                    </div>
                    <div>
                      <div className="k">Órdenes compras</div>
                      <div className="v">{resumenStats.totalOrders}</div>
                    </div>
                    <div>
                      <div className="k">Check-ins Totales</div>
                      <div className="v">{resumenStats.totalCheckIns}</div>
                    </div>
                  </div>

                  {/* Sección Separada: Métricas de Boletas de Invitados */}
                  <div style={{ marginTop: '16px', paddingTop: '14px', borderTop: '1px solid var(--line-soft)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 700, color: 'var(--olive-700)' }}>
                        Boletas de Invitados (Cortesía)
                      </span>
                      <span className="pill pill-bronze" style={{ fontSize: '11px', padding: '2px 8px' }}>Sin costo / Regaladas</span>
                    </div>
                    <div className="split" style={{ background: 'var(--cream-soft, #f7f4ed)', padding: '10px 14px', borderRadius: '10px' }}>
                      <div>
                        <div className="k">Invitados (Boletas)</div>
                        <div className="v" style={{ color: 'var(--olive-900)' }}>{resumenStats.totalGuests}</div>
                      </div>
                      <div>
                        <div className="k">Personas Aforo</div>
                        <div className="v" style={{ color: 'var(--olive-900)' }}>{resumenStats.totalGuestAttendees}</div>
                      </div>
                      <div>
                        <div className="k">Ingresados</div>
                        <div className="v" style={{ color: 'var(--olive-900)' }}>{resumenStats.totalGuestCheckIns}</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Ocupación por zona Card */}
                <div className="card">
                  <div className="card-head">
                    <div>
                      <h3>Ocupación por zona</h3>
                      <p>
                        {zoneStats.reduce((sum, z) => sum + z.sold, 0)} de {zoneStats.reduce((sum, z) => sum + z.total, 0)} mesas comprometidas
                      </p>
                    </div>
                    <div className="right">
                      <button type="button" className="btn btn-ghost" onClick={() => setActiveView('mapa')}>Ver mapa</button>
                    </div>
                  </div>
                  <div className="card-body" style={{ paddingTop: '6px' }}>
                    {resumenLoading ? (
                      <div className="py-6 text-center text-xs text-[#6A695C]">Cargando ocupación por zona...</div>
                    ) : zoneStats.length === 0 ? (
                      <div className="py-6 text-center text-xs text-[#6A695C]">No hay mesas configuradas</div>
                    ) : (
                      zoneStats.map((z) => {
                        const percentSold = z.total > 0 ? Math.round((z.sold / z.total) * 100) : 0;
                        return (
                          <div className="zone" key={z.zone}>
                            <div>
                              <div className="z-name">{z.name}</div>
                              <div className="z-sub">{z.total} {z.zone === 'bohemian' ? 'camas' : 'mesas'}</div>
                            </div>
                            <div className="bar">
                              <i className="sold" style={{ width: `${percentSold}%` }}></i>
                            </div>
                            <div className="z-val">{z.sold}/{z.total}</div>
                          </div>
                        );
                      })
                    )}

                    <div className="legend">
                      <span><i className="sw" style={{ background: 'var(--olive-700)' }}></i> Vendida</span>
                      <span><i className="sw" style={{ background: '#D9B45F' }}></i> Bloqueada</span>
                      <span><i className="sw" style={{ background: 'var(--cream-deep)' }}></i> Disponible</span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Multi-Edition Comparison Section */}
              <section className="card">
                <div className="card-head">
                  <div>
                    <h3>Comparativa entre ediciones</h3>
                    <p>Rendimiento acumulado de Colombiamoda frente a Entre Soles</p>
                  </div>
                  <div className="right">
                    <button type="button" className="btn btn-ghost" onClick={downloadMetricsPDF}>Exportar PDF</button>
                  </div>
                </div>
                <div className="compare">
                  <div>
                    <div className="ed">
                      <h4>Colombiamoda</h4>
                      <span className="pill pill-muted">Archivada</span>
                    </div>
                    <div className="kv"><span>Recaudado</span><b>${edColombiamoda.totalRevenue.toLocaleString('es-CO')}</b></div>
                    <div className="kv"><span>Boletas vendidas</span><b>{edColombiamoda.totalSold}</b></div>
                    <div className="kv"><span>Órdenes procesadas</span><b>{edColombiamoda.totalOrders}</b></div>
                    <div className="kv"><span>Check-ins</span><b>{edColombiamoda.totalCheckIns}</b></div>
                    <div className="kv"><span>Ticket promedio</span><b>${avgTicketColombiamoda.toLocaleString('es-CO')}</b></div>
                  </div>

                  <div style={{ background: '#FCFBF7' }}>
                    <div className="ed">
                      <h4>Entre Soles</h4>
                      <span className="pill pill-bronze">
                        <i className="dot" style={{ background: 'var(--bronze)', boxShadow: 'none' }}></i> En venta
                      </span>
                    </div>
                    <div className="kv"><span>Recaudado</span><b>${edEntreSoles.totalRevenue.toLocaleString('es-CO')}</b></div>
                    <div className="kv"><span>Boletas vendidas</span><b>{edEntreSoles.totalSold}</b></div>
                    <div className="kv"><span>Órdenes procesadas</span><b>{edEntreSoles.totalOrders}</b></div>
                    <div className="kv"><span>Check-ins</span><b>{edEntreSoles.totalCheckIns}</b></div>
                    <div className="kv"><span>Ticket promedio</span><b>${avgTicketEntreSoles.toLocaleString('es-CO')}</b></div>
                  </div>
                </div>
              </section>
            </div>
          </div>

          {/* ---------- 2. REGISTRAR VENTA VIEW ---------- */}
          <div className={`view ${activeView === 'venta' ? 'is-active' : ''}`} id="v-venta">
            <header className="topbar" style={{ margin: '-24px -28px 24px' }}>
              <div>
                <h2>Registrar venta</h2>
                <div className="sub">La entrada se genera y se envía por correo al confirmar</div>
              </div>
              <div className="actions">
                <button type="button" className="btn btn-ghost" onClick={() => setActiveView('compras')}>Ver compras</button>
              </div>
            </header>

            <div className="form-grid">
              <form onSubmit={handleRegisterSale} className="card">
                
                {submitError && (
                  <div style={{ padding: '16px 20px', background: '#F8E7E2', borderBottom: '1px solid var(--line)', color: 'var(--sold)', fontSize: '13px' }}>
                    {submitError}
                  </div>
                )}

                {/* Producto Fieldset */}
                <div className="fieldset">
                  <h4>Producto</h4>
                  <p className="hint">La etapa define el precio que se cobra en esta venta.</p>
                  
                  <div className="row">
                    <div className="field">
                      <label htmlFor="etapa">Etapa del evento</label>
                      <select
                        id="etapa"
                        value={selectedStageId}
                        onChange={(e) => {
                          setSelectedStageId(e.target.value);
                        }}
                      >
                        <option value="">Precios Base (Sin Etapa)</option>
                        {stages.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}{s.id === activeStageId ? ' — vigente hoy' : ''}
                          </option>
                        ))}
                      </select>
                      <span className="help">Cambiar la etapa afecta solo a esta venta.</span>
                    </div>

                    <div className="field">
                      <label htmlFor="boleta">Boleta o mesa</label>
                      <select
                        id="boleta"
                        value={effectiveTicketId}
                        onChange={(e) => {
                          setSelectedTicketId(e.target.value);
                          setQuantity(1);
                          if (errors.ticket) setErrors((prev) => ({ ...prev, ticket: undefined }));
                        }}
                      >
                        {fetchingTickets && availableTickets.length === 0 ? (
                          <option value="">Cargando boletería...</option>
                        ) : availableTickets.length === 0 ? (
                          <option value="">No hay boletería disponible</option>
                        ) : (
                          availableTickets.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.id === 'invitado_anytime' || t.id === 'invitado-anytime'
                              ? `⭐ ${t.name} — Gratis ($0) · ${(t as any).remaining ?? t.stock ?? 5000} disponibles`
                              : t.stock !== undefined
                                ? `${t.name} — ${t.price.toLocaleString('es-CO')} · ${(t as any).remaining ?? t.stock} disponibles`
                                : `${t.name} - ${t.number} — ${t.price.toLocaleString('es-CO')}`}
                          </option>
                        )))}
                      </select>
                      {errors.ticket && <span className="help" style={{ color: 'var(--sold)' }}>{errors.ticket}</span>}
                    </div>
                  </div>

                  {(isIndividual || !isGuestTicket) && (
                    <div
                      className={isIndividual && !isGuestTicket ? 'row' : ''}
                      style={{ alignItems: 'start', marginTop: '4px' }}
                    >
                      {isIndividual && (
                        <div className="field" style={{ marginBottom: 0 }}>
                          <label htmlFor="cant">Cantidad</label>
                          <div className="stepper">
                            <button
                              type="button"
                              aria-label="Quitar una"
                              onClick={() => setQuantity((prev) => Math.max(1, (Number(prev) || 1) - 1))}
                            >
                              &minus;
                            </button>
                            <input
                              id="cant"
                              value={quantity}
                              inputMode="numeric"
                              onChange={(e) => {
                                const val = e.target.value;
                                if (val === '') setQuantity('');
                                else {
                                  const parsed = parseInt(val, 10);
                                  setQuantity(isNaN(parsed) ? '' : parsed);
                                }
                                if (errors.quantity) setErrors((prev) => ({ ...prev, quantity: undefined }));
                              }}
                            />
                            <button
                              type="button"
                              aria-label="Agregar una"
                              onClick={() => setQuantity((prev) => (Number(prev) || 0) + 1)}
                            >
                              +
                            </button>
                          </div>
                          {errors.quantity && <span className="help" style={{ color: 'var(--sold)' }}>{errors.quantity}</span>}
                        </div>
                      )}

                      {!isGuestTicket && (
                        <div className="field" style={{ marginBottom: 0 }}>
                          <label>Modalidad de pago</label>
                          <div
                            style={{
                              minHeight: '38px',
                              padding: '7px 12px',
                              borderRadius: 'var(--r-control)',
                              background: saleIsAbono ? '#FAF0D8' : '#FAF8F5',
                              border: saleIsAbono ? '1.5px solid #D9B45F' : '1px solid var(--line)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              flexWrap: 'wrap',
                              gap: '8px',
                            }}
                          >
                            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '13px', color: 'var(--ink)', margin: 0 }}>
                              <input
                                type="checkbox"
                                checked={saleIsAbono}
                                onChange={(e) => setSaleIsAbono(e.target.checked)}
                                style={{ width: '16px', height: '16px', accentColor: 'var(--olive-700)', cursor: 'pointer' }}
                              />
                              <span>¿Esta venta se registra con ABONO (pago parcial)?</span>
                            </label>
                            <span className={`pill ${saleIsAbono ? 'pill-warn' : 'pill-ok'}`}>
                              {saleIsAbono ? 'Abono / Pago Parcial' : 'Pago Completo (100%)'}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {!isGuestTicket && saleIsAbono && (() => {
                    const cleanAbonoNum = Number(String(saleAbonoAmount).replace(/\D/g, '')) || 0;
                    const remainingBal = Math.max(0, totalPrice - cleanAbonoNum);
                    return (
                      <div
                        className="row"
                        style={{
                          marginTop: '12px',
                          padding: '12px 14px',
                          borderRadius: 'var(--r-control)',
                          background: '#FAF0D8',
                          border: '1px solid #D9B45F',
                        }}
                      >
                        <div className="field" style={{ margin: 0 }}>
                          <label htmlFor="abono-val">Valor abonado por el cliente (COP)</label>
                          <input
                            id="abono-val"
                            type="text"
                            inputMode="numeric"
                            placeholder="Ej: 3000000"
                            value={saleAbonoAmount}
                            onChange={(e) => setSaleAbonoAmount(e.target.value.replace(/[^\d]/g, ''))}
                          />
                          <span className="help">
                            Abonado hoy: <b>${cleanAbonoNum.toLocaleString('es-CO')}</b> · Saldo pendiente: <b style={{ color: '#B07D1E' }}>${remainingBal.toLocaleString('es-CO')} COP</b>
                          </span>
                        </div>
                        <div className="field" style={{ margin: 0 }}>
                          <label htmlFor="abono-nota">Nota del abono (opcional)</label>
                          <input
                            id="abono-nota"
                            type="text"
                            placeholder="Ej: Abonó 50% por transferencia Bancolombia"
                            value={saleAbonoNote}
                            onChange={(e) => setSaleAbonoNote(e.target.value)}
                          />
                          <span className="help">Quedará en el listado de Ventas con Abono para editar después.</span>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="field" style={{ marginTop: '14px', marginBottom: 0 }}>
                    <label htmlFor="venta-promotor">Promotor (opcional)</label>
                    <select
                      id="venta-promotor"
                      value={salePromoterCode}
                      onChange={(e) => setSalePromoterCode(e.target.value)}
                    >
                      <option value="">Sin promotor (Venta directa)</option>
                      {promotersList.map((p) => (
                        <option key={p.code} value={p.code}>
                          {p.name} ({p.code})
                        </option>
                      ))}
                    </select>
                    <span className="help">
                      Si esta venta manual fue referida por un promotor, selecciónalo para que sume a sus métricas.
                    </span>
                  </div>
                </div>

                {/* Comprador Fieldset */}
                <div className="fieldset">
                  <h4>Comprador</h4>
                  <p className="hint">Estos datos se imprimen en la entrada y se usan para el check-in.</p>
                  
                  <div className="field">
                    <label htmlFor="nom">Nombre completo</label>
                    <input
                      id="nom"
                      type="text"
                      autoComplete="name"
                      placeholder="Como aparece en el documento"
                      value={form.name}
                      onChange={(e) => {
                        setForm({ ...form, name: e.target.value });
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                    />
                    {errors.name && <span className="help" style={{ color: 'var(--sold)' }}>{errors.name}</span>}
                  </div>

                  <div className="row">
                    <div className="field">
                      <label htmlFor="tdoc">Tipo de documento</label>
                      <select
                        id="tdoc"
                        value={form.docType}
                        onChange={(e) => setForm({ ...form, docType: e.target.value })}
                      >
                        <option value="C.C">Cédula de ciudadanía</option>
                        <option value="C.E">Cédula de extranjería</option>
                        <option value="Pasaporte">Pasaporte</option>
                        <option value="DNI">DNI Documento Nacional</option>
                      </select>
                    </div>

                    <div className="field">
                      <label htmlFor="ndoc">Número de documento</label>
                      <input
                        id="ndoc"
                        type="text"
                        inputMode="text"
                        autoComplete="off"
                        placeholder="1020304050"
                        value={form.docNumber}
                        onChange={(e) => {
                          setForm({ ...form, docNumber: e.target.value });
                          if (errors.docNumber) setErrors((prev) => ({ ...prev, docNumber: undefined }));
                        }}
                      />
                      {errors.docNumber && <span className="help" style={{ color: 'var(--sold)' }}>{errors.docNumber}</span>}
                    </div>
                  </div>

                  <div className="row">
                    <div className="field">
                      <label htmlFor="ind">País / Indicativo</label>
                      <AdminPrefixDropdown
                        value={form.phonePrefix}
                        onChange={(prefix) => setForm({ ...form, phonePrefix: prefix })}
                        currentLocale={currentLocale}
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="tel">Teléfono</label>
                      <input
                        id="tel"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel-national"
                        placeholder="300 123 4567"
                        value={form.phone}
                        onChange={(e) => {
                          setForm({ ...form, phone: e.target.value });
                          if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                        }}
                      />
                      {errors.phone && <span className="help" style={{ color: 'var(--sold)' }}>{errors.phone}</span>}
                    </div>
                  </div>

                  <div className="row">
                    <div className="field">
                      <label htmlFor="mail">Correo electrónico</label>
                      <input
                        id="mail"
                        type="email"
                        inputMode="email"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        autoComplete="email"
                        placeholder="nombre@correo.com"
                        value={form.email}
                        onChange={(e) => {
                          setForm({ ...form, email: e.target.value });
                          if (errors.email || errors.confirmEmail) {
                            setErrors((prev) => ({ ...prev, email: undefined, confirmEmail: undefined }));
                          }
                        }}
                      />
                      {errors.email && <span className="help" style={{ color: 'var(--sold)' }}>{errors.email}</span>}
                    </div>

                    <div className="field">
                      <label htmlFor="mail2">Confirmar correo</label>
                      <input
                        id="mail2"
                        type="email"
                        inputMode="email"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        autoComplete="email"
                        placeholder="nombre@correo.com"
                        value={form.confirmEmail}
                        onChange={(e) => {
                          setForm({ ...form, confirmEmail: e.target.value });
                          if (errors.confirmEmail) setErrors((prev) => ({ ...prev, confirmEmail: undefined }));
                        }}
                      />
                      <span className="help">El QR llega a esta dirección.</span>
                      {errors.confirmEmail && <span className="help" style={{ color: 'var(--sold)' }}>{errors.confirmEmail}</span>}
                    </div>
                  </div>

                  <div className="field">
                    <label>Idioma de las notificaciones</label>
                    <div className="seg">
                      <button
                        type="button"
                        aria-pressed={form.locale === 'es'}
                        onClick={() => setForm({ ...form, locale: 'es' })}
                      >
                        Español
                      </button>
                      <button
                        type="button"
                        aria-pressed={form.locale === 'en'}
                        onClick={() => setForm({ ...form, locale: 'en' })}
                      >
                        English
                      </button>
                    </div>
                  </div>
                </div>

                {/* Quick Search Buyer & Resend / Download QR */}
                <div className="fieldset" style={{ background: '#FAF8F5' }}>
                  <h4 style={{ marginBottom: '12px' }}>Buscar un comprador existente</h4>
                  
                  <div className="search" style={{ maxWidth: 'none' }}>
                    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
                    <input
                      placeholder="Nombre o correo del comprador..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>

                  {/* Autocomplete dropdown */}
                  {showDropdown && searchResults.length > 0 && (
                    <div style={{ marginTop: '8px', background: '#fff', border: '1px solid var(--line)', borderRadius: 'var(--r-control)', maxHeight: '200px', overflowY: 'auto' }}>
                      {searchResults.map((result) => (
                        <button
                          key={result.orderId}
                          type="button"
                          onClick={() => {
                            setSelectedUser(result);
                            setShowDropdown(false);
                            setSearchTerm('');
                            setResendStatus(null);
                          }}
                          style={{ display: 'block', width: '100%', padding: '10px 14px', textAlign: 'left', borderBottom: '1px solid var(--line-soft)', cursor: 'pointer' }}
                        >
                          <div style={{ fontWeight: '500' }}>{result.buyerName}</div>
                          <div style={{ fontSize: '12px', color: 'var(--ink-2)' }}>
                            {result.buyerEmail} · {result.ticketName} {result.ticketNumber ? `#${result.ticketNumber}` : ''}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Selected User Details Card */}
                  {selectedUser && (
                    <div style={{ marginTop: '16px', padding: '14px', background: '#fff', border: '1px solid var(--line)', borderRadius: 'var(--r-control)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <b>{selectedUser.buyerName}</b>
                        <button
                          type="button"
                          onClick={() => setSelectedUser(null)}
                          style={{ marginLeft: 'auto', fontSize: '12px', color: 'var(--sold)', cursor: 'pointer' }}
                        >
                          Limpiar
                        </button>
                      </div>
                      <div className="kv"><span>Correo</span><b>{selectedUser.buyerEmail}</b></div>
                      <div className="kv"><span>Entrada</span><b>{selectedUser.ticketName} {selectedUser.ticketNumber ? `#${selectedUser.ticketNumber}` : ''}</b></div>
                      <div className="kv"><span>Orden</span><b>{selectedUser.orderId}</b></div>
                      
                      {resendStatus && (
                        <div style={{ marginTop: '8px', fontSize: '12px', color: resendStatus.type === 'success' ? 'var(--ok)' : 'var(--sold)' }}>
                          {resendStatus.message}
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ flex: 1 }}
                          disabled={resending}
                          onClick={() => handleResendQR(selectedUser.orderId)}
                        >
                          {resending ? 'Reenviando...' : 'Reenviar QR'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-bronze"
                          style={{ flex: 1 }}
                          onClick={() => downloadQRImage(selectedUser.orderId, selectedUser.buyerName, selectedUser.ticketName)}
                        >
                          Descargar QR PNG
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {(submitError || Object.values(errors).some(Boolean)) && (
                  <div
                    role="alert"
                    style={{
                      margin: '14px 20px 0',
                      padding: '12px 14px',
                      background: '#F8E7E2',
                      border: '1px solid #E5B7AC',
                      borderRadius: 'var(--r-control)',
                      color: 'var(--sold)',
                      fontSize: '12.5px',
                      lineHeight: 1.45,
                    }}
                  >
                    <strong>No se pudo generar el QR:</strong>{' '}
                    {submitError || Object.values(errors).filter(Boolean).join(' ')}
                  </div>
                )}

                <div style={{ padding: '16px 20px' }}>
                  <button type="submit" className="btn btn-primary btn-lg" disabled={loadingSale}>
                    {loadingSale
                      ? 'Procesando...'
                      : isGuestTicket
                      ? 'Registrar Invitado y Generar QR'
                      : saleIsAbono
                      ? 'Confirmar Venta con Abono y Generar QR'
                      : 'Confirmar Venta y Generar QR'}
                  </button>
                </div>
              </form>

              {/* Sticky Summary Card */}
              <div className="card summary">
                <div className="card-head"><h3>Resumen de la venta</h3></div>
                <div className="card-body">
                  <div className="line">
                    <span>{selectedTicket?.name || 'Selecciona ticket'} {isIndividual ? `× ${quantity}` : ''}</span>
                    <b>${totalPrice.toLocaleString('es-CO')}</b>
                  </div>
                  <div className="line">
                    <span>Etapa</span>
                    <b>{stages.find(s => s.id === selectedStageId)?.name || 'Vigente'}</b>
                  </div>
                  <div className="line">
                    <span>Zona</span>
                    <b>{selectedTicket?.zone ? selectedTicket.zone.toUpperCase() : 'General'}</b>
                  </div>
                  {saleIsAbono && !isGuestTicket && (() => {
                    const cleanAbonoNum = Number(String(saleAbonoAmount).replace(/\D/g, '')) || 0;
                    const rem = Math.max(0, totalPrice - cleanAbonoNum);
                    return (
                      <>
                        <div className="line" style={{ color: 'var(--ok)' }}>
                          <span>Abono recibido hoy</span>
                          <b>${cleanAbonoNum.toLocaleString('es-CO')}</b>
                        </div>
                        <div className="line" style={{ color: '#B07D1E' }}>
                          <span>Saldo pendiente</span>
                          <b>${rem.toLocaleString('es-CO')}</b>
                        </div>
                      </>
                    );
                  })()}
                  <div className="total">
                    <span>{isGuestTicket ? 'Total (Sin costo)' : saleIsAbono ? 'Valor total mesa/entrada' : 'Total a cobrar'}</span>
                    <b>{isGuestTicket ? '$0 COP (CORTESÍA)' : `$${totalPrice.toLocaleString('es-CO')}`}</b>
                  </div>
                  
                  <div className="note">
                    {isGuestTicket ? (
                      `Boleta de cortesía para invitados del evento. No afecta las métricas de ingresos comerciales y se contabiliza en el apartado de invitados y aforo.`
                    ) : selectedTicket?.stock !== undefined ? (
                      `Quedan ${(selectedTicket as any).remaining ?? selectedTicket.stock} boletas disponibles. Al confirmar se descuenta del inventario.`
                    ) : (
                      `Al confirmar se registra la venta de la mesa #${selectedTicket?.number || ''} y se reserva el aforo.`
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ---------- 3. MAPA DE MESAS VIEW ---------- */}
          <div className={`view ${activeView === 'mapa' ? 'is-active' : ''}`} id="v-mapa">
            <header className="topbar" style={{ margin: '-24px -28px 24px' }}>
              <div>
                <h2>Mapa de mesas</h2>
                <div className="sub">Toca una mesa para bloquearla (con o sin abono), liberarla o vender en el momento</div>
              </div>
              <div className="actions">
                <button type="button" className="btn btn-ghost" onClick={() => setActiveView('abonos')}>
                  Ver Abonos y Saldos
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => fetchResumenData()}>Actualizar mapa</button>
              </div>
            </header>

            <div className="map-shell" style={{ maxWidth: '1600px', margin: '0 auto' }}>
              <AdminEventMap
                onSelectTicketForSale={(ticketId, prefillAbono) => {
                  setSelectedTicketId(ticketId);
                  if (prefillAbono && prefillAbono.hasAbono) {
                    setSaleIsAbono(true);
                    setSaleAbonoAmount(String(prefillAbono.abonoAmount || ''));
                    setSaleAbonoNote(prefillAbono.note || 'Abono previo desde bloqueo de mesa');
                    if (prefillAbono.clientName && !form.name) {
                      setForm((prev) => ({ ...prev, name: prefillAbono.clientName || prev.name }));
                    }
                  }
                  setActiveView('venta');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onViewPurchase={(orderId) => {
                  setPurchasedSearch(orderId);
                  setActiveView('compras');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onRefreshStats={() => {
                  fetchResumenData();
                  fetchPurchasedTickets();
                  fetchAbonosData(selectedEditionFilter);
                }}
              />
            </div>
          </div>

          {/* ---------- 4. COMPRAS VIEW ---------- */}
          <div className={`view ${activeView === 'compras' ? 'is-active' : ''}`} id="v-compras">
            <header className="topbar" style={{ margin: '-24px -28px 24px' }}>
              <div>
                <h2>Compras</h2>
                <div className="sub">
                  {purchasedTotal} ventas aprobadas · {pendingOrdersList.length} orden(es) en estado pendiente
                </div>
              </div>
              <div className="actions">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setActiveView('abonos')}
                >
                  Ir a Listado de Abonos
                </button>
                <button
                  type="button"
                  className="btn btn-bronze"
                  disabled={syncingAllWompi}
                  onClick={handleSyncAllWompiOrders}
                  title="Consultar directamente en Wompi todas las órdenes pendientes recientes"
                >
                  {syncingAllWompi ? 'Sincronizando con Wompi...' : 'Sincronizar Pagos Wompi'}
                </button>
                <button type="button" className="btn btn-ghost" onClick={downloadMetricsPDF}>Exportar PDF</button>
              </div>
            </header>

            {reconcileFeedback && (
              <div
                style={{
                  marginBottom: '18px',
                  padding: '12px 16px',
                  borderRadius: 'var(--r-control)',
                  fontSize: '13px',
                  fontWeight: 500,
                  background:
                    reconcileFeedback.type === 'success'
                      ? 'var(--ok-soft)'
                      : reconcileFeedback.type === 'error'
                      ? 'var(--sold-soft)'
                      : 'var(--warn-soft)',
                  color:
                    reconcileFeedback.type === 'success'
                      ? 'var(--ok)'
                      : reconcileFeedback.type === 'error'
                      ? 'var(--sold)'
                      : 'var(--warn)',
                  border: '1px solid var(--line)',
                }}
              >
                {reconcileFeedback.message}
              </div>
            )}

            <div className="card">
              <div className="filters">
                <div className="search">
                  <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
                  <input
                    placeholder="Buscar por cliente, correo, orden o ticket..."
                    value={purchasedSearch}
                    onChange={(e) => {
                      setPurchasedSearch(e.target.value);
                      setPurchasedPage(1);
                    }}
                  />
                </div>

                {/* Edition Filter */}
                <select
                  value={selectedEditionFilter}
                  onChange={(e) => {
                    setSelectedEditionFilter(e.target.value);
                    setPurchasedPage(1);
                  }}
                >
                  <option value="all">Todas las ediciones</option>
                  {editions.map((ed) => (
                    <option key={ed.slug} value={ed.slug}>
                      {ed.name} {ed.is_active ? '★' : ''}
                    </option>
                  ))}
                </select>

                {/* Zone Filter */}
                <select
                  value={selectedZone}
                  onChange={(e) => {
                    setSelectedZone(e.target.value);
                    setPurchasedPage(1);
                  }}
                >
                  <option value="all">Todas las zonas</option>
                  {purchasedZones.map((z) => (
                    <option key={z} value={z}>{z.toUpperCase()}</option>
                  ))}
                </select>

                {/* Type Filter */}
                <select
                  value={purchasedTypeFilter}
                  onChange={(e) => {
                    const newType = e.target.value as 'all' | 'paid' | 'guests' | 'abonos' | 'pending';
                    setPurchasedTypeFilter(newType);
                    setPurchasedPage(1);
                  }}
                >
                  <option value="all">Todas las entradas (Aprobadas)</option>
                  <option value="paid">Solo compras pagadas</option>
                  <option value="abonos">Ventas con Abono</option>
                  <option value="guests">Solo invitados (Cortesía)</option>
                  <option value="pending">Órdenes pendientes ({pendingOrdersList.length})</option>
                </select>

                {/* Limit Selector */}
                <select
                  style={{ marginLeft: 'auto' }}
                  value={purchasedLimit}
                  onChange={(e) => {
                    setPurchasedLimit(Number(e.target.value));
                    setPurchasedPage(1);
                  }}
                >
                  <option value={10}>10 por página</option>
                  <option value={25}>25 por página</option>
                  <option value={50}>50 por página</option>
                </select>
              </div>

              {purchasedError && (
                <div style={{ padding: '12px 20px', color: 'var(--sold)', fontSize: '13px' }}>
                  {purchasedError}
                </div>
              )}

              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Comprador</th>
                      <th>Entrada</th>
                      <th style={{ textAlign: 'center' }}>
                        {purchasedTypeFilter === 'pending' ? 'Método' : 'Ingresos'}
                      </th>
                      <th>Zona</th>
                      <th>Edición</th>
                      <th>Estado</th>
                      <th style={{ textAlign: 'right' }}>Valor / Abono</th>
                      <th style={{ textAlign: 'center' }}>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {purchasedTypeFilter === 'pending' ? (
                      pendingOrdersLoading ? (
                        <tr>
                          <td colSpan={8} style={{ textAlign: 'center', padding: '30px' }}>
                            Cargando órdenes pendientes...
                          </td>
                        </tr>
                      ) : pendingOrdersList.length === 0 ? (
                        <tr>
                          <td colSpan={8} style={{ textAlign: 'center', padding: '30px' }}>
                            No hay órdenes pendientes para los filtros seleccionados.
                          </td>
                        </tr>
                      ) : (
                        pendingOrdersList
                          .slice((purchasedPage - 1) * purchasedLimit, purchasedPage * purchasedLimit)
                          .map((ord) => {
                            const isWorking = reconcilingOrderId === ord.orderId;
                            const methodLabel =
                              !ord.paymentMethod || ord.paymentMethod === 'manual'
                                ? 'MANUAL'
                                : String(ord.paymentMethod).toUpperCase();

                            return (
                              <tr key={ord.orderId}>
                                <td>
                                  <div className="who">
                                    <b>{ord.buyerName}</b>
                                    <span>{ord.buyerEmail} · {ord.buyerPhone}</span>
                                    <span className="ord">{ord.orderId}</span>
                                  </div>
                                </td>
                                <td>
                                  {ord.ticketName} {ord.ticketNumber ? `#${ord.ticketNumber}` : ''} (×{ord.quantity})
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                  <span className="pill pill-muted">{methodLabel}</span>
                                </td>
                                <td>
                                  <span className="pill pill-muted">
                                    {ord.zone ? String(ord.zone).toUpperCase() : 'GENERAL'}
                                  </span>
                                </td>
                                <td>
                                  <span className={`pill ${ord.editionSlug === 'entre-soles' ? 'pill-bronze' : 'pill-muted'}`}>
                                    {ord.editionName || ord.editionSlug}
                                  </span>
                                </td>
                                <td>
                                  <span className="pill pill-warn">Pendiente</span>
                                </td>
                                <td className="amt">
                                  ${Number(ord.totalPrice || 0).toLocaleString('es-CO')}
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                  <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                    <button
                                      type="button"
                                      className="btn btn-primary"
                                      style={{ padding: '6px 11px', fontSize: '12px' }}
                                      disabled={isWorking}
                                      onClick={() => handleForceApproveOrder(ord.orderId, ord.buyerName)}
                                      title="Aprobar compra (manual o pasarela), registrar en sistema de guardias y enviar QR al correo"
                                    >
                                      {isWorking ? 'Procesando...' : 'Aprobar y Enviar QR'}
                                    </button>
                                    {ord.paymentMethod === 'wompi' && (
                                      <button
                                        type="button"
                                        className="rowact"
                                        disabled={isWorking}
                                        onClick={() => handleVerifyOrderWithWompi(ord.orderId)}
                                        title="Consultar estado en Wompi"
                                      >
                                        Verificar Wompi
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      className="rowact"
                                      title="Reenviar correo con QR"
                                      onClick={() => handleResendQR(ord.orderId)}
                                    >
                                      Reenviar QR
                                    </button>
                                    <button
                                      type="button"
                                      className="rowact"
                                      title="Descargar imagen QR PNG"
                                      onClick={() => downloadQRImage(ord.orderId, ord.buyerName, ord.ticketName)}
                                    >
                                      Descargar QR
                                    </button>
                                    <button
                                      type="button"
                                      className="rowact"
                                      style={{ color: 'var(--sold)' }}
                                      title="Eliminar orden y restaurar stock"
                                      onClick={() =>
                                        handleDeletePurchase({
                                          orderId: ord.orderId,
                                          ticketId: ord.ticketId,
                                          ticketName: ord.ticketName,
                                          ticketNumber: ord.ticketNumber,
                                          buyerName: ord.buyerName,
                                        })
                                      }
                                    >
                                      Eliminar
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                      )
                    ) : purchasedLoading ? (
                      <tr>
                        <td colSpan={8} style={{ textAlign: 'center', padding: '30px' }}>
                          Cargando registro de ventas...
                        </td>
                      </tr>
                    ) : purchasedList.length === 0 ? (
                      <tr>
                        <td colSpan={8} style={{ textAlign: 'center', padding: '30px' }}>
                          No se encontraron ventas registradas.
                        </td>
                      </tr>
                    ) : (
                      purchasedList.map((item) => {
                        const usedAccesses = Math.max(0, (item.totalAccesos || 0) - (item.accesosRestantes || 0));
                        const totalAcc = item.totalAccesos || 0;
                        const isComplete = totalAcc > 0 && item.accesosRestantes === 0;
                        const isPartial = usedAccesses > 0 && !isComplete;
                        const isCourtesy =
                          item.ticketPrice === 0 ||
                          item.ticketId === 'invitado_anytime' ||
                          (item.ticketName && item.ticketName.toLowerCase().includes('invitado'));

                        return (
                        <tr key={item.orderId + item.ticketId}>
                          <td>
                            <div className="who">
                              <b>{item.buyerName}</b>
                              <span>{item.buyerEmail} · {item.buyerPhone}</span>
                              <span className="ord">
                                {item.orderId}{' '}
                                {item.isManualSale ? (
                                  <span className="pill pill-muted" style={{ fontSize: '10px', padding: '1px 6px', marginLeft: '4px' }}>
                                    MANUAL ADMIN
                                  </span>
                                ) : (
                                  <span className="pill pill-muted" style={{ fontSize: '10px', padding: '1px 6px', marginLeft: '4px' }}>
                                    WEB PASARELA
                                  </span>
                                )}
                                {item.hasPromoter && (
                                  <span
                                    className="pill pill-bronze"
                                    style={{ fontSize: '10px', padding: '1px 6px', marginLeft: '4px', fontWeight: 600 }}
                                  >
                                    Promotor: {item.promoterName}
                                  </span>
                                )}
                              </span>
                            </div>
                          </td>
                          <td>
                            {item.ticketName} {item.ticketNumber ? `#${item.ticketNumber}` : ''}
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <span 
                              className={`pill ${isComplete ? 'pill-ok' : isPartial ? 'pill-warn' : 'pill-muted'}`}
                              style={{ fontWeight: 600, fontSize: '12px' }}
                            >
                              {usedAccesses} / {totalAcc}
                            </span>
                          </td>
                          <td>
                            <span className="pill pill-muted">{item.zone ? item.zone.toUpperCase() : 'GENERAL'}</span>
                          </td>
                          <td>
                            <span className={`pill ${item.editionSlug === 'entre-soles' ? 'pill-bronze' : 'pill-muted'}`}>
                              {item.editionName || item.editionSlug}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-start' }}>
                              {item.accesosRestantes < item.totalAccesos ? (
                                <span className="pill pill-ok">Check-in hecho</span>
                              ) : (
                                <span className="pill pill-warn">Sin check-in</span>
                              )}
                              {item.isAbono && !item.isFullyPaid && (
                                <span className="pill pill-warn" style={{ background: '#FAF0D8', color: '#8A5A00', fontWeight: 600 }}>
                                  Con Abono (Falta saldo)
                                </span>
                              )}
                              {item.isAbono && item.isFullyPaid && (
                                <span className="pill pill-ok">
                                  Abono liquidado 100%
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="amt">
                            {isCourtesy ? (
                              <span className="pill pill-bronze" style={{ fontSize: '11px', display: 'inline-block' }}>Gratis / Invitado</span>
                            ) : item.isAbono ? (
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px' }}>
                                <span>Total: ${(Number(item.totalPrice || item.ticketPrice) || 0).toLocaleString('es-CO')}</span>
                                <span style={{ fontSize: '11.5px', color: 'var(--ok)', fontWeight: 600 }}>
                                  Abonado: ${(Number(item.amountPaid) || 0).toLocaleString('es-CO')}
                                </span>
                                {item.remainingBalance > 0 && (
                                  <span style={{ fontSize: '11.5px', color: '#B07D1E', fontWeight: 700 }}>
                                    Debe: ${(Number(item.remainingBalance) || 0).toLocaleString('es-CO')}
                                  </span>
                                )}
                              </div>
                            ) : (
                              `$${(Number(item.ticketPrice) || 0).toLocaleString('es-CO')}`
                            )}
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', flexWrap: 'wrap' }}>
                              {/* SOLO las ventas manuales de admin pueden editarse como abono; las de pasarela web no */}
                              {item.isManualSale && !isCourtesy && (
                                <button
                                  type="button"
                                  className="rowact"
                                  style={{
                                    borderColor: item.isAbono && !item.isFullyPaid ? '#D9B45F' : undefined,
                                    background: item.isAbono && !item.isFullyPaid ? '#FAF0D8' : undefined,
                                    color: item.isAbono && !item.isFullyPaid ? '#6E5623' : undefined,
                                    fontWeight: 600,
                                  }}
                                  title="Editar abono o marcar que fue pagada con abono / liquidar saldo"
                                  onClick={() => openEditAbonoModal(item)}
                                >
                                  {item.isAbono ? 'Editar Abono' : 'Pasar a Abono'}
                                </button>
                              )}
                              <button
                                type="button"
                                className="rowact"
                                title="Reenviar correo con QR"
                                onClick={() => handleResendQR(item.orderId)}
                              >
                                Reenviar QR
                              </button>
                              <button
                                type="button"
                                className="rowact"
                                title="Descargar imagen QR PNG"
                                onClick={() => downloadQRImage(item.orderId, item.buyerName, item.ticketName)}
                              >
                                Descargar QR
                              </button>
                              <button
                                type="button"
                                className="rowact"
                                style={{ color: 'var(--sold)' }}
                                title="Eliminar compra y restaurar stock"
                                onClick={() => handleDeletePurchase(item)}
                              >
                                Eliminar
                              </button>
                            </div>
                          </td>
                        </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Bar */}
              {(() => {
                const activeTotal = purchasedTypeFilter === 'pending' ? pendingOrdersList.length : purchasedTotal;
                const activeTotalPages =
                  purchasedTypeFilter === 'pending'
                    ? Math.max(1, Math.ceil(pendingOrdersList.length / purchasedLimit))
                    : purchasedTotalPages;

                return (
                  <div className="tfoot">
                    <span>
                      {activeTotal > 0
                        ? `${(purchasedPage - 1) * purchasedLimit + 1} a ${Math.min(purchasedPage * purchasedLimit, activeTotal)} de ${activeTotal} ${purchasedTypeFilter === 'pending' ? 'órdenes pendientes' : 'ventas'}`
                        : purchasedTypeFilter === 'pending'
                        ? '0 órdenes pendientes'
                        : '0 ventas'}
                    </span>
                    {activeTotalPages > 1 && (
                      <div className="pager">
                        <button
                          type="button"
                          disabled={purchasedPage <= 1}
                          onClick={() => setPurchasedPage(p => Math.max(1, p - 1))}
                        >
                          Anterior
                        </button>

                        {Array.from({ length: activeTotalPages }, (_, i) => i + 1)
                          .filter(p => p === 1 || p === activeTotalPages || Math.abs(p - purchasedPage) <= 1)
                          .map(p => (
                            <button
                              key={p}
                              type="button"
                              aria-current={p === purchasedPage ? 'true' : undefined}
                              onClick={() => setPurchasedPage(p)}
                            >
                              {p}
                            </button>
                          ))}

                        <button
                          type="button"
                          disabled={purchasedPage >= activeTotalPages}
                          onClick={() => setPurchasedPage(p => Math.min(activeTotalPages, p + 1))}
                        >
                          Siguiente
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>

          {/* ---------- 5. PRE-REGISTROS VIEW ---------- */}
          <div className={`view ${activeView === 'preregistro' ? 'is-active' : ''}`} id="v-preregistro">
            <header className="topbar" style={{ margin: '-24px -28px 24px' }}>
              <div>
                <h2>Pre-registros</h2>
                <div className="sub">{preRegisterTotal} personas interesadas registradas en la web · actualización en vivo</div>
              </div>
              <div className="actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ background: 'var(--olive-700)', color: '#fff' }}
                  onClick={() => {
                    setShowAddPreRegisterModal(true);
                    setPreRegisterModalMessage(null);
                  }}
                >
                  + Agregar Pre-registro
                </button>
                <button type="button" className="btn btn-ghost" onClick={exportPreRegisterCSV}>Exportar CSV</button>
              </div>
            </header>

            <div className="card">
              <div className="filters">
                <div className="search">
                  <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
                  <input
                    placeholder="Buscar por nombre, correo o teléfono..."
                    value={preRegisterSearch}
                    onChange={(e) => {
                      setPreRegisterSearch(e.target.value);
                      setPreRegisterPage(1);
                    }}
                  />
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  style={{
                    padding: '8px 14px',
                    fontSize: '13px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: 'var(--olive-700)',
                    color: '#fff',
                    borderRadius: 'var(--r-control)',
                    fontWeight: 500,
                  }}
                  onClick={() => {
                    setShowAddPreRegisterModal(true);
                    setPreRegisterModalMessage(null);
                  }}
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  Agregar Pre-registro
                </button>

                {/* Limit Selector */}
                <select
                  style={{ marginLeft: 'auto' }}
                  value={preRegisterLimit}
                  onChange={(e) => {
                    setPreRegisterLimit(Number(e.target.value));
                    setPreRegisterPage(1);
                  }}
                >
                  <option value={10}>10 por página</option>
                  <option value={25}>25 por página</option>
                  <option value={50}>50 por página</option>
                  <option value={100}>100 por página</option>
                </select>

                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ padding: '8px 12px' }}
                  onClick={() => fetchPreRegisterData(preRegisterPage, preRegisterSearch, preRegisterLimit)}
                  title="Actualizar lista"
                >
                  {preRegisterLoading ? 'Cargando...' : 'Actualizar'}
                </button>
              </div>

              {preRegisterError && (
                <div style={{ padding: '12px 20px', color: 'var(--sold)', fontSize: '13px' }}>
                  {preRegisterError}
                </div>
              )}

              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Interesado</th>
                      <th>Correo Electrónico</th>
                      <th>Teléfono</th>
                      <th>Fecha de Registro</th>
                      <th>Estado</th>
                      <th style={{ textAlign: 'center' }}>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preRegisterLoading && preRegisterList.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: '30px' }}>
                          Cargando lista de pre-registros...
                        </td>
                      </tr>
                    ) : preRegisterList.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: '30px' }}>
                          No se encontraron personas interesadas registradas.
                        </td>
                      </tr>
                    ) : (
                      preRegisterList.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <div className="who">
                              <b>{item.nombre_completo}</b>
                              <span className="ord">ID #{item.id}</span>
                            </div>
                          </td>
                          <td>
                            <span style={{ color: 'var(--ink-2)' }}>{item.email}</span>
                          </td>
                          <td>
                            <span style={{ color: 'var(--ink-2)' }}>{item.telefono}</span>
                          </td>
                          <td>
                            <span className="num" style={{ fontSize: '12px', color: 'var(--ink-3)' }}>
                              {new Date(item.created_at).toLocaleString('es-CO', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </td>
                          <td>
                            <span className="pill pill-bronze">Interesado</span>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                              <button
                                type="button"
                                className="rowact"
                                title="Pre-llenar datos en Registrar Venta"
                                onClick={() => handleConvertPreRegisterToSale(item)}
                              >
                                Registrar Venta
                              </button>
                              <a
                                href={`https://wa.me/${(item.telefono || '').replace(/\D/g, '')}?text=${encodeURIComponent(`¡Hola ${item.nombre_completo}! Gracias por tu interés en Boho Sunday.`)}`}
                                target="_blank"
                                rel="noreferrer"
                                className="rowact"
                                style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
                                title="Enviar mensaje por WhatsApp"
                              >
                                WhatsApp
                              </a>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Bar */}
              <div className="tfoot">
                <span>
                  {preRegisterTotal > 0
                    ? `${(preRegisterPage - 1) * preRegisterLimit + 1} a ${Math.min(preRegisterPage * preRegisterLimit, preRegisterTotal)} de ${preRegisterTotal} interesadas`
                    : '0 pre-registros'}
                </span>
                {preRegisterTotalPages > 1 && (
                  <div className="pager">
                    <button
                      type="button"
                      disabled={preRegisterPage <= 1}
                      onClick={() => setPreRegisterPage(p => Math.max(1, p - 1))}
                    >
                      Anterior
                    </button>

                    {Array.from({ length: preRegisterTotalPages }, (_, i) => i + 1)
                      .filter(p => p === 1 || p === preRegisterTotalPages || Math.abs(p - preRegisterPage) <= 1)
                      .map(p => (
                        <button
                          key={p}
                          type="button"
                          aria-current={p === preRegisterPage ? 'true' : undefined}
                          onClick={() => setPreRegisterPage(p)}
                        >
                          {p}
                        </button>
                      ))}

                    <button
                      type="button"
                      disabled={preRegisterPage >= preRegisterTotalPages}
                      onClick={() => setPreRegisterPage(p => Math.min(preRegisterTotalPages, p + 1))}
                    >
                      Siguiente
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ---------- 6. ETAPAS Y PRECIOS VIEW ---------- */}
          <div className={`view ${activeView === 'etapas' ? 'is-active' : ''}`} id="v-etapas">
            <header className="topbar" style={{ margin: '-24px -28px 24px' }}>
              <div>
                <h2>Activador de Etapas y Precios</h2>
                <div className="sub">
                  Selecciona la etapa activa en vivo o pre-configura los precios para las siguientes etapas.
                </div>
              </div>
              <div className="actions">
                <button type="button" className="btn btn-ghost" onClick={fetchStagesData}>
                  Actualizar lista
                </button>
              </div>
            </header>

            <div className="stack">
              {/* Active Stage Card Banner */}
              {stagesList.find(s => s.id === activeStageId) && (
                <div
                  style={{
                    background: 'linear-gradient(135deg, #454A34 0%, #333726 100%)',
                    color: '#FFFFFF',
                    padding: '24px',
                    borderRadius: 'var(--r-surface)',
                    border: '1px solid #333726',
                    boxShadow: 'var(--shadow)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
                    <div>
                      <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8FC28A', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span className="dot" style={{ background: '#8FC28A' }} /> ETAPA ACTIVA ACTUALMENTE
                      </div>
                      <h3 style={{ fontFamily: 'Fraunces, Georgia, serif', fontSize: '28px', margin: '6px 0 2px', color: '#FFFFFF' }}>
                        {stagesList.find(s => s.id === activeStageId)?.name}
                      </h3>
                      <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#EFEADC', opacity: 0.9 }}>
                        Esta etapa controla los precios activos en la Web y en la App móvil.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-bronze"
                      style={{ padding: '10px 18px', fontSize: '13.5px', fontWeight: 600 }}
                      onClick={() => openStagePriceEditor(stagesList.find(s => s.id === activeStageId))}
                    >
                      Editar precios activos
                    </button>
                  </div>
                </div>
              )}

              {/* All Stages Grid */}
              <div className="card">
                <div className="card-head">
                  <div>
                    <h3>Etapas del Evento</h3>
                    <p>Puedes activar una etapa en 1 clic o pre-configurar sus precios con anticipación.</p>
                  </div>
                </div>

                <div className="card-body" style={{ padding: 0 }}>
                  {stagesLoading ? (
                    <div style={{ padding: '30px', textAlign: 'center', color: 'var(--ink-2)' }}>
                      Cargando etapas...
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px', padding: '20px' }}>
                      {stagesList.map((stg) => {
                        const isActive = stg.id === activeStageId;
                        const prices = stg.prices || {};

                        return (
                          <div
                            key={stg.id}
                            style={{
                              border: isActive ? '2px solid var(--bronze)' : '1px solid var(--line)',
                              borderRadius: 'var(--r-surface)',
                              background: isActive ? 'var(--bronze-soft)' : '#FFF',
                              padding: '20px',
                              display: 'flex',
                              flexDirection: 'column',
                              justifyContent: 'space-between',
                            }}
                          >
                            <div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                <h4 style={{ fontFamily: 'Fraunces, serif', fontSize: '20px', margin: 0, color: 'var(--ink)' }}>
                                  {stg.name}
                                </h4>
                                {isActive ? (
                                  <span style={{ background: '#8FC28A', color: '#233821', fontWeight: 600, fontSize: '11px', padding: '4px 10px', borderRadius: '99px' }}>
                                    ✓ ACTIVA
                                  </span>
                                ) : (
                                  <span style={{ background: 'var(--cream-deep)', color: 'var(--ink-2)', fontSize: '11px', padding: '4px 10px', borderRadius: '99px' }}>
                                    INACTIVA
                                  </span>
                                )}
                              </div>

                              <div style={{ fontSize: '12px', color: 'var(--ink-2)', marginBottom: '14px' }}>
                                {(() => {
                                  const enabledInd: string[] = Array.isArray(prices.enabled_individual)
                                    ? prices.enabled_individual.map((id: any) => String(id).toLowerCase())
                                    : ['early', 'anytime'];
                                  const isStgBelievers = Boolean(
                                    (stg.id && String(stg.id).toLowerCase().includes('believer')) ||
                                    (stg.name && String(stg.name).toLowerCase().includes('believer')) ||
                                    (stg.slug && String(stg.slug).toLowerCase().includes('believer'))
                                  );
                                  const enabledZones: string[] = Array.isArray(prices.enabled_special_zones)
                                    ? prices.enabled_special_zones.map((z: any) => String(z).toLowerCase())
                                    : (isStgBelievers ? [] : ['vip', 'candela']);
                                  return (
                                    <div style={{ marginBottom: '10px' }}>
                                      <strong>Boletería individual habilitada:</strong>
                                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '5px', marginBottom: '8px' }}>
                                        {(['early', 'anytime', 'general'] as const).map((indKey) => {
                                          const isIndOn = enabledInd.includes(indKey);
                                          const label = indKey === 'early' ? 'Early' : indKey === 'anytime' ? 'Anytime' : 'General';
                                          return (
                                            <span
                                              key={indKey}
                                              style={{
                                                fontSize: '11px',
                                                fontWeight: 600,
                                                padding: '2px 8px',
                                                borderRadius: '99px',
                                                background: isIndOn ? '#E6F2E5' : 'var(--cream-deep)',
                                                color: isIndOn ? '#233821' : 'var(--ink-3)',
                                                textDecoration: isIndOn ? 'none' : 'line-through',
                                              }}
                                            >
                                              {isIndOn ? '✓ ' : '✕ '}
                                              {label} (${Number(prices[indKey] || 0).toLocaleString('es-CO')})
                                            </span>
                                          );
                                        })}
                                      </div>
                                      <strong>Zonas sujetas a disponibilidad (manual):</strong>
                                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '5px' }}>
                                        {([
                                          { key: 'vip', label: 'Camas VIP' },
                                          { key: 'candela', label: 'Mesas Candela' },
                                        ] as const).map(({ key: zKey, label: zLabel }) => {
                                          const isZoneOn = enabledZones.includes(zKey);
                                          return (
                                            <span
                                              key={zKey}
                                              style={{
                                                fontSize: '11px',
                                                fontWeight: 600,
                                                padding: '2px 8px',
                                                borderRadius: '99px',
                                                background: isZoneOn ? '#E6F2E5' : 'var(--cream-deep)',
                                                color: isZoneOn ? '#233821' : 'var(--ink-3)',
                                                textDecoration: isZoneOn ? 'none' : 'line-through',
                                              }}
                                            >
                                              {isZoneOn ? '✓ ' : '✕ '}
                                              {zLabel}
                                            </span>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  );
                                })()}
                                <strong>Precios configurados:</strong>
                                <ul style={{ margin: '6px 0 0', paddingLeft: '18px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                                  <li>Early: ${Number(prices.early || 0).toLocaleString('es-CO')}</li>
                                  <li>Anytime: ${Number(prices.anytime || 0).toLocaleString('es-CO')}</li>
                                  <li>General: ${Number(prices.general || 0).toLocaleString('es-CO')}</li>
                                  <li>Oasis: ${Number(prices.oasis || 0).toLocaleString('es-CO')}</li>
                                  <li>Bohemian: ${Number(prices.bohemian || 0).toLocaleString('es-CO')}</li>
                                  <li>Primitivo: ${Number(prices.primitivo || 0).toLocaleString('es-CO')}</li>
                                  <li>VIP 01: ${Number(prices['vip-1'] ?? prices.vip_1 ?? prices.vip ?? 0).toLocaleString('es-CO')}</li>
                                  <li>VIP 02: ${Number(prices['vip-2'] ?? prices.vip_2 ?? prices.vip ?? 0).toLocaleString('es-CO')}</li>
                                  <li>VIP 03: ${Number(prices['vip-3'] ?? prices.vip_3 ?? prices.vip ?? 0).toLocaleString('es-CO')}</li>
                                  <li>VIP 04: ${Number(prices['vip-4'] ?? prices.vip_4 ?? prices.vip ?? 0).toLocaleString('es-CO')}</li>
                                  <li>Candela: ${Number(prices.candela || 0).toLocaleString('es-CO')}</li>
                                  <li>Backstage: ${Number(prices.backstage || 0).toLocaleString('es-CO')}</li>
                                </ul>
                              </div>
                            </div>

                            <div style={{ display: 'flex', gap: '8px', marginTop: '16px', paddingTop: '14px', borderTop: '1px solid var(--line-soft)' }}>
                              <button
                                type="button"
                                className="btn btn-ghost"
                                style={{ flex: 1, justifyContent: 'center' }}
                                onClick={() => openStagePriceEditor(stg)}
                              >
                                Pre-configurar precios
                              </button>
                              {!isActive && (
                                <button
                                  type="button"
                                  className="btn btn-primary"
                                  style={{ flex: 1, justifyContent: 'center' }}
                                  disabled={activatingStageId === stg.id}
                                  onClick={() => handleActivateStage(stg.id)}
                                >
                                  {activatingStageId === stg.id ? 'Activando...' : 'Activar Etapa'}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ---------- 7. ATRIBUTOS DE ZONAS VIEW ---------- */}
          <div className={`view ${activeView === 'zonas' ? 'is-active' : ''}`} id="v-zonas">
            <header className="topbar" style={{ margin: '-24px -28px 24px' }}>
              <div>
                <h2>Atributos por Zona (Licores, Bebidas y Aforo)</h2>
                <div className="sub">
                  Edita en 1 clic los licores, redbulls, aguas y aforo por categoría de zona. Se actualizarán automáticamente todas las mesas de esa categoría.
                </div>
              </div>
              <div className="actions">
                <button type="button" className="btn btn-ghost" onClick={fetchZonesData}>
                  Actualizar lista
                </button>
              </div>
            </header>

            {zoneSuccessMsg && (
              <div style={{ padding: '12px 16px', borderRadius: 'var(--r-control)', background: 'var(--ok-soft)', color: 'var(--ok)', fontWeight: 600, marginBottom: '20px', border: '1px solid var(--ok)' }}>
                {zoneSuccessMsg}
              </div>
            )}

            <div className="stack">
              {zonesLoading ? (
                <div className="card" style={{ padding: '30px', textAlign: 'center', color: 'var(--ink-2)' }}>
                  Cargando categorías de zonas...
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
                  {zonesList.map((z) => {
                    const form = editingZoneData[z.key] || { licor: z.licor, agua: z.agua, redbull: z.redbull, persons: z.persons, description: z.description };
                    const isSaving = updatingZoneKey === z.key;
                    return (
                      <div key={z.key} className="card" style={{ padding: '20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                          {z.iconCard && <img src={z.iconCard} alt={z.name} style={{ width: '32px', height: '32px', objectFit: 'contain' }} />}
                          <div>
                            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: 'var(--olive-900)' }}>{z.name}</h3>
                            <span style={{ fontSize: '11px', color: 'var(--ink-3)', textTransform: 'uppercase' }}>Zona ID: {z.key}</span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                          <div>
                            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--ink-2)', display: 'block', marginBottom: '4px' }}>
                              Botella de Licor Incluida:
                            </label>
                            <input
                              type="text"
                              value={form.licor}
                              onChange={(e) => setEditingZoneData(prev => ({
                                ...prev,
                                [z.key]: { ...prev[z.key], licor: e.target.value }
                              }))}
                              style={{ width: '100%', padding: '8px 10px', borderRadius: 'var(--r-control)', border: '1px solid var(--line)', fontSize: '13px' }}
                            />
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                            <div>
                              <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--ink-2)', display: 'block', marginBottom: '4px' }}>
                                Aguas:
                              </label>
                              <input
                                type="number"
                                min="0"
                                value={form.agua}
                                onChange={(e) => setEditingZoneData(prev => ({
                                  ...prev,
                                  [z.key]: { ...prev[z.key], agua: parseInt(e.target.value) || 0 }
                                }))}
                                style={{ width: '100%', padding: '8px 10px', borderRadius: 'var(--r-control)', border: '1px solid var(--line)', fontSize: '13px' }}
                              />
                            </div>

                            <div>
                              <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--ink-2)', display: 'block', marginBottom: '4px' }}>
                                RedBull:
                              </label>
                              <input
                                type="number"
                                min="0"
                                value={form.redbull}
                                onChange={(e) => setEditingZoneData(prev => ({
                                  ...prev,
                                  [z.key]: { ...prev[z.key], redbull: parseInt(e.target.value) || 0 }
                                }))}
                                style={{ width: '100%', padding: '8px 10px', borderRadius: 'var(--r-control)', border: '1px solid var(--line)', fontSize: '13px' }}
                              />
                            </div>

                            <div>
                              <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--ink-2)', display: 'block', marginBottom: '4px' }}>
                                Aforo (Pers):
                              </label>
                              <input
                                type="number"
                                min="1"
                                value={form.persons}
                                onChange={(e) => setEditingZoneData(prev => ({
                                  ...prev,
                                  [z.key]: { ...prev[z.key], persons: parseInt(e.target.value) || 1 }
                                }))}
                                style={{ width: '100%', padding: '8px 10px', borderRadius: 'var(--r-control)', border: '1px solid var(--line)', fontSize: '13px' }}
                              />
                            </div>
                          </div>

                          <div>
                            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--ink-2)', display: 'block', marginBottom: '4px' }}>
                              Descripción de la zona:
                            </label>
                            <textarea
                              rows={2}
                              value={form.description}
                              onChange={(e) => setEditingZoneData(prev => ({
                                ...prev,
                                [z.key]: { ...prev[z.key], description: e.target.value }
                              }))}
                              style={{ width: '100%', padding: '8px 10px', borderRadius: 'var(--r-control)', border: '1px solid var(--line)', fontSize: '12.5px', fontFamily: 'inherit' }}
                            />
                          </div>

                          <button
                            type="button"
                            className="btn btn-primary"
                            disabled={isSaving}
                            onClick={() => handleSaveZoneAttributes(z.key)}
                            style={{ marginTop: '4px', justifyContent: 'center' }}
                          >
                            {isSaving ? 'Guardando...' : `Guardar Atributos de ${z.key.toUpperCase()}`}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* ---------- 8. ABONOS Y SALDOS VIEW ---------- */}
          <div className={`view ${activeView === 'abonos' ? 'is-active' : ''}`} id="v-abonos">
            <header className="topbar" style={{ margin: '-24px -28px 24px' }}>
              <div>
                <h2>Abonos y Saldos Pendientes</h2>
                <div className="sub">
                  Control separado de mesas vendidas con abono y mesas bloqueadas con abono (solo ventas manuales de Admin)
                </div>
              </div>
              <div className="actions">
                <select
                  value={selectedEditionFilter}
                  onChange={(e) => {
                    setSelectedEditionFilter(e.target.value);
                    fetchAbonosData(e.target.value);
                  }}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 'var(--r-control)',
                    border: '1px solid var(--line)',
                    fontSize: '13px',
                    background: '#fff',
                  }}
                >
                  <option value="all">Todas las ediciones</option>
                  {editions.map((ed) => (
                    <option key={ed.slug} value={ed.slug}>
                      {ed.name} {ed.is_active ? '★' : ''}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => fetchAbonosData(selectedEditionFilter)}
                  disabled={abonosLoading}
                >
                  {abonosLoading ? 'Actualizando...' : 'Actualizar listados'}
                </button>
              </div>
            </header>

            <div className="stack">
              {/* LISTADO 1: VENTAS REGISTRADAS CON ABONO */}
              <div className="card">
                <div className="card-head">
                  <div>
                    <h3>1. Ventas Registradas con Abono ({abonoSalesList.length})</h3>
                    <p>
                      Ventas manuales que ya tienen QR emitido pero fueron registradas con abono parcial. Puedes sumar nuevos abonos o marcar cuando ya pagaron el 100%.
                    </p>
                  </div>
                  <div className="right">
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setActiveView('compras')}
                    >
                      Pasar otra venta manual a Abono desde Compras
                    </button>
                  </div>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Cliente / Orden</th>
                        <th>Mesa / Entrada</th>
                        <th>Edición</th>
                        <th style={{ textAlign: 'right' }}>Valor Total</th>
                        <th style={{ textAlign: 'right' }}>Valor Abonado</th>
                        <th style={{ textAlign: 'right' }}>Saldo Pendiente</th>
                        <th>Estado de Pago</th>
                        <th style={{ textAlign: 'center' }}>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {abonosLoading && abonoSalesList.length === 0 ? (
                        <tr>
                          <td colSpan={8} style={{ textAlign: 'center', padding: '30px' }}>
                            Cargando ventas con abono...
                          </td>
                        </tr>
                      ) : abonoSalesList.length === 0 ? (
                        <tr>
                          <td colSpan={8} style={{ textAlign: 'center', padding: '30px' }}>
                            No hay ventas registradas con abono para este filtro. (Puedes marcar cualquier venta manual como Abono desde la pestaña Compras).
                          </td>
                        </tr>
                      ) : (
                        abonoSalesList.map((item) => (
                          <tr key={item.orderId}>
                            <td>
                              <div className="who">
                                <b>{item.buyerName}</b>
                                <span>{item.buyerEmail} · {item.buyerPhone}</span>
                                <span className="ord">{item.orderId}</span>
                                {item.abonoNote && (
                                  <span style={{ fontSize: '11px', color: '#6E5623', fontStyle: 'italic' }}>
                                    Nota: {item.abonoNote}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td>
                              <b>{item.ticketName} {item.ticketNumber ? `#${item.ticketNumber}` : ''}</b>
                              <div style={{ fontSize: '11px', color: 'var(--ink-3)', textTransform: 'uppercase' }}>
                                Zona: {item.zone || 'GENERAL'}
                              </div>
                            </td>
                            <td>
                              <span className="pill pill-muted">{item.editionName || item.editionSlug}</span>
                            </td>
                            <td className="amt">
                              ${Number(item.totalPrice || item.ticketPrice || 0).toLocaleString('es-CO')}
                            </td>
                            <td className="amt" style={{ color: 'var(--ok)', fontWeight: 700 }}>
                              ${Number(item.amountPaid || 0).toLocaleString('es-CO')}
                            </td>
                            <td className="amt" style={{ color: item.remainingBalance > 0 ? '#B07D1E' : 'var(--ok)', fontWeight: 700 }}>
                              ${Number(item.remainingBalance || 0).toLocaleString('es-CO')}
                            </td>
                            <td>
                              {item.isFullyPaid ? (
                                <span className="pill pill-ok">Pagado 100%</span>
                              ) : (
                                <span className="pill pill-warn">Debe saldo</span>
                              )}
                            </td>
                            <td style={{ textAlign: 'center' }}>
                              <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  className="btn btn-primary"
                                  style={{ padding: '6px 11px', fontSize: '12px' }}
                                  onClick={() => openEditAbonoModal(item)}
                                >
                                  Editar / Sumar Abono
                                </button>
                                {!item.isFullyPaid && (
                                  <button
                                    type="button"
                                    className="rowact"
                                    style={{ borderColor: 'var(--ok)', color: 'var(--ok)', fontWeight: 600 }}
                                    onClick={() => handleQuickLiquidateAbono(item)}
                                  >
                                    Liquidar 100%
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* LISTADO 2: MESAS BLOQUEADAS CON ABONO */}
              <div className="card">
                <div className="card-head">
                  <div>
                    <h3>
                      2. Mesas Bloqueadas con Abono ({abonoLocksList.filter((l) => l.hasAbono).length})
                    </h3>
                    <p>
                      Mesas bloqueadas desde el mapa administrativo por WhatsApp que aún no se han registrado como venta final. Puedes agregar o editar el abono de cualquier bloqueo activo o pasar directamente a registrar la venta.
                    </p>
                  </div>
                  <div className="right">
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setActiveView('mapa')}
                    >
                      Ir al Mapa de Mesas
                    </button>
                  </div>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Mesa / Cama</th>
                        <th>Zona</th>
                        <th>Cliente / Referencia</th>
                        <th style={{ textAlign: 'right' }}>Precio Mesa</th>
                        <th style={{ textAlign: 'right' }}>Valor Abonado</th>
                        <th style={{ textAlign: 'right' }}>Saldo Restante</th>
                        <th>Estado Bloqueo</th>
                        <th style={{ textAlign: 'center' }}>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {abonosLoading && abonoLocksList.length === 0 ? (
                        <tr>
                          <td colSpan={8} style={{ textAlign: 'center', padding: '30px' }}>
                            Cargando mesas bloqueadas...
                          </td>
                        </tr>
                      ) : abonoLocksList.length === 0 ? (
                        <tr>
                          <td colSpan={8} style={{ textAlign: 'center', padding: '30px' }}>
                            No hay mesas bloqueadas manualmente en este momento.
                          </td>
                        </tr>
                      ) : (
                        abonoLocksList.map((lk) => (
                          <tr key={lk.lockKey}>
                            <td>
                              <b>{lk.ticketName} {lk.ticketNumber ? `#${lk.ticketNumber}` : ''}</b>
                              <div className="ord">{lk.ticketId}</div>
                            </td>
                            <td>
                              <span className="pill pill-muted">{String(lk.zone || 'GENERAL').toUpperCase()}</span>
                            </td>
                            <td>
                              <b>{lk.clientName || 'Reserva Staff (WPP)'}</b>
                            </td>
                            <td className="amt">
                              ${Number(lk.ticketPrice || 0).toLocaleString('es-CO')}
                            </td>
                            <td className="amt" style={{ color: lk.hasAbono ? 'var(--ok)' : 'var(--ink-3)', fontWeight: 700 }}>
                              {lk.hasAbono ? `$${Number(lk.abonoAmount || 0).toLocaleString('es-CO')}` : '$0 (Sin abono)'}
                            </td>
                            <td className="amt" style={{ color: '#B07D1E', fontWeight: 700 }}>
                              ${Number(lk.remainingBalance ?? lk.ticketPrice ?? 0).toLocaleString('es-CO')}
                            </td>
                            <td>
                              {lk.hasAbono ? (
                                <span className="pill pill-warn">Bloqueada con Abono</span>
                              ) : (
                                <span className="pill pill-muted">Bloqueada sin Abono</span>
                              )}
                            </td>
                            <td style={{ textAlign: 'center' }}>
                              <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  className="rowact"
                                  style={{ fontWeight: 600 }}
                                  onClick={() => {
                                    setEditingLockAbonoItem(lk);
                                    setEditLockAbonoAmount(lk.abonoAmount ? String(lk.abonoAmount) : '');
                                    setEditLockClientName(lk.clientName || '');
                                  }}
                                >
                                  {lk.hasAbono ? 'Editar Abono' : 'Agregar Abono'}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-primary"
                                  style={{ padding: '6px 11px', fontSize: '12px' }}
                                  onClick={() => {
                                    setSelectedTicketId(lk.ticketId);
                                    if (lk.hasAbono && lk.abonoAmount > 0) {
                                      setSaleIsAbono(true);
                                      setSaleAbonoAmount(String(lk.abonoAmount));
                                      setSaleAbonoNote('Abono previo desde bloqueo de mesa');
                                    }
                                    if (lk.clientName && !form.name) {
                                      setForm((prev) => ({ ...prev, name: lk.clientName }));
                                    }
                                    setActiveView('venta');
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                  }}
                                >
                                  Registrar Venta
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* ---------- 9. USUARIOS Y ACCESOS VIEW ---------- */}
          <div className={`view ${activeView === 'usuarios' ? 'is-active' : ''}`} id="v-usuarios">
            <header className="topbar" style={{ margin: '-24px -28px 24px' }}>
              <div>
                <h2>Usuarios y Accesos del Panel</h2>
                <div className="sub">
                  Crea nuevos usuarios administradores para el panel web o personal de logística para la app de escaneo QR
                </div>
              </div>
            </header>

            <div style={{ maxWidth: '680px' }}>
              {/* Formulario Crear Nuevo Usuario */}
              <form onSubmit={handleCreateStaffUser} className="card">
                <div className="fieldset">
                  <h4>Crear nuevo usuario</h4>
                  <p className="hint">
                    Los usuarios con rol <b>Administrador</b> tienen acceso completo a este panel web. Los usuarios <b>Staff Escáner QR</b> solo ingresan a la app de lectura en puerta.
                  </p>

                  {staffFeedback && (
                    <div
                      style={{
                        marginBottom: '14px',
                        padding: '12px 14px',
                        borderRadius: 'var(--r-control)',
                        background: staffFeedback.type === 'success' ? 'var(--ok-soft)' : 'var(--sold-soft)',
                        color: staffFeedback.type === 'success' ? 'var(--ok)' : 'var(--sold)',
                        fontSize: '13px',
                        fontWeight: 600,
                      }}
                    >
                      {staffFeedback.message}
                    </div>
                  )}

                  <div className="field">
                    <label htmlFor="st-name">Nombre completo</label>
                    <input
                      id="st-name"
                      type="text"
                      placeholder="Nombre y apellido"
                      value={newStaffName}
                      onChange={(e) => setNewStaffName(e.target.value)}
                    />
                  </div>

                  <div className="row">
                    <div className="field">
                      <label htmlFor="st-user">Usuario (Login)</label>
                      <input
                        id="st-user"
                        type="text"
                        placeholder="nombre.usuario"
                        value={newStaffUsername}
                        onChange={(e) => setNewStaffUsername(e.target.value)}
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="st-pin">Contraseña</label>
                      <input
                        id="st-pin"
                        type="password"
                        autoComplete="new-password"
                        placeholder="••••••••"
                        value={newStaffPin}
                        onChange={(e) => setNewStaffPin(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="field">
                    <label htmlFor="st-role">Rol / Nivel de acceso</label>
                    <select
                      id="st-role"
                      value={newStaffRole}
                      onChange={(e) => setNewStaffRole(e.target.value as 'admin' | 'bouncer')}
                    >
                      <option value="admin">Administrador (Acceso al Panel Web + Taquilla)</option>
                      <option value="bouncer">Staff Logística (Solo App Escáner QR)</option>
                    </select>
                  </div>

                  <button type="submit" className="btn btn-primary btn-lg" disabled={creatingStaff}>
                    {creatingStaff ? 'Creando usuario...' : '+ Crear Usuario'}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* ---------- 10. PROMOTORES Y LINKS DE VENTA VIEW ---------- */}
          <div className={`view ${activeView === 'promotores' ? 'is-active' : ''}`} id="v-promotores">
            <header className="topbar" style={{ margin: '-24px -28px 24px' }}>
              <div>
                <h2>Promotores y Links de Venta</h2>
                <div className="sub">
                  Crea links únicos por promotor y consulta cuántas ventas, boletas/mesas y recaudación ha generado cada uno
                </div>
              </div>
              <div className="actions">
                <select
                  value={selectedEditionFilter}
                  onChange={(e) => {
                    setSelectedEditionFilter(e.target.value);
                    fetchPromotersData(e.target.value);
                  }}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 'var(--r-control)',
                    border: '1px solid var(--line)',
                    fontSize: '13px',
                    background: '#fff',
                  }}
                >
                  <option value="all">Todas las ediciones</option>
                  {editions.map((ed) => (
                    <option key={ed.slug} value={ed.slug}>
                      {ed.name} {ed.is_active ? '★' : ''}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => fetchPromotersData(selectedEditionFilter)}
                  disabled={promotersLoading}
                >
                  {promotersLoading ? 'Actualizando...' : 'Actualizar métricas'}
                </button>
              </div>
            </header>

            <div className="stack">
              {/* Resumen General de Promotores */}
              <div className="card">
                <div className="split" style={{ borderTop: 0 }}>
                  <div>
                    <div className="k">Promotores registrados</div>
                    <div className="v">{promotersList.length}</div>
                  </div>
                  <div>
                    <div className="k">Ventas atribuidas a promotores</div>
                    <div className="v">
                      {promotersList.reduce((acc, p) => acc + (Number(p.salesCount) || 0), 0)}
                    </div>
                  </div>
                  <div>
                    <div className="k">Recaudado por promotores</div>
                    <div className="v">
                      ${promotersList.reduce((acc, p) => acc + (Number(p.totalRevenue) || 0), 0).toLocaleString('es-CO')}
                    </div>
                  </div>
                </div>
              </div>

              <div className="form-grid">
                {/* Listado y Rendimiento por Promotor */}
                <div className="card">
                  <div className="card-head">
                    <div>
                      <h3>Rendimiento por Promotor ({promotersList.length})</h3>
                      <p>
                        El sistema atribuye automáticamente la compra al último link de promotor abierto por el cliente (persistente por 30 días aunque recargue o salga de la página).
                      </p>
                    </div>
                  </div>

                  <div style={{ overflowX: 'auto' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Promotor</th>
                          <th>Link de Compra</th>
                          <th style={{ textAlign: 'center' }}>Ventas</th>
                          <th style={{ textAlign: 'right' }}>Total Recaudado</th>
                          <th style={{ textAlign: 'center' }}>Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {promotersLoading && promotersList.length === 0 ? (
                          <tr>
                            <td colSpan={5} style={{ textAlign: 'center', padding: '30px' }}>
                              Cargando promotores...
                            </td>
                          </tr>
                        ) : promotersList.length === 0 ? (
                          <tr>
                            <td colSpan={5} style={{ textAlign: 'center', padding: '30px' }}>
                              Aún no hay promotores creados. Crea el primero en el formulario de la derecha para generar su link de compra.
                            </td>
                          </tr>
                        ) : (
                          promotersList.map((p) => {
                            const shareUrl = getPromoterShareUrl(p.code);
                            const isCopied = copiedPromoterCode === p.code;
                            return (
                              <tr key={p.id || p.code}>
                                <td>
                                  <div className="who">
                                    <b>{p.name}</b>
                                    <span className="ord">Código: {p.code}</span>
                                    {(p.phone || p.note) && (
                                      <span>{[p.phone, p.note].filter(Boolean).join(' · ')}</span>
                                    )}
                                  </div>
                                </td>
                                <td>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxWidth: '280px' }}>
                                    <code
                                      style={{
                                        fontSize: '11.5px',
                                        background: '#FAF8F5',
                                        border: '1px solid var(--line)',
                                        padding: '4px 8px',
                                        borderRadius: '4px',
                                        color: 'var(--ink-2)',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                      }}
                                      title={shareUrl}
                                    >
                                      {shareUrl}
                                    </code>
                                  </div>
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                  <span className={`pill ${p.salesCount > 0 ? 'pill-ok' : 'pill-muted'}`} style={{ fontWeight: 600 }}>
                                    {p.salesCount} {p.salesCount === 1 ? 'venta' : 'ventas'}
                                  </span>
                                  {p.ticketsCount > 0 && (
                                    <div style={{ fontSize: '11px', color: 'var(--ink-3)', marginTop: '2px' }}>
                                      {p.ticketsCount} {p.ticketsCount === 1 ? 'acceso' : 'accesos'}
                                    </div>
                                  )}
                                </td>
                                <td className="amt" style={{ fontWeight: 700, color: p.totalRevenue > 0 ? 'var(--ok)' : 'var(--ink-2)' }}>
                                  ${Number(p.totalRevenue || 0).toLocaleString('es-CO')}
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                  <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                    <button
                                      type="button"
                                      className="btn btn-primary"
                                      style={{ padding: '6px 11px', fontSize: '12px' }}
                                      onClick={() => handleCopyPromoterLink(p.code)}
                                    >
                                      {isCopied ? 'Link copiado' : 'Copiar link'}
                                    </button>
                                    <button
                                      type="button"
                                      className="rowact"
                                      onClick={() => setSelectedPromoterDetail(p)}
                                    >
                                      Ver clientes ({p.buyers?.length || 0})
                                    </button>
                                    {!String(p.id || '').startsWith('adhoc-') && (
                                      <button
                                        type="button"
                                        className="rowact"
                                        style={{ color: 'var(--sold)' }}
                                        onClick={() => handleDeletePromoter(p)}
                                      >
                                        Eliminar
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Formulario Crear Nuevo Promotor */}
                <form onSubmit={handleCreatePromoter} className="card">
                  <div className="fieldset">
                    <h4>Crear nuevo promotor</h4>
                    <p className="hint">
                      Genera un link personalizado para compartir por WhatsApp o redes sociales.
                    </p>

                    {promoterFeedback && (
                      <div
                        style={{
                          marginBottom: '14px',
                          padding: '12px 14px',
                          borderRadius: 'var(--r-control)',
                          background: promoterFeedback.type === 'success' ? 'var(--ok-soft)' : 'var(--sold-soft)',
                          color: promoterFeedback.type === 'success' ? 'var(--ok)' : 'var(--sold)',
                          fontSize: '13px',
                          fontWeight: 600,
                        }}
                      >
                        {promoterFeedback.message}
                      </div>
                    )}

                    <div className="field">
                      <label htmlFor="pr-name">Nombre del promotor</label>
                      <input
                        id="pr-name"
                        type="text"
                        placeholder="Ej: Santiago"
                        value={newPromoterName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setNewPromoterName(val);
                          const autoSlug = val
                            .trim()
                            .toLowerCase()
                            .normalize('NFD')
                            .replace(/[\u0300-\u036f]/g, '')
                            .replace(/[^a-z0-9_-]+/g, '-')
                            .replace(/^-+|-+$/g, '');
                          setNewPromoterCode(autoSlug);
                        }}
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="pr-code">Código para el link</label>
                      <input
                        id="pr-code"
                        type="text"
                        placeholder="santiago"
                        value={newPromoterCode}
                        onChange={(e) =>
                          setNewPromoterCode(
                            e.target.value
                              .toLowerCase()
                              .normalize('NFD')
                              .replace(/[\u0300-\u036f]/g, '')
                              .replace(/[^a-z0-9_-]+/g, '-')
                          )
                        }
                      />
                      <span className="help">
                        Link: <b>{getPromoterShareUrl(newPromoterCode || 'codigo')}</b>
                      </span>
                    </div>

                    <div className="field">
                      <label htmlFor="pr-phone">Teléfono / WhatsApp (opcional)</label>
                      <input
                        id="pr-phone"
                        type="text"
                        placeholder="300 000 0000"
                        value={newPromoterPhone}
                        onChange={(e) => setNewPromoterPhone(e.target.value)}
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="pr-note">Nota interna (opcional)</label>
                      <input
                        id="pr-note"
                        type="text"
                        placeholder="Equipo RRPP / Comisión"
                        value={newPromoterNote}
                        onChange={(e) => setNewPromoterNote(e.target.value)}
                      />
                    </div>

                    <button type="submit" className="btn btn-primary btn-lg" disabled={creatingPromoter}>
                      {creatingPromoter ? 'Creando promotor...' : '+ Crear Promotor'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ============ MODAL CLIENTES POR PROMOTOR ============ */}
      <div
        className={`scrim ${selectedPromoterDetail ? 'is-open' : ''}`}
        onClick={(e) => {
          if (e.target === e.currentTarget) setSelectedPromoterDetail(null);
        }}
      >
        {selectedPromoterDetail && (
          <div className="dialog" style={{ maxWidth: '720px' }} role="dialog" aria-modal="true">
            <header>
              <h3>
                Ventas de {selectedPromoterDetail.name} ({selectedPromoterDetail.salesCount || 0})
              </h3>
              <button type="button" aria-label="Cerrar" onClick={() => setSelectedPromoterDetail(null)}>
                &times;
              </button>
            </header>
            <div className="body">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                  padding: '12px 14px',
                  background: '#FAF8F5',
                  border: '1px solid var(--line)',
                  borderRadius: 'var(--r-control)',
                  marginBottom: '16px',
                }}
              >
                <div>
                  <div style={{ fontSize: '12px', color: 'var(--ink-2)' }}>Link del promotor</div>
                  <div style={{ fontWeight: 600, fontSize: '13px' }}>
                    {getPromoterShareUrl(selectedPromoterDetail.code)}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleCopyPromoterLink(selectedPromoterDetail.code)}
                >
                  {copiedPromoterCode === selectedPromoterDetail.code ? 'Link copiado' : 'Copiar link'}
                </button>
              </div>

              {(!selectedPromoterDetail.buyers || selectedPromoterDetail.buyers.length === 0) ? (
                <div style={{ textAlign: 'center', padding: '28px 16px', color: 'var(--ink-2)', fontSize: '13.5px' }}>
                  Aún no hay ventas registradas con el link de este promotor para el filtro seleccionado.
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Comprador</th>
                        <th>Entrada / Mesa</th>
                        <th>Edición</th>
                        <th style={{ textAlign: 'right' }}>Valor Pagado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedPromoterDetail.buyers.map((b: any) => (
                        <tr key={b.orderId}>
                          <td>
                            <div className="who">
                              <b>{b.buyerName}</b>
                              <span>{b.buyerEmail} · {b.buyerPhone}</span>
                              <span className="ord">{b.orderId}</span>
                            </div>
                          </td>
                          <td>
                            <b>{b.ticketName} {b.ticketNumber ? `#${b.ticketNumber}` : ''}</b>
                            <div style={{ fontSize: '11.5px', color: 'var(--ink-3)' }}>
                              {b.totalAccesos} {b.totalAccesos === 1 ? 'acceso' : 'accesos'} · {b.isManualSale ? 'Venta Manual' : 'Compra Web'}
                            </div>
                          </td>
                          <td>
                            <span className="pill pill-muted">{b.editionName || b.editionSlug}</span>
                          </td>
                          <td className="amt" style={{ fontWeight: 700, color: 'var(--ok)' }}>
                            ${Number(b.amountPaid || 0).toLocaleString('es-CO')}
                            {b.isAbono && (
                              <div style={{ fontSize: '11px', color: '#B07D1E' }}>
                                (Con Abono · Total ${Number(b.totalPrice || 0).toLocaleString('es-CO')})
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <footer>
              <button type="button" className="btn btn-ghost" onClick={() => setSelectedPromoterDetail(null)}>
                Cerrar
              </button>
            </footer>
          </div>
        )}
      </div>

      {/* ============ MODAL EDITAR ABONO DE VENTA MANUAL ============ */}
      <div
        className={`scrim ${editingAbonoSale ? 'is-open' : ''}`}
        onClick={(e) => {
          if (e.target === e.currentTarget) setEditingAbonoSale(null);
        }}
      >
        {editingAbonoSale && (() => {
          const total = Number(editingAbonoSale.totalPrice || editingAbonoSale.ticketPrice || 0);
          const currentPaid = Number(editingAbonoSale.amountPaid || 0);
          const currentRem = Math.max(0, total - currentPaid);
          const cleanInputNum = Number(String(editAbonoInputAmount).replace(/\D/g, '')) || 0;

          let previewPaid = currentPaid;
          if (editAbonoMode === 'full') {
            previewPaid = total;
          } else if (editAbonoMode === 'add') {
            previewPaid = Math.min(total, currentPaid + cleanInputNum);
          } else {
            previewPaid = Math.min(total, cleanInputNum);
          }
          const previewRem = Math.max(0, total - previewPaid);

          return (
            <div className="dialog" role="dialog" aria-modal="true" aria-label="Editar Abono de Venta">
              <header>
                <h3>💰 Gestionar Abono · {editingAbonoSale.ticketName} {editingAbonoSale.ticketNumber ? `#${editingAbonoSale.ticketNumber}` : ''}</h3>
                <button type="button" onClick={() => setEditingAbonoSale(null)} aria-label="Cerrar">&times;</button>
              </header>
              <form onSubmit={handleSaveAbonoEdit} className="body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ padding: '12px 14px', borderRadius: 'var(--r-control)', background: '#FAF8F5', border: '1px solid var(--line)' }}>
                  <div style={{ fontWeight: 600, marginBottom: '4px' }}>Cliente: {editingAbonoSale.buyerName}</div>
                  <div style={{ fontSize: '12px', color: 'var(--ink-2)' }}>Orden: {editingAbonoSale.orderId}</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed var(--line)' }}>
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--ink-3)' }}>Valor Total</div>
                      <b style={{ fontSize: '14px' }}>${total.toLocaleString('es-CO')}</b>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--ink-3)' }}>Abonado Actual</div>
                      <b style={{ fontSize: '14px', color: 'var(--ok)' }}>${currentPaid.toLocaleString('es-CO')}</b>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--ink-3)' }}>Saldo Actual</div>
                      <b style={{ fontSize: '14px', color: '#B07D1E' }}>${currentRem.toLocaleString('es-CO')}</b>
                    </div>
                  </div>
                </div>

                <div className="field" style={{ margin: 0 }}>
                  <label>¿Qué acción deseas registrar?</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 500 }}>
                      <input
                        type="radio"
                        name="abonoMode"
                        checked={editAbonoMode === 'add'}
                        onChange={() => {
                          setEditAbonoMode('add');
                          setEditAbonoInputAmount('');
                        }}
                      />
                      <span>➕ Sumar un nuevo abono al monto que ya tenía abonado</span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 500 }}>
                      <input
                        type="radio"
                        name="abonoMode"
                        checked={editAbonoMode === 'set'}
                        onChange={() => {
                          setEditAbonoMode('set');
                          setEditAbonoInputAmount(String(currentPaid || ''));
                        }}
                      />
                      <span>✏️ Definir / corregir el monto total abonado hasta hoy</span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: 'var(--ok)' }}>
                      <input
                        type="radio"
                        name="abonoMode"
                        checked={editAbonoMode === 'full'}
                        onChange={() => setEditAbonoMode('full')}
                      />
                      <span>✅ Ya pagó la totalidad (Marcar 100% Liquidado: ${total.toLocaleString('es-CO')})</span>
                    </label>
                  </div>
                </div>

                {(editAbonoMode === 'add' || editAbonoMode === 'set') && (
                  <div className="field" style={{ margin: 0 }}>
                    <label htmlFor="edit-abono-input">
                      {editAbonoMode === 'add' ? 'Valor del nuevo abono a sumar (COP)' : 'Monto total abonado por el cliente (COP)'}
                    </label>
                    <input
                      id="edit-abono-input"
                      type="text"
                      inputMode="numeric"
                      placeholder="Ej: 2000000"
                      value={editAbonoInputAmount}
                      onChange={(e) => setEditAbonoInputAmount(e.target.value.replace(/[^\d]/g, ''))}
                      autoFocus
                    />
                  </div>
                )}

                <div className="field" style={{ margin: 0 }}>
                  <label htmlFor="edit-abono-note">Nota / Observación (opcional)</label>
                  <input
                    id="edit-abono-note"
                    type="text"
                    placeholder="Ej: Segundo abono por transferencia"
                    value={editAbonoNote}
                    onChange={(e) => setEditAbonoNote(e.target.value)}
                  />
                </div>

                <div style={{ padding: '12px 14px', borderRadius: 'var(--r-control)', background: '#FAF0D8', border: '1px solid #D9B45F', fontSize: '13px' }}>
                  <div>Nuevo total abonado quedará en: <b style={{ color: 'var(--ok)' }}>${previewPaid.toLocaleString('es-CO')} COP</b></div>
                  <div>Nuevo saldo pendiente por pagar: <b style={{ color: previewRem > 0 ? '#B07D1E' : 'var(--ok)' }}>${previewRem.toLocaleString('es-CO')} COP</b></div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setEditingAbonoSale(null)}>
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={savingAbonoEdit}>
                    {savingAbonoEdit ? 'Guardando...' : 'Guardar Cambios de Abono'}
                  </button>
                </div>
              </form>
            </div>
          );
        })()}
      </div>

      {/* ============ MODAL EDITAR ABONO DE MESA BLOQUEADA ============ */}
      <div
        className={`scrim ${editingLockAbonoItem ? 'is-open' : ''}`}
        onClick={(e) => {
          if (e.target === e.currentTarget) setEditingLockAbonoItem(null);
        }}
      >
        {editingLockAbonoItem && (() => {
          const tablePrice = Number(editingLockAbonoItem.ticketPrice || 0);
          const cleanInputNum = Number(String(editLockAbonoAmount).replace(/\D/g, '')) || 0;
          const previewRem = Math.max(0, tablePrice - cleanInputNum);

          return (
            <div className="dialog" role="dialog" aria-modal="true" aria-label="Abono de Mesa Bloqueada">
              <header>
                <h3>🔒 Abono de Bloqueo · {editingLockAbonoItem.ticketName} #{editingLockAbonoItem.ticketNumber}</h3>
                <button type="button" onClick={() => setEditingLockAbonoItem(null)} aria-label="Cerrar">&times;</button>
              </header>
              <form onSubmit={handleSaveLockAbonoModal} className="body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div className="field" style={{ margin: 0 }}>
                  <label htmlFor="lk-abono-val">Valor abonado para este bloqueo (COP)</label>
                  <input
                    id="lk-abono-val"
                    type="text"
                    inputMode="numeric"
                    placeholder="Ej: 2000000 (Deja en 0 para quitar abono)"
                    value={editLockAbonoAmount}
                    onChange={(e) => setEditLockAbonoAmount(e.target.value.replace(/[^\d]/g, ''))}
                    autoFocus
                  />
                  <span className="help">
                    Precio mesa: <b>${tablePrice.toLocaleString('es-CO')}</b> · Saldo restante: <b>${previewRem.toLocaleString('es-CO')} COP</b>
                  </span>
                </div>

                <div className="field" style={{ margin: 0 }}>
                  <label htmlFor="lk-client-name">Nombre del cliente / Nota</label>
                  <input
                    id="lk-client-name"
                    type="text"
                    placeholder="Ej: Cliente WhatsApp"
                    value={editLockClientName}
                    onChange={(e) => setEditLockClientName(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setEditingLockAbonoItem(null)}>
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={savingLockAbono}>
                    {savingLockAbono ? 'Guardando...' : 'Guardar Abono del Bloqueo'}
                  </button>
                </div>
              </form>
            </div>
          );
        })()}
      </div>

      {/* ============ DIÁLOGO EDICIONES (SCRIM MODAL) ============ */}
      <div className={`scrim ${showEditionsModal ? 'is-open' : ''}`} onClick={(e) => {
        if (e.target === e.currentTarget) setShowEditionsModal(false);
      }}>
        <div className="dialog" role="dialog" aria-modal="true" aria-label="Ediciones del evento">
          <header>
            <h3>Ediciones del evento</h3>
            <button type="button" onClick={() => setShowEditionsModal(false)} aria-label="Cerrar">&times;</button>
          </header>

          <div className="body">
            <div className="field" style={{ marginBottom: '16px' }}>
              <label>Edición actualmente activa</label>
              <div className="ed-row active">
                <div>
                  <div className="nm">{activeEdition?.name || 'Entre Soles'}</div>
                  <div className="sl">slug: {activeEdition?.slug || 'entre-soles'}</div>
                </div>
                <div className="rt">
                  <span className="pill pill-bronze">En venta</span>
                </div>
              </div>
            </div>

            <div className="field" style={{ marginBottom: '16px' }}>
              <label>Todas las ediciones registradas</label>
              {editions.map((ed) => {
                const eventDate = ed.start_date || (ed.slug === 'entre-soles' ? '2026-10-18' : 'Sin fecha');
                let lockExp = 'Sin fecha';
                if (ed.start_date || ed.slug === 'entre-soles') {
                  const cleanDate = (ed.start_date || '2026-10-18').split('T')[0];
                  const parts = cleanDate.split('-');
                  if (parts.length === 3) {
                    const year = parseInt(parts[0], 10);
                    const month = parseInt(parts[1], 10) - 1;
                    const day = parseInt(parts[2], 10);
                    const exp = new Date(year, month, day + 1);
                    const yyyy = exp.getFullYear();
                    const mm = String(exp.getMonth() + 1).padStart(2, '0');
                    const dd = String(exp.getDate()).padStart(2, '0');
                    lockExp = `${yyyy}-${mm}-${dd}`;
                  }
                }
                return (
                  <div key={ed.slug} className={`ed-row ${ed.is_active ? 'active' : ''}`} style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '6px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                      <div>
                        <div className="nm">{ed.name}</div>
                        <div className="sl">slug: {ed.slug}</div>
                      </div>
                      <div className="rt">
                        {ed.is_active ? (
                          <span className="pill pill-bronze">En venta</span>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-ghost"
                            style={{ padding: '6px 12px' }}
                            onClick={() => handleSetActiveEdition(ed.slug)}
                          >
                            Poner en venta
                          </button>
                        )}
                      </div>
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--ink-2)', display: 'flex', gap: '16px', borderTop: '1px dashed var(--line-soft)', paddingTop: '4px', width: '100%' }}>
                      <span>📅 <strong>Fecha Evento:</strong> {eventDate}</span>
                      <span>🔒 <strong>Bloqueos y QRs expiran (+1 día):</strong> {lockExp} (23:59:59)</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleCreateEdition} className="field" style={{ marginTop: '18px' }}>
              <label htmlFor="nueva">Crear una nueva edición</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <input
                  id="nueva"
                  placeholder="Nombre de la edición (Ej. Sunset Edition 2026)"
                  value={newEditionName}
                  onChange={(e) => setNewEditionName(e.target.value)}
                  required
                />
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: '11px', color: 'var(--ink-2)', display: 'block', marginBottom: '2px' }}>Fecha del evento</label>
                    <input
                      type="date"
                      value={newEditionDate}
                      onChange={(e) => setNewEditionDate(e.target.value)}
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ flex: 'none', alignSelf: 'flex-end', height: '42px' }}
                    disabled={creatingEdition || !newEditionName.trim()}
                  >
                    {creatingEdition ? 'Creando...' : 'Crear Edición'}
                  </button>
                </div>
              </div>
            </form>

            <div className="danger">
              <h5>Reiniciar disponibilidad e inventario</h5>
              <p>
                Todas las mesas vuelven a estar disponibles y el stock de boletería se restablece para que la web venda la edición activa (<strong>{activeEdition?.name || 'Entre Soles'}</strong>). Las ventas pasadas y datos de clientes se conservan 100%.
              </p>
              <button
                type="button"
                className="btn btn-bronze"
                disabled={resettingInventory}
                onClick={handleResetInventory}
              >
                {resettingInventory ? 'Reiniciando...' : 'Reiniciar inventario'}
              </button>
            </div>
          </div>

          <footer>
            <button type="button" className="btn btn-ghost" onClick={() => setShowEditionsModal(false)}>Cerrar</button>
          </footer>
        </div>
      </div>

      {/* ============ SUCCESS MODAL ON SALE REGISTRATION ============ */}
      {showSuccessModal && modalData && (
        <div className="scrim is-open" onClick={(e) => {
          if (e.target === e.currentTarget) setShowSuccessModal(false);
        }}>
          <div className="dialog" style={{ maxWidth: '440px', textAlign: 'center', padding: '24px' }}>
            <div style={{ width: '56px', height: '56px', background: 'var(--ok-soft)', color: 'var(--ok)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', fontSize: '28px' }}>
              ✓
            </div>

            <h3 style={{ fontFamily: 'Fraunces, serif', fontSize: '20px', margin: '0 0 4px' }}>¡VENTA REGISTRADA!</h3>
            <p style={{ fontSize: '12px', color: 'var(--ink-2)', margin: '0 0 16px' }}>La entrada se ha generado y enviado por correo.</p>

            <div style={{ textAlign: 'left', background: '#FAF8F5', border: '1px solid var(--line)', borderRadius: 'var(--r-control)', padding: '14px', marginBottom: '16px' }}>
              <div className="kv"><span>Cliente</span><b>{modalData.buyerName}</b></div>
              <div className="kv"><span>Producto</span><b>{modalData.ticketName}</b></div>
              <div className="kv"><span>Cantidad</span><b>{modalData.quantity}</b></div>
              <div className="kv"><span>Correo</span><b>{modalData.buyerEmail}</b></div>
              <div className="kv"><span>Orden</span><b>{modalData.orderId}</b></div>
            </div>

            <div style={{ background: '#EAE5D8', padding: '12px', borderRadius: 'var(--r-control)', display: 'inline-block', marginBottom: '16px' }}>
              <img src={modalData.qrImageUrl} alt="Código QR" width={160} height={160} style={{ borderRadius: '4px', background: '#fff', padding: '4px' }} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                style={{ background: '#25D366' }}
                onClick={handleShareWhatsApp}
              >
                Compartir por WhatsApp
              </button>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ flex: 1 }}
                  onClick={handleCopyQR}
                >
                  Copiar Link QR
                </button>
                <button
                  type="button"
                  className="btn btn-bronze"
                  style={{ flex: 1 }}
                  onClick={() => downloadQRImage(modalData.orderId, modalData.buyerName, modalData.ticketName)}
                >
                  Descargar QR
                </button>
              </div>

              <button
                type="button"
                className="btn btn-ghost"
                style={{ marginTop: '4px' }}
                onClick={handleResetForm}
              >
                Registrar Otra Venta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------- MODAL AGREGAR PRE-REGISTRO ---------- */}
      {showAddPreRegisterModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(38, 38, 31, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
          onClick={() => setShowAddPreRegisterModal(false)}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '12px',
              maxWidth: '540px',
              width: '100%',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '18px 24px',
                borderBottom: '1px solid var(--line-soft)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--cream)',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: 'var(--ink)' }}>
                  Agregar Pre-registros
                </h3>
                <span style={{ fontSize: '12.5px', color: 'var(--ink-2)' }}>
                  Agrega contactos sin requerir teléfono (manual o masivo)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowAddPreRegisterModal(false)}
                style={{
                  fontSize: '20px',
                  color: 'var(--ink-3)',
                  padding: '4px 8px',
                  cursor: 'pointer',
                  borderRadius: '4px',
                }}
              >
                ✕
              </button>
            </div>

            {/* Modal Content */}
            <div style={{ padding: '24px', overflowY: 'auto' }}>
              {/* Segmented control for tabs */}
              <div
                className="seg"
                style={{
                  display: 'flex',
                  width: '100%',
                  marginBottom: '20px',
                }}
              >
                <button
                  type="button"
                  style={{ flex: 1, textAlign: 'center' }}
                  aria-pressed={preRegisterModalTab === 'manual'}
                  onClick={() => {
                    setPreRegisterModalTab('manual');
                    setPreRegisterModalMessage(null);
                  }}
                >
                  Ingreso Manual
                </button>
                <button
                  type="button"
                  style={{ flex: 1, textAlign: 'center' }}
                  aria-pressed={preRegisterModalTab === 'excel'}
                  onClick={() => {
                    setPreRegisterModalTab('excel');
                    setPreRegisterModalMessage(null);
                  }}
                >
                  Cargar Excel / CSV
                </button>
              </div>

              {/* Feedback messages */}
              {preRegisterModalMessage && (
                <div
                  style={{
                    padding: '12px 16px',
                    borderRadius: '6px',
                    fontSize: '13px',
                    marginBottom: '16px',
                    background:
                      preRegisterModalMessage.type === 'success' ? 'var(--ok-soft)' : 'var(--sold-soft)',
                    color:
                      preRegisterModalMessage.type === 'success' ? 'var(--ok)' : 'var(--sold)',
                    border: `1px solid ${
                      preRegisterModalMessage.type === 'success' ? '#C3E0C4' : '#F0B8AE'
                    }`,
                  }}
                >
                  {preRegisterModalMessage.text}
                </div>
              )}

              {/* Tab 1: Manual Form */}
              {preRegisterModalTab === 'manual' ? (
                <form onSubmit={handleSavePreRegister} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '6px', color: 'var(--ink)' }}>
                      Nombre Completo <span style={{ color: 'var(--sold)' }}>*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Ej: Juan Pérez"
                      value={manualNombre}
                      onChange={(e) => setManualNombre(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '6px', color: 'var(--ink)' }}>
                      Correo Electrónico <span style={{ color: 'var(--sold)' }}>*</span>
                    </label>
                    <input
                      type="email"
                      placeholder="Ej: juan@ejemplo.com"
                      value={manualEmail}
                      onChange={(e) => setManualEmail(e.target.value)}
                      required
                    />
                  </div>

                  <p style={{ fontSize: '12px', color: 'var(--ink-3)', margin: 0 }}>
                    ℹ️ Nota: Este registro se guardará sin teléfono. El correo será analizado para evitar registros duplicados.
                  </p>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setShowAddPreRegisterModal(false)}
                      disabled={submittingPreRegister}
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      style={{ background: 'var(--olive-700)', color: '#fff', padding: '10px 20px' }}
                      disabled={submittingPreRegister}
                    >
                      {submittingPreRegister ? 'Guardando...' : 'Guardar Pre-registro'}
                    </button>
                  </div>
                </form>
              ) : (
                /* Tab 2: Excel / CSV Upload */
                <form onSubmit={handleSavePreRegister} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div
                    style={{
                      border: '2px dashed var(--line)',
                      borderRadius: '8px',
                      padding: '24px 16px',
                      textAlign: 'center',
                      background: 'var(--cream)',
                      cursor: 'pointer',
                      position: 'relative',
                    }}
                  >
                    <input
                      type="file"
                      accept=".xlsx, .xls, .csv"
                      onChange={handleExcelFileUpload}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        opacity: 0,
                        cursor: 'pointer',
                        width: '100%',
                        height: '100%',
                      }}
                    />
                    <svg
                      viewBox="0 0 24 24"
                      width="36"
                      height="36"
                      stroke="var(--olive-500)"
                      strokeWidth="1.5"
                      fill="none"
                      style={{ margin: '0 auto 8px', display: 'block' }}
                    >
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" />
                    </svg>
                    <div style={{ fontWeight: 500, color: 'var(--ink)' }}>
                      {excelFileName ? excelFileName : 'Haz clic o arrastra un archivo Excel (.xlsx, .csv)'}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--ink-3)', marginTop: '4px' }}>
                      Columnas requeridas: <b>Nombre</b> (o Nombre Completo) y <b>Correo</b> (o Email)
                    </div>
                  </div>

                  {excelParseError && (
                    <div style={{ fontSize: '13px', color: 'var(--sold)' }}>{excelParseError}</div>
                  )}

                  {parsedExcelRows.length > 0 && (
                    <div>
                      <div
                        style={{
                          fontSize: '13px',
                          fontWeight: 600,
                          color: 'var(--ok)',
                          marginBottom: '8px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        ✓ {parsedExcelRows.length} registro(s) válido(s) listo(s) para procesar
                      </div>
                      <div
                        style={{
                          maxHeight: '140px',
                          overflowY: 'auto',
                          border: '1px solid var(--line-soft)',
                          borderRadius: '6px',
                          fontSize: '12px',
                        }}
                      >
                        <table style={{ margin: 0 }}>
                          <thead>
                            <tr style={{ background: 'var(--cream)', borderBottom: '1px solid var(--line-soft)' }}>
                              <th style={{ padding: '6px 10px', textAlign: 'left' }}>Nombre</th>
                              <th style={{ padding: '6px 10px', textAlign: 'left' }}>Correo</th>
                            </tr>
                          </thead>
                          <tbody>
                            {parsedExcelRows.slice(0, 5).map((row, idx) => (
                              <tr key={idx} style={{ borderBottom: '1px solid var(--line-soft)' }}>
                                <td style={{ padding: '6px 10px' }}>{row.nombre_completo}</td>
                                <td style={{ padding: '6px 10px', color: 'var(--ink-2)' }}>{row.email}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        {parsedExcelRows.length > 5 && (
                          <div style={{ padding: '6px 10px', color: 'var(--ink-3)', textAlign: 'center', background: '#fafafa' }}>
                            ... y {parsedExcelRows.length - 5} registro(s) más
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setShowAddPreRegisterModal(false)}
                      disabled={submittingPreRegister}
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      style={{ background: 'var(--olive-700)', color: '#fff', padding: '10px 20px' }}
                      disabled={submittingPreRegister || parsedExcelRows.length === 0}
                    >
                      {submittingPreRegister
                        ? 'Importando...'
                        : `Importar ${parsedExcelRows.length > 0 ? parsedExcelRows.length : ''} Registros`}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
      {/* ---------- MODAL EDITAR / PRE-CONFIGURAR PRECIOS DE ETAPA ---------- */}
      {editingStage && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(38, 38, 31, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
          onClick={() => setEditingStage(null)}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '12px',
              maxWidth: '640px',
              width: '100%',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                padding: '18px 24px',
                borderBottom: '1px solid var(--line-soft)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--cream)',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: 'var(--ink)' }}>
                  Pre-configurar Precios: {editingStage.name}
                </h3>
                <span style={{ fontSize: '12.5px', color: 'var(--ink-2)' }}>
                  Ajusta los precios de esta etapa. Puedes guardarlos para el futuro o activar la etapa ahora.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setEditingStage(null)}
                style={{ fontSize: '20px', color: 'var(--ink-3)', padding: '4px 8px', cursor: 'pointer', border: 0, background: 'none' }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: '24px', overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--olive-800)' }}>
                  Boletería Individual
                </div>
                <span style={{ fontSize: '12px', color: 'var(--ink-2)' }}>
                  Marca cuáles boletas individuales estarán habilitadas en esta etapa
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px', marginBottom: '20px' }}>
                {([
                  { key: 'early', label: 'Early' },
                  { key: 'anytime', label: 'Anytime' },
                  { key: 'general', label: 'General' },
                ] as const).map(({ key, label }) => {
                  const isEnabled = Boolean(editingEnabledIndividual[key]);
                  return (
                    <div
                      key={key}
                      style={{
                        border: isEnabled ? '1.5px solid var(--olive-700)' : '1px solid var(--line)',
                        borderRadius: '8px',
                        padding: '10px 12px',
                        background: isEnabled ? '#FAFDF9' : 'var(--cream)',
                        opacity: isEnabled ? 1 : 0.72,
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          fontSize: '12.5px',
                          fontWeight: 600,
                          marginBottom: '8px',
                          color: 'var(--ink)',
                          cursor: 'pointer',
                        }}
                      >
                        <span>{label} ($)</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', fontWeight: 500, color: isEnabled ? '#233821' : 'var(--ink-3)' }}>
                          <input
                            type="checkbox"
                            checked={isEnabled}
                            onChange={(e) =>
                              setEditingEnabledIndividual({
                                ...editingEnabledIndividual,
                                [key]: e.target.checked,
                              })
                            }
                            style={{ width: '15px', height: '15px', cursor: 'pointer', accentColor: 'var(--olive-700)' }}
                          />
                          {isEnabled ? 'Habilitada' : 'Inactiva'}
                        </span>
                      </label>
                      <input
                        type="number"
                        value={editingPrices[key] || ''}
                        onChange={(e) => setEditingPrices({ ...editingPrices, [key]: Number(e.target.value) })}
                      />
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--olive-800)' }}>
                  Mesas y Camas
                </div>
                <span style={{ fontSize: '12px', color: 'var(--ink-2)' }}>
                  Habilita o deshabilita manualmente Camas VIP y Mesas Candela
                </span>
              </div>

              {/* Selectores manuales de habilitación para Camas VIP y Mesas Candela */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                {([
                  { key: 'vip', label: 'Camas VIP (01 a 04)', desc: 'Activar venta de camas VIP en el mapa' },
                  { key: 'candela', label: 'Mesas Candela', desc: 'Activar venta de mesas Candela en el mapa' },
                ] as const).map(({ key, label, desc }) => {
                  const isEnabled = Boolean(editingEnabledSpecialZones[key]);
                  return (
                    <label
                      key={key}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        border: isEnabled ? '1.5px solid var(--olive-700)' : '1px solid var(--line)',
                        borderRadius: '8px',
                        padding: '10px 12px',
                        background: isEnabled ? '#FAFDF9' : 'var(--cream)',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--ink)' }}>{label}</div>
                        <div style={{ fontSize: '11px', color: 'var(--ink-3)', fontWeight: 400 }}>{desc}</div>
                      </div>
                      <span
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '11.5px',
                          fontWeight: 600,
                          color: isEnabled ? '#233821' : 'var(--ink-3)',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isEnabled}
                          onChange={(e) =>
                            setEditingEnabledSpecialZones({
                              ...editingEnabledSpecialZones,
                              [key]: e.target.checked,
                            })
                          }
                          style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: 'var(--olive-700)' }}
                        />
                        {isEnabled ? 'Habilitada' : 'Inactiva'}
                      </span>
                    </label>
                  );
                })}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px', marginBottom: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, marginBottom: '4px', color: 'var(--ink)' }}>Oasis ($)</label>
                  <input
                    type="number"
                    value={editingPrices.oasis || ''}
                    onChange={(e) => setEditingPrices({ ...editingPrices, oasis: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, marginBottom: '4px', color: 'var(--ink)' }}>Bohemian ($)</label>
                  <input
                    type="number"
                    value={editingPrices.bohemian || ''}
                    onChange={(e) => setEditingPrices({ ...editingPrices, bohemian: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, marginBottom: '4px', color: 'var(--ink)' }}>Primitivo ($)</label>
                  <input
                    type="number"
                    value={editingPrices.primitivo || ''}
                    onChange={(e) => setEditingPrices({ ...editingPrices, primitivo: Number(e.target.value) })}
                  />
                </div>
                <div style={{ opacity: editingEnabledSpecialZones.vip ? 1 : 0.55 }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, marginBottom: '4px', color: 'var(--ink)' }}>
                    CAMA VIP 01 ($) {!editingEnabledSpecialZones.vip && '(Inactiva)'}
                  </label>
                  <input
                    type="number"
                    value={editingPrices['vip-1'] || ''}
                    onChange={(e) => setEditingPrices({ ...editingPrices, 'vip-1': Number(e.target.value) })}
                  />
                </div>
                <div style={{ opacity: editingEnabledSpecialZones.vip ? 1 : 0.55 }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, marginBottom: '4px', color: 'var(--ink)' }}>
                    CAMA VIP 02 ($) {!editingEnabledSpecialZones.vip && '(Inactiva)'}
                  </label>
                  <input
                    type="number"
                    value={editingPrices['vip-2'] || ''}
                    onChange={(e) => setEditingPrices({ ...editingPrices, 'vip-2': Number(e.target.value) })}
                  />
                </div>
                <div style={{ opacity: editingEnabledSpecialZones.vip ? 1 : 0.55 }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, marginBottom: '4px', color: 'var(--ink)' }}>
                    CAMA VIP 03 ($) {!editingEnabledSpecialZones.vip && '(Inactiva)'}
                  </label>
                  <input
                    type="number"
                    value={editingPrices['vip-3'] || ''}
                    onChange={(e) => setEditingPrices({ ...editingPrices, 'vip-3': Number(e.target.value) })}
                  />
                </div>
                <div style={{ opacity: editingEnabledSpecialZones.vip ? 1 : 0.55 }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, marginBottom: '4px', color: 'var(--ink)' }}>
                    CAMA VIP 04 ($) {!editingEnabledSpecialZones.vip && '(Inactiva)'}
                  </label>
                  <input
                    type="number"
                    value={editingPrices['vip-4'] || ''}
                    onChange={(e) => setEditingPrices({ ...editingPrices, 'vip-4': Number(e.target.value) })}
                  />
                </div>
                <div style={{ opacity: editingEnabledSpecialZones.candela ? 1 : 0.55 }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, marginBottom: '4px', color: 'var(--ink)' }}>
                    Candela ($) {!editingEnabledSpecialZones.candela && '(Inactiva)'}
                  </label>
                  <input
                    type="number"
                    value={editingPrices.candela || ''}
                    onChange={(e) => setEditingPrices({ ...editingPrices, candela: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, marginBottom: '4px', color: 'var(--ink)' }}>Backstage ($)</label>
                  <input
                    type="number"
                    value={editingPrices.backstage || ''}
                    onChange={(e) => setEditingPrices({ ...editingPrices, backstage: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--line-soft)' }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setEditingStage(null)}
                  disabled={savingPrices}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ border: '1px solid var(--bronze)', color: 'var(--bronze)' }}
                  onClick={() => handleSaveStagePrices(false)}
                  disabled={savingPrices}
                >
                  {savingPrices ? 'Guardando...' : 'Guardar Precios (Pre-configurar)'}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleSaveStagePrices(true)}
                  disabled={savingPrices}
                >
                  {savingPrices ? 'Guardando...' : 'Guardar y Activar Ahora'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ── AdminPrefixDropdown Component ─────────────────────────────────────────────
function AdminPrefixDropdown({
  value,
  onChange,
  currentLocale,
}: {
  value: string;
  onChange: (v: string) => void;
  currentLocale: 'es' | 'en';
}) {
  const [open, setOpen] = useState(false);
  const [filterText, setFilterText] = useState('');

  useEffect(() => {
    if (!open) return;
    const clickHandler = () => setOpen(false);
    document.addEventListener('click', clickHandler);
    return () => document.removeEventListener('click', clickHandler);
  }, [open]);

  useEffect(() => {
    if (!open) setFilterText('');
  }, [open]);

  const selectedCountry = sortedCountries.find((c) => `+${c.phoneCode.replace(/\s+/g, '')}` === value) || sortedCountries[0];
  const selectedEmoji = getFlagEmoji(selectedCountry.iso2);

  const filteredCountries = sortedCountries.filter((c) => {
    const term = filterText.toLowerCase();
    const name = currentLocale === 'en' ? c.nameEN : c.nameES;
    return (
      name.toLowerCase().includes(term) ||
      c.phoneCode.toLowerCase().includes(term)
    );
  });

  return (
    <div style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(!open);
        }}
        style={{
          width: '100%',
          padding: '9px 11px',
          background: '#fff',
          border: '1px solid var(--line)',
          borderRadius: 'var(--r-control)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '13.5px',
          color: 'var(--ink)',
          cursor: 'pointer',
        }}
      >
        <span>
          {selectedEmoji} {currentLocale === 'en' ? selectedCountry.nameEN : selectedCountry.nameES} ({value})
        </span>
        <span style={{ fontSize: '10px', color: 'var(--ink-3)' }}>▼</span>
      </button>

      {open && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            marginTop: '4px',
            background: '#fff',
            border: '1px solid var(--line)',
            borderRadius: 'var(--r-control)',
            boxShadow: 'var(--shadow)',
            zIndex: 50,
            maxHeight: '220px',
            overflowY: 'auto',
          }}
        >
          <div style={{ padding: '6px', borderBottom: '1px solid var(--line-soft)', position: 'sticky', top: 0, background: '#fff' }}>
            <input
              type="text"
              placeholder="Buscar país..."
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              style={{ fontSize: '12px', padding: '6px 8px' }}
              autoFocus
            />
          </div>
          {filteredCountries.length > 0 ? (
            filteredCountries.map((c) => {
              const emoji = getFlagEmoji(c.iso2);
              const code = `+${c.phoneCode.replace(/\s+/g, '')}`;
              const name = currentLocale === 'en' ? c.nameEN : c.nameES;
              return (
                <button
                  key={c.iso2}
                  type="button"
                  onClick={() => {
                    onChange(code);
                    setOpen(false);
                  }}
                  style={{
                    display: 'block',
                    width: '100%',
                    padding: '8px 12px',
                    textAlign: 'left',
                    fontSize: '12.5px',
                    border: 0,
                    background: 'none',
                    cursor: 'pointer',
                    color: 'var(--ink)',
                  }}
                >
                  {emoji} {name} ({code})
                </button>
              );
            })
          ) : (
            <div style={{ padding: '10px', textAlign: 'center', fontSize: '12px', color: 'var(--ink-3)' }}>
              Sin resultados
            </div>
          )}
        </div>
      )}
    </div>
  );
}
