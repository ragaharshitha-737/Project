const state={
  incidents:[
    {id:"INC-2026-024",caller:"Amit Das",phone:"98XXXXXX21",type:"Medical Emergency",location:"Saheed Nagar, Bhubaneswar",time:"10:42 AM",priority:"High",description:"Person requiring urgent medical assistance.",status:"Pending",unit:""},
    {id:"INC-2026-023",caller:"Riya Patnaik",phone:"98XXXXXX35",type:"Road Accident",location:"Rasulgarh Square, Bhubaneswar",time:"10:18 AM",priority:"High",description:"Two-wheeler collision reported.",status:"Dispatched",unit:"AMB-02"},
    {id:"INC-2026-022",caller:"S. Mohanty",phone:"97XXXXXX10",type:"Fire",location:"Mancheswar Industrial Estate",time:"09:56 AM",priority:"Medium",description:"Smoke reported near a storage building.",status:"Pending",unit:""},
    {id:"INC-2026-021",caller:"Demo Caller",phone:"90XXXXXX11",type:"Police Assistance",location:"Unit 4, Bhubaneswar",time:"09:20 AM",priority:"Low",description:"Request for local police assistance.",status:"Resolved",unit:"POL-01"},
    {id:"INC-2026-020",caller:"K. Sahu",phone:"96XXXXXX42",type:"Medical Emergency",location:"Old Town, Bhubaneswar",time:"08:45 AM",priority:"Medium",description:"Medical support requested.",status:"Dispatched",unit:"AMB-01"}
  ],
  units:[
    {id:"AMB-01",service:"Ambulance",location:"Capital Hospital",personnel:"2 EMTs",status:"Busy"},
    {id:"AMB-02",service:"Ambulance",location:"AIIMS Bhubaneswar",personnel:"2 EMTs",status:"Busy"},
    {id:"AMB-03",service:"Ambulance",location:"Unit 6",personnel:"2 EMTs",status:"Available"},
    {id:"AMB-04",service:"Ambulance",location:"Patia",personnel:"2 EMTs",status:"Available"},
    {id:"FIR-01",service:"Fire",location:"Fire Station, Saheed Nagar",personnel:"5 Firefighters",status:"Available"},
    {id:"FIR-02",service:"Fire",location:"Mancheswar",personnel:"5 Firefighters",status:"Available"},
    {id:"POL-01",service:"Police",location:"Capital Police Station",personnel:"3 Officers",status:"Busy"},
    {id:"POL-02",service:"Police",location:"Khandagiri",personnel:"3 Officers",status:"Available"},
    {id:"POL-03",service:"Police",location:"Chandrasekharpur",personnel:"3 Officers",status:"Available"},
    {id:"POL-04",service:"Police",location:"Laxmisagar",personnel:"3 Officers",status:"Available"}
  ],
  logs:[
    {time:"10:42 AM",operator:"Call Receiver",activity:"New incident registered",ref:"INC-2026-024"},
    {time:"10:18 AM",operator:"Dispatcher",activity:"Ambulance unit assigned",ref:"INC-2026-023"},
    {time:"09:56 AM",operator:"Call Receiver",activity:"New incident registered",ref:"INC-2026-022"},
    {time:"09:20 AM",operator:"Dispatcher",activity:"Incident marked resolved",ref:"INC-2026-021"},
    {time:"08:45 AM",operator:"System",activity:"Workspace session started",ref:"SESSION-001"}
  ],
  nextId:25
};
const titles={
 dashboard:["Dashboard","Overview of calls, incidents and response resources."],
 receiver:["Call Receiver","Register incoming calls and forward incident details."],
 dispatcher:["Dispatcher","Review incidents and assign available response units."],
 units:["Available Units","Monitor response unit availability and service status."],
 incidents:["Incident History","Review incident records stored in the workspace."],
 logs:["Activity Logs","Track actions performed in this session."],
 settings:["Settings","Manage your account details and workspace preferences."]
};
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const defaults={name:"System Administrator",email:"admin@example.com"};
let activePassword="admin123";
function safe(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2600);}
function applyTheme(theme){document.body.classList.toggle("dark",theme==="dark");$("#themeSelect").value=theme;localStorage.setItem("uers-theme",theme);}
function loadPreferences(){
 const theme=localStorage.getItem("uers-theme")||"light";applyTheme(theme);
 const profile=JSON.parse(localStorage.getItem("uers-profile")||"null")||defaults;
 $("#profileName").value=profile.name;$("#profileEmail").value=profile.email;$("#headerUser").textContent=profile.name;
 $("#incidentAlerts").checked=localStorage.getItem("uers-incident-alerts")!=="false";
 $("#dispatchAlerts").checked=localStorage.getItem("uers-dispatch-alerts")!=="false";
}
function enterApplication(username){
 $("#headerUser").textContent=username||"System Administrator";
 $("#loginScreen").classList.add("hidden");$("#application").classList.remove("hidden");
 loadPreferences();renderAll();
}
$("#loginForm").addEventListener("submit",e=>{
 e.preventDefault();
 const username=$("#loginUsername").value.trim(),password=$("#loginPassword").value;
 if(!username||!password)return;
 // Frontend-only demonstration: this is not secure authentication.
 enterApplication(username);toast("Welcome. Workspace opened.");e.currentTarget.reset();
});
$("#logoutButton").addEventListener("click",()=>{
 $("#application").classList.add("hidden");$("#loginScreen").classList.remove("hidden");$("#loginPassword").value="";$("#loginUsername").value="";toast("You have signed out.");
});
function log(activity,ref){state.logs.unshift({time:new Date().toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"}),operator:$("#headerUser").textContent,activity,ref});}
function navigate(page){
 if(!titles[page])return;
 $$(".page").forEach(p=>p.classList.toggle("active",p.id===`page-${page}`));
 $$(".nav-link").forEach(n=>n.classList.toggle("active",n.dataset.page===page));
 $("#pageTitle").textContent=titles[page][0];$("#pageSubtitle").textContent=titles[page][1];
 $("#sidebar").classList.remove("open");renderAll();
}
function priorityClass(p){return `priority-${p.toLowerCase()}`;}
function pill(s){return `<span class="pill pill-${s.toLowerCase()}">${safe(s)}</span>`;}
function renderDashboard(){
 $("#statTotal").textContent=19+state.incidents.length;
 $("#statActive").textContent=state.incidents.filter(i=>i.status!=="Resolved").length;
 $("#statAvailable").textContent=state.units.filter(u=>u.status==="Available").length;
 $("#statCalls").textContent=7+state.incidents.length;
 $("#recentIncidentRows").innerHTML=state.incidents.slice(0,5).map(i=>`<tr><td><strong>${safe(i.id)}</strong></td><td>${safe(i.type)}</td><td>${safe(i.location)}</td><td class="priority ${priorityClass(i.priority)}">${safe(i.priority)}</td><td>${pill(i.status)}</td></tr>`).join("");
}
function renderUnits(){
 const q=($("#unitSearch")?.value||"").toLowerCase(),f=$("#unitFilter")?.value||"All";
 const rows=state.units.filter(u=>(f==="All"||u.service===f)&&`${u.id} ${u.location} ${u.service}`.toLowerCase().includes(q));
 $("#unitRows").innerHTML=rows.length?rows.map(u=>`<tr><td><strong>${safe(u.id)}</strong></td><td>${safe(u.service)}</td><td>${safe(u.location)}</td><td>${safe(u.personnel)}</td><td>${pill(u.status)}</td></tr>`).join(""):`<tr><td colspan="5" class="empty-state">No matching units found.</td></tr>`;
}
function renderIncidents(){
 const q=($("#incidentSearch")?.value||"").toLowerCase(),f=$("#incidentFilter")?.value||"All";
 const rows=state.incidents.filter(i=>(f==="All"||i.status===f)&&`${i.id} ${i.caller} ${i.type} ${i.location}`.toLowerCase().includes(q));
 $("#incidentRows").innerHTML=rows.length?rows.map(i=>`<tr><td><strong>${safe(i.id)}</strong></td><td>${safe(i.caller)}</td><td>${safe(i.type)}</td><td>${safe(i.location)}</td><td>${safe(i.time)}</td><td class="priority ${priorityClass(i.priority)}">${safe(i.priority)}</td><td>${pill(i.status)}</td></tr>`).join(""):`<tr><td colspan="7" class="empty-state">No matching incidents found.</td></tr>`;
}
function renderLogs(){$("#logRows").innerHTML=state.logs.map(l=>`<tr><td>${safe(l.time)}</td><td>${safe(l.operator)}</td><td>${safe(l.activity)}</td><td><strong>${safe(l.ref)}</strong></td></tr>`).join("");}
function updateUnitOptions(){
 const service=$("#dispatchService").value,available=state.units.filter(u=>u.status==="Available"&&u.service===service);
 $("#dispatchUnit").innerHTML=available.length?`<option value="">Select unit</option>${available.map(u=>`<option value="${safe(u.id)}">${safe(u.id)} — ${safe(u.location)}</option>`).join("")}`:`<option value="">No available units</option>`;
}
function renderDispatcher(){
 const pending=state.incidents.filter(i=>i.status==="Pending");
 $("#pendingList").innerHTML=pending.length?pending.map(i=>`<div class="pending-item"><div class="pending-main"><strong>${safe(i.id)} · ${safe(i.type)}</strong><small>${safe(i.location)} · Priority: ${safe(i.priority)}</small></div><button type="button" data-select-incident="${safe(i.id)}">Select</button></div>`).join(""):`<div class="empty-state">There are no pending incidents.</div>`;
 const select=$("#dispatchIncident"),prev=select.value;
 select.innerHTML=pending.length?pending.map(i=>`<option value="${safe(i.id)}">${safe(i.id)} — ${safe(i.type)}</option>`).join(""):`<option value="">No pending incidents</option>`;
 if(pending.some(i=>i.id===prev))select.value=prev;updateUnitOptions();
}
function renderAll(){renderDashboard();renderUnits();renderIncidents();renderLogs();renderDispatcher();}
document.addEventListener("click",e=>{
 const nav=e.target.closest("[data-page]");if(nav){e.preventDefault();navigate(nav.dataset.page);return;}
 const go=e.target.closest("[data-go]");if(go){navigate(go.dataset.go);return;}
 const pick=e.target.closest("[data-select-incident]");if(pick){$("#dispatchIncident").value=pick.dataset.selectIncident;toast("Incident selected for dispatch.");}
});
$("#menuToggle").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
$("#unitSearch").addEventListener("input",renderUnits);$("#unitFilter").addEventListener("change",renderUnits);
$("#incidentSearch").addEventListener("input",renderIncidents);$("#incidentFilter").addEventListener("change",renderIncidents);
$("#dispatchService").addEventListener("change",updateUnitOptions);
$("#callForm").addEventListener("submit",e=>{
 e.preventDefault();const f=new FormData(e.currentTarget),now=new Date();
 const item={id:`INC-2026-${String(state.nextId++).padStart(3,"0")}`,caller:f.get("caller").trim(),phone:f.get("phone").trim(),type:f.get("type"),location:f.get("location").trim(),time:now.toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"}),priority:f.get("priority"),description:f.get("description").trim(),status:"Pending",unit:""};
 state.incidents.unshift(item);log("New incident registered",item.id);e.currentTarget.reset();renderAll();
 if($("#incidentAlerts").checked)toast(`${item.id} saved and forwarded to dispatch.`);navigate("dispatcher");
});
$("#dispatchForm").addEventListener("submit",e=>{
 e.preventDefault();const f=new FormData(e.currentTarget),incident=state.incidents.find(i=>i.id===f.get("incident")),unit=state.units.find(u=>u.id===f.get("unit"));
 if(!incident||!unit||unit.status!=="Available"){toast("Select a pending incident and an available unit.");return;}
 incident.status="Dispatched";incident.unit=unit.id;unit.status="Busy";log(`${unit.service} unit ${unit.id} assigned`,incident.id);e.currentTarget.reset();renderAll();
 if($("#dispatchAlerts").checked)toast(`Unit ${unit.id} assigned to ${incident.id}.`);
});
$("#themeSelect").addEventListener("change",e=>{applyTheme(e.target.value);toast(`${e.target.value==="dark"?"Dark":"Light"} mode enabled.`);});
$("#profileForm").addEventListener("submit",e=>{
 e.preventDefault();const profile={name:$("#profileName").value.trim(),email:$("#profileEmail").value.trim()};
 localStorage.setItem("uers-profile",JSON.stringify(profile));$("#headerUser").textContent=profile.name;log("Account profile updated","PROFILE");renderLogs();toast("Profile details saved.");
});
$("#incidentAlerts").addEventListener("change",e=>{localStorage.setItem("uers-incident-alerts",e.target.checked);toast("Notification preference updated.");});
$("#dispatchAlerts").addEventListener("change",e=>{localStorage.setItem("uers-dispatch-alerts",e.target.checked);toast("Notification preference updated.");});
$("#passwordForm").addEventListener("submit",e=>{
 e.preventDefault();const current=$("#currentPassword").value,next=$("#newPassword").value,confirm=$("#confirmPassword").value;
 if(current!==activePassword){toast("Current password does not match this preview session.");return;}
 if(next!==confirm){toast("New password and confirmation do not match.");return;}
 activePassword=next;e.currentTarget.reset();toast("Password updated for this preview session only.");
});
$("#currentDate").textContent=new Date().toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short",year:"numeric"});
// Restore appearance before login is shown; default sign-in is intentionally frontend-only.
applyTheme(localStorage.getItem("uers-theme")||"light");


// Reference road network for the Activity Logs graph (junctions and weights transcribed from the supplied screenshot).
const roadNodes = [
  {id:"railway",name:"Railway Station",x:105,y:115,type:"normal"},
  {id:"gate",name:"Gate Bazaar",x:300,y:100,type:"normal"},
  {id:"courtesy",name:"Courtesy Square",x:485,y:140,type:"normal"},
  {id:"bus",name:"Bus Stand",x:715,y:100,type:"medical"},
  {id:"pmec",name:"PMEC Campus",x:890,y:230,type:"fire"},
  {id:"giri",name:"Giri Road",x:145,y:300,type:"police"},
  {id:"town",name:"Town Hall",x:335,y:285,type:"normal"},
  {id:"mkcg",name:"MKCG Hospital",x:540,y:330,type:"medical"},
  {id:"lochapada",name:"Lochapada",x:755,y:385,type:"normal"},
  {id:"ring",name:"Ring Road",x:900,y:470,type:"normal"},
  {id:"aska",name:"Aska Road",x:110,y:495,type:"normal"},
  {id:"fire",name:"Fire Station",x:315,y:475,type:"fire"},
  {id:"market",name:"Market Yard",x:520,y:505,type:"normal"},
  {id:"police",name:"Police HQ",x:700,y:500,type:"police"}
];
const roadEdges = [
  ["railway","gate",2],["gate","courtesy",2.2],["courtesy","bus",2.5],["bus","pmec",1.8],
  ["pmec","lochapada",2.4],["lochapada","ring",1.9],["market","ring",2],["lochapada","police",2.1],
  ["market","police",2.4],["mkcg","lochapada",2.3],["bus","mkcg",2.6],["courtesy","mkcg",2],
  ["town","mkcg",2.1],["town","courtesy",1.7],["gate","town",1.6],["railway","giri",1.9],
  ["giri","town",2.2],["giri","aska",2.3],["aska","fire",2.6],["fire","market",2.2],
  ["town","fire",2.4],["mkcg","market",2]
];
function roadNode(id){return roadNodes.find(n=>n.id===id);}
function roadDistance(start,end){
 const dist=Object.fromEntries(roadNodes.map(n=>[n.id,Infinity]));
 const prev={},visited=new Set();dist[start]=0;
 while(visited.size<roadNodes.length){
   let current=null,best=Infinity;
   for(const n of roadNodes){if(!visited.has(n.id)&&dist[n.id]<best){best=dist[n.id];current=n.id;}}
   if(current===null||current===end)break;
   visited.add(current);
   for(const [a,b,w] of roadEdges){
     const next=a===current?b:b===current?a:null;
     if(next&&!visited.has(next)&&dist[current]+w<dist[next]){dist[next]=dist[current]+w;prev[next]=current;}
   }
 }
 if(!Number.isFinite(dist[end]))return null;
 const path=[];let at=end;while(at){path.unshift(at);if(at===start)break;at=prev[at];}
 return path[0]===start?{path,distance:dist[end]}:null;
}
function renderRoadGraph(route=[]){
 const svg=$("#roadGraph");if(!svg)return;
 const routeEdges=new Set(route.slice(1).map((id,i)=>[route[i],id].sort().join("|")));
 const routeNodes=new Set(route);
 const lineMarkup=roadEdges.map(([a,b,w])=>{
   const A=roadNode(a),B=roadNode(b),key=[a,b].sort().join("|"),active=routeEdges.has(key);
   const dx=B.x-A.x,dy=B.y-A.y,len=Math.hypot(dx,dy)||1;
   const mx=(A.x+B.x)/2+(dy/len)*13,my=(A.y+B.y)/2-(dx/len)*13;
   return `<g><line class="road-edge ${active?"route-edge":""}" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/><text class="edge-weight" x="${mx}" y="${my}">${w}</text></g>`;
 }).join("");
 const nodeMarkup=roadNodes.map(n=>{
   const ringType=n.type==="normal"?"":n.type;
   const active=routeNodes.has(n.id);
   return `<g class="graph-node" data-node="${n.id}" tabindex="0" role="button" aria-label="Choose ${n.name}"><circle class="node-ring ${ringType} ${active?"route-node":""}" cx="${n.x}" cy="${n.y}" r="17"/><text x="${n.x}" y="${n.y+39}">${n.name}</text></g>`;
 }).join("");
 svg.innerHTML=`${lineMarkup}${nodeMarkup}`;
 svg.querySelectorAll("[data-node]").forEach(el=>{
   const choose=()=>{const end=$("#graphEnd");if(end){end.value=el.dataset.node;findRoadRoute();}};
   el.addEventListener("click",choose);
   el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();choose();}});
 });
}
function findRoadRoute(){
 const start=$("#graphStart")?.value,end=$("#graphEnd")?.value,result=$("#graphResult");
 if(!start||!end||start===end){if(result)result.textContent="Choose two different junctions to calculate a route.";renderRoadGraph();return;}
 const answer=roadDistance(start,end);
 if(!answer){result.textContent="No connected route was found.";renderRoadGraph();return;}
 const names=answer.path.map(id=>roadNode(id).name);
 result.innerHTML=`<strong>Shortest route:</strong> ${names.join(" → ")}<br><strong>Total edge weight:</strong> ${answer.distance.toFixed(1)} units · <strong>Road segments:</strong> ${answer.path.length-1}`;
 renderRoadGraph(answer.path);
}
function initializeRoadGraph(){
 const start=$("#graphStart"),end=$("#graphEnd");if(!start||!end)return;
 const options=roadNodes.map(n=>`<option value="${n.id}">${n.name}</option>`).join("");
 start.innerHTML=options;end.innerHTML=options;start.value="railway";end.value="mkcg";
 $("#findRouteButton").addEventListener("click",findRoadRoute);
 $("#resetRouteButton").addEventListener("click",()=>{start.value="railway";end.value="mkcg";$("#graphResult").textContent="Select two junctions and calculate the shortest route. Edge weights are reproduced from the supplied graph screenshot.";renderRoadGraph();});
 renderRoadGraph();
}


initializeRoadGraph();
