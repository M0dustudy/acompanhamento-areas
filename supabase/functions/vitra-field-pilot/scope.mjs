// Read-only access scope for the existing operational modules. No database grants.
const KEYS=["field","harvest","paused","finished"];
const MODULE={acomp:"field",colh:"harvest",pausa:"paused",fim:"finished",formacao:"field"};
export function allowedModules(profile){
 if(profile?.enabled!==true||!["master","member"].includes(profile.role))return [];
 return KEYS.filter(k=>profile.role==="master"||profile.module_access?.[k]!==false);
}
export const scopeKey=keys=>KEYS.filter(k=>keys.includes(k)).join("|");
export const fullScope=keys=>KEYS.every(k=>keys.includes(k));
const norm=s=>String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
const id=s=>String(s||"").replace(/\D/g,"");
const variety=s=>{const v=norm(s);return ["arra cherry","cherry crush","arra cherry crush"].includes(v)?"arra cherry crush":v.replace(/^brs\s+/,"")};
const dateKey=s=>String(s||"").slice(0,10).split("/").reverse().join("-");
export function parseOfficial(html){
 const g=html.match(/const groups=(\{.*?\});/),a=html.match(/const A=(\{.*?\});\n\/\/ Data original de colheita/s);
 if(!g||!a)throw Error("Catálogo oficial indisponível.");
 const groups=JSON.parse(g[1]),A=JSON.parse(a[1]);
 if(!groups||!A||!Object.values(groups).every(Array.isArray))throw Error("Catálogo inválido.");
 return {groups,A};
}
export function resolveSource(row,A){
 const root=A[row.area];if(!root)return null;
 const cycles=[root,...(root.cycleHistory||[]).map(x=>x.data)].filter(x=>x&&variety(x.v)===variety(row.variety)&&!!x.formationStatus===!!row.formation);
 const existing=[];
 for(const a of cycles)for(const [i,m] of Object.entries(a.fieldReportHistory||{}))if(id(m.id)&&id(m.id)===row.id)existing.push({a,index:Number(i),match:"id"});
 if(existing.length===1)return existing[0];if(existing.length>1)return null;
 for(const a of cycles)for(const [i,m] of Object.entries(a.fieldReportHistory||{}))if(m.date===row.date)existing.push({a,index:Number(i),match:"date"});
 if(existing.length===1)return existing[0];if(existing.length>1)return null;
 const eligible=cycles.filter(a=>!!a.formationStatus===!!row.formation&&(row.formation?row.date===a.formationDate:[a.f,a.originalHarvestDate].includes(row.forecast))&&(!a.poda||dateKey(row.date)>=dateKey(a.poda)));
 return eligible.length===1?{a:eligible[0],index:null,match:"cycle"}:null;
}
export function rowModule(row,catalog,events){
 const root=catalog.A[row.area],link=resolveSource(row,catalog.A);
 if(!root||!link)return null;
 if(link.a!==root)return link.a.formationStatus?null:"finished";
 const assigned=Object.entries(catalog.groups).filter(([,codes])=>codes.includes(row.area)).map(([k])=>k);
 if(assigned.length!==1)return null;
 if(root.formationStatus)return assigned[0]==="formacao"?"field":null;
 const floor=root.cycleOpenedAfterEvent??0;if(!Number.isSafeInteger(floor)||floor<0)return null;
 const latest=events.filter(e=>e.area===row.area&&Number.isSafeInteger(e.id)&&e.id>floor).sort((a,b)=>b.id-a.id)[0];
 if(latest&&![latest.from_status,latest.to_status].includes(assigned[0]))return null;
 return MODULE[latest?.to_status||assigned[0]]||null;
}
export function permittedRows(rows,keys,catalog,events){
 if(fullScope(keys))return rows;
 if(!keys.length||!catalog||!Array.isArray(events))return [];
 return rows.filter(r=>keys.includes(rowModule(r,catalog,events)));
}

// Compare evaluation content, excluding photo arrays and acquisition metadata.
const equal=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
const comments=p=>Object.entries(p.answers||{}).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,v?.answer||"",v?.comment||""]);
export function contentFlags(current,baseline){
 if(!baseline)throw Error("Revisão original indisponível.");
 return {summary:!equal([current.summary,current.classes,current.total,current.potential],[baseline.summary,baseline.classes,baseline.total,baseline.potential]),damage:!equal([current.damage,current.unquantified],[baseline.damage,baseline.unquantified]),comments:!equal(comments(current),comments(baseline))};
}
