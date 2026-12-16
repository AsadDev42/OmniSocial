const JSZip = require('jszip');
const {METRICS, reportMetrics, reportScopeLabels} = require('./analytics-report');

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const MAX_XLSX_ROWS = 5000;
const EXCEL_SAFE_INTEGER = 999999999999999;
// Use only the internal package parts documented by SpreadsheetML.
const SML = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PKG = 'http://schemas.openxmlformats.org/package/2006/relationships';
const TYPES = 'http://schemas.openxmlformats.org/package/2006/content-types';
const PART = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const A1 = 'ABCDEFGH';
const NORMAL = 0, HEADER = 1, TITLE = 2, INTEGER = 3, WRAP = 4;

function text(value) {
  return String(value)
    // Escape the lead underscore of a literal Excel ST_Xstring sequence.
    .replace(/_(?=x[\da-f]{4}_)/gi,'_x005F_')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\uD800-\uDFFF\uFFFE\uFFFF]/gu,'\uFFFD')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\r/g,'&#13;');
}

function cell(ref, value, style) {
  // What is unknown is a real empty cell, not a string or a numeric zero.
  if (value == null) return '';
  if (Number.isSafeInteger(value) && Math.abs(value) <= EXCEL_SAFE_INTEGER)
    return '<c r="'+ref+'" s="'+INTEGER+'" t="n"><v>'+value+'</v></c>';
  // Never let an account, search or profile label be interpreted as formula
  // code, and keep large exact totals out of Excel's 15-digit numeric limit.
  return '<c r="'+ref+'" s="'+style+'" t="inlineStr"><is><t xml:space="preserve">'+text(value)+'</t></is></c>';
}

function worksheet(rows, widths, {filter=false, merges=[]}={}) {
  const range='A1:'+A1[widths.length-1]+rows.length;
  const freeze=filter
    ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>'+
      '<selection pane="bottomLeft" activeCell="A2" sqref="A2"/>'
    : '';
  const cols=widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('');
  const data=rows.map(({values,style=NORMAL,styles=[],height},i)=>{
    const line=i+1;
    return '<row r="'+line+'"'+(height?' ht="'+height+'" customHeight="1"':'')+'>'+
      values.map((v,col)=>cell(A1[col]+line,v,styles[col]??style)).join('')+'</row>';
  }).join('');
  return XML+'<worksheet xmlns="'+SML+'"><dimension ref="'+range+'"/>'+
    '<sheetViews><sheetView workbookViewId="0">'+freeze+'</sheetView></sheetViews>'+
    '<sheetFormatPr defaultRowHeight="17"/><cols>'+cols+'</cols><sheetData>'+data+'</sheetData>'+
    (filter?'<autoFilter ref="'+range+'"/>':'')+
    (merges.length?'<mergeCells count="'+merges.length+'">'+merges.map(ref=>'<mergeCell ref="'+ref+'"/>').join('')+'</mergeCells>':'')+
    '</worksheet>';
}

function stylePart() {
  return XML+'<styleSheet xmlns="'+SML+'">'+
    '<fonts count="3"><font><sz val="11"/><color rgb="FF17171A"/><name val="Calibri"/></font>'+
      '<font><b/><sz val="11"/><color rgb="FF17171A"/><name val="Calibri"/></font>'+
      '<font><b/><sz val="18"/><color rgb="FF6D28D9"/><name val="Calibri"/></font></fonts>'+
    '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'+
      '<fill><patternFill patternType="solid"><fgColor rgb="FFEDE8F7"/><bgColor indexed="64"/></patternFill></fill></fills>'+
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'+
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+
    '<cellXfs count="5"><xf xfId="0" numFmtId="0" fontId="0" fillId="0" borderId="0"/>'+
      '<xf xfId="0" numFmtId="0" fontId="1" fillId="2" borderId="0" applyFont="1" applyFill="1"/>'+
      '<xf xfId="0" numFmtId="0" fontId="2" fillId="0" borderId="0" applyFont="1"/>'+
      '<xf xfId="0" numFmtId="3" fontId="0" fillId="0" borderId="0" applyNumberFormat="1"/>'+
      '<xf xfId="0" numFmtId="0" fontId="0" fillId="0" borderId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs>'+
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'+
    '</styleSheet>';
}

const rel=(id,type,target)=>'<Relationship Id="rId'+id+'" Type="'+REL+'/'+type+'" Target="'+target+'"/>';
const relationships=items=>XML+'<Relationships xmlns="'+PKG+'">'+items.join('')+'</Relationships>';
const override=(path,part)=>'<Override PartName="/xl/'+path+'" ContentType="'+PART+part+'+xml"/>';
const line=(...values)=>({values});
const note=value=>({values:[value],style:WRAP,height:28});

async function excelReport(rows,scope) {
  const {q,sort,from,to}=scope;
  const {platformLabel,accountLabel}=reportScopeLabels(rows,scope);
  const rollup=reportMetrics(rows);
  const overview=[
    {values:['OmniSocial performance report'],style:TITLE,height:29},
    line(),
    line('Platform',platformLabel),
    line('Account',accountLabel),
    line('Dates',(from?from+' to ':'Through ')+to+' (Karachi time)'),
    line('Order',({new:'Newest',followers:'Followers',reach:'Reach'})[sort]),
    line('Observations',rows.length),
    line('Search',q||'None'),
    line(),
    {values:['Latest recorded metric','Total','Reporting groups','Total groups'],style:HEADER,height:21},
    ...rollup.metrics.map(m=>line(m.label,m.total,m.reporting,m.groups)),
    note('Each group contributes its latest matching observation. Reach, engagement and posts are 7-day snapshots, not period totals.'),
    note('Personal server records only. No provider was refreshed or verified. Blank means not recorded; 0 means zero was recorded.'),
  ];
  if(rollup.excludedTotals) overview.push(note('Overlapping platform totals remain in Observations and are excluded from the overview totals.'));
  if(rollup.metrics.some(m=>m.total>EXCEL_SAFE_INTEGER))
    overview.push(note('Totals beyond Excel’s 15-digit numeric precision are preserved as exact text.'));
  const merges=['A1:D1','B3:D3','B4:D4','B5:D5','B8:D8'];
  for(let i=15;i<=overview.length;i++) merges.push('A'+i+':D'+i);
  for(const i of [3,7]){
    overview[i].styles=[NORMAL,WRAP];
    overview[i].height=Math.max(17,16*Math.ceil(Array.from(overview[i].values[1]).length/76));
  }

  const observations=[
    {values:['Date','Platform','Account',...METRICS.map(([,label])=>label),'Source'],style:HEADER,height:21},
    ...rows.map(r=>({
      values:[r.date,r.platform,r.account||'Platform total',...METRICS.map(([key])=>r[key]),r.source],
      styles:[NORMAL,NORMAL,WRAP],height:Math.max(17,16*Math.ceil(Array.from(r.account||'').length/32)),
    })),
  ];
  const zip = new JSZip();
  const parts = {
    '[Content_Types].xml':XML+'<Types xmlns="'+TYPES+'">'+
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'+
      '<Default Extension="xml" ContentType="application/xml"/>'+
      override('workbook.xml','sheet.main')+override('styles.xml','styles')+
      override('worksheets/sheet1.xml','worksheet')+override('worksheets/sheet2.xml','worksheet')+'</Types>',
    '_rels/.rels':relationships([rel(1,'officeDocument','xl/workbook.xml')]),
    'xl/workbook.xml':XML+'<workbook xmlns="'+SML+'" xmlns:r="'+REL+'"><bookViews><workbookView activeTab="0"/></bookViews>'+
      '<sheets><sheet name="Overview" sheetId="1" r:id="rId1"/><sheet name="Observations" sheetId="2" r:id="rId2"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':relationships([
      rel(1,'worksheet','worksheets/sheet1.xml'),rel(2,'worksheet','worksheets/sheet2.xml'),rel(3,'styles','styles.xml'),
    ]),
    'xl/styles.xml':stylePart(),
    'xl/worksheets/sheet1.xml':worksheet(overview,[29,32,21,17],{merges}),
    'xl/worksheets/sheet2.xml':worksheet(observations,[14,25,38,22,22,22,22,17],{filter:true}),
  };
  for(const [filename,content] of Object.entries(parts)) zip.file(filename,content,{createFolders:false});
  return zip.generateAsync({type:'nodebuffer',compression:'DEFLATE',compressionOptions:{level:4}});
}

module.exports = {XLSX_TYPE, MAX_XLSX_ROWS, excelReport};
