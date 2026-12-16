const PptxGenJS = require('pptxgenjs');
const {METRICS, reportMetrics} = require('./analytics-report');

const PPTX_TYPE = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
const MAX_PPTX_ROWS = 240;
const C = {page:'F7F7F5', ink:'17171A', muted:'505055', accent:'6D28D9',
  rule:'DAD9DF', header:'EDECF0', alternate:'F2F1F4'};
const DETAIL_HEIGHT = 4.55;
const X = 0.65, WIDTH = 12.03, FONT = 'Arial';
const sourceLabels = new Map([
  ['manual','Manual record'], ['api','Provider record'], ['mcp','MCP record'],
  ['bulkpublish','BulkPublish record'], ['upload-post','Upload-Post record'], ['postfast','PostFast record'],
]);
const DISPLAY_ORDER = {new:'Newest',followers:'Followers',reach:'Reach'};
const HEADERS = ['Date','Platform','Account',...METRICS.map(([,label])=>label),'Source'];
const COLS = [1.14, 1.56, 3.25, 1.10, 1.10, 1.27, 0.96, 1.65];

function displayText(value) {
  // The library escapes the remaining XML punctuation. Do not convert text to
  // hyperlinks, OOXML fragments, whole HTML tables, or remote-media objects.
  return String(value ?? '—').replace(/[\p{Cc}\p{Zl}\p{Zp}\u202A-\u202E\u2066-\u2069\uD800-\uDFFF\uFFFE\uFFFF]/gu,' ');
}
function body(slide,text,y,h,fontSize,options={}) {
  slide.addText(displayText(text),{x:X,y,w:WIDTH,h,margin:0,fontFace:FONT,fontSize,
    color:C.ink,valign:'mid',...options});
}
function footer(slide,num,count) {
  body(slide,'OmniSocial  ·  Personal Analytics',7.02,0.23,9,{color:C.muted,w:8});
  body(slide,num+' / '+count,7.02,0.23,9,{color:C.muted,x:10.65,w:2.03,align:'right'});
}
function nativeTable(slide,head,rows,options) {
  const {y,colW,heights,numeric}=options;
  const cells=[head,...rows].map((row,r)=>row.map((cell,c)=>({
    text:displayText(cell),
    options:{
      align:numeric.includes(c)?'right':'left',bold:r===0,
      fill:{color:r===0?C.header:r%2===0?C.alternate:C.page},
    }
  })));
  slide.addTable(cells,{x:X,y,w:WIDTH,h:heights.reduce((a,b)=>a+b,0),colW,
    rowH:heights,fontFace:FONT,fontSize:11,margin:[4,6,4,6],color:C.ink,valign:'mid',
    border:{type:'solid',pt:0.5,color:C.rule},autoPage:false});
}
function paginate(rows) {
  const chunks=[];
  let page=[], available=DETAIL_HEIGHT;
  for(const row of rows) {
    // Reserve wrapped height for long legacy account names. Small reports
    // remain compact; every detail page repeats the full header.
    const name=displayText(row.account);
    const accountLines=Math.ceil(Array.from(name).length/20);
    const platformLines=displayText(row.platform).length>16?2:1;
    const height=0.22+0.20*Math.max(accountLines,platformLines);
    if(page.length && height > available) {
      chunks.push(page);page=[];available=DETAIL_HEIGHT;
    }
    page.push({row,height});available-=height;
  }
  if(page.length) chunks.push(page);
  return chunks;
}

async function powerpointReport(rows,{platform,account,q,sort,from,to}) {
  const doc=new PptxGenJS();
  doc.layout='LAYOUT_WIDE';
  doc.title='OmniSocial performance report';
  doc.author='OmniSocial';
  doc.subject='Personal Analytics from saved server records';
  doc.lang='en-US';

  const pages=paginate(rows), count=pages.length+1;
  const summary=doc.addSlide();
  summary.background={color:C.page};
  body(summary,'OmniSocial performance report',0.52,0.60,32,{bold:true});
  body(summary,(platform || 'All platforms')+' · '+
    (account===undefined?'All accounts and platform totals':rows[0].account || 'Platform total'),
    1.26,0.64,17,{color:C.accent,bold:true});
  body(summary,(from ? from+' to ' : 'Through ')+to+' (Karachi time)',1.99,0.27,13);
  if(q) body(summary,'Search: '+q,2.34,0.53,12,{color:C.muted});
  body(summary,rows.length+(rows.length===1?' observation':' observations')+' · Order: '+DISPLAY_ORDER[sort],
    q?2.97:2.44,0.28,12,{color:C.muted});
  const rollup=reportMetrics(rows);
  nativeTable(summary,['Latest recorded metric','Total','Groups reporting'],rollup.metrics.map(m=>[
    m.label,m.total,m.reporting+' of '+m.groups,
  ]),{y:3.55,colW:[5.21,3.21,3.61],heights:[0.40,0.42,0.42,0.42,0.42],numeric:[1,2]});
  body(summary,'Each group contributes its latest matching observation. Reach, engagement and posts are 7-day snapshots, not period totals.',
    5.85,0.46,12,{color:C.muted});
  if(rollup.excludedTotals) body(summary,'Overlapping platform totals stay in the observations and are excluded from the summary.',
    6.34,0.45,12,{color:C.muted});
  footer(summary,1,count);

  let seen=0;
  pages.forEach((page,i)=>{
    const slide=doc.addSlide();
    slide.background={color:C.page};
    body(slide,'Observations and sources',0.49,0.53,28,{bold:true});
    body(slide,'Rows '+(seen+1)+'–'+(seen+page.length)+' of '+rows.length,1.11,0.29,13,{color:C.accent,bold:true});
    nativeTable(slide,HEADERS,page.map(({row:r})=>[
      r.date,r.platform,r.account || 'Platform total',...METRICS.map(([key])=>r[key]),
      sourceLabels.get(r.source) || 'Unspecified record',
    ]),{y:1.53,colW:COLS,heights:[0.39,...page.map(item=>item.height)],numeric:[3,4,5,6]});
    body(slide,'No provider was refreshed or verified. A dash means not recorded; 0 means zero was recorded.',
      6.70,0.25,10,{color:C.muted});
    footer(slide,i+2,count);
    seen+=page.length;
  });
  return doc.write({outputType:'nodebuffer',compression:true});
}

module.exports = {MAX_PPTX_ROWS, PPTX_TYPE, powerpointReport};
