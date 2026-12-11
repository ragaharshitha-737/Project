#!/usr/bin/env python3
"""UERS local demonstration backend. Python standard library + SQLite; no pip packages."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
from pathlib import Path
import sqlite3, json, threading, time, math, os, mimetypes

ROOT = Path(__file__).resolve().parent.parent
DB = ROOT / 'data' / 'uers.sqlite3'
HOST, PORT = '127.0.0.1', 8765

# Reference graph transcribed from the user's supplied diagram. Weights are illustrative units.
NODES = {
 'Railway Station':(19.314,84.794), 'Gate Bazaar':(19.312,84.800), 'Courtesy Square':(19.309,84.806),
 'Bus Stand':(19.315,84.812), 'PMEC Campus':(19.306,84.822), 'Giri Road':(19.306,84.795),
 'Town Hall':(19.305,84.802), 'MKCG Hospital':(19.302,84.810), 'Lochapada':(19.298,84.817),
 'Ring Road':(19.293,84.825), 'Aska Road':(19.297,84.793), 'Fire Station':(19.296,84.800),
 'Market Yard':(19.294,84.809), 'Police HQ':(19.290,84.816)
}
EDGES = [
 ('Railway Station','Gate Bazaar',2),('Gate Bazaar','Courtesy Square',2.2),('Courtesy Square','Bus Stand',2.5),('Bus Stand','PMEC Campus',1.8),
 ('PMEC Campus','Lochapada',2.4),('Lochapada','Ring Road',1.9),('Market Yard','Ring Road',2),('Lochapada','Police HQ',2.1),
 ('Market Yard','Police HQ',2.4),('MKCG Hospital','Lochapada',2.3),('Bus Stand','MKCG Hospital',2.6),('Courtesy Square','MKCG Hospital',2),
 ('Town Hall','MKCG Hospital',2.1),('Town Hall','Courtesy Square',1.7),('Gate Bazaar','Town Hall',1.6),('Railway Station','Giri Road',1.9),
 ('Giri Road','Town Hall',2.2),('Giri Road','Aska Road',2.3),('Aska Road','Fire Station',2.6),('Fire Station','Market Yard',2.2),
 ('Town Hall','Fire Station',2.4),('MKCG Hospital','Market Yard',2)
]

def connect():
    c=sqlite3.connect(DB, timeout=10); c.row_factory=sqlite3.Row; return c

def init_db():
    DB.parent.mkdir(exist_ok=True)
    with connect() as c:
        c.executescript('''
        CREATE TABLE IF NOT EXISTS incidents(id TEXT PRIMARY KEY, caller TEXT NOT NULL, phone TEXT NOT NULL, type TEXT NOT NULL, location TEXT NOT NULL, node TEXT NOT NULL, description TEXT, priority TEXT NOT NULL, status TEXT NOT NULL, unit TEXT, created REAL NOT NULL, updated REAL NOT NULL);
        CREATE TABLE IF NOT EXISTS vehicles(id TEXT PRIMARY KEY, service TEXT NOT NULL, node TEXT NOT NULL, status TEXT NOT NULL, incident_id TEXT, lat REAL, lon REAL);
        CREATE TABLE IF NOT EXISTS logs(id INTEGER PRIMARY KEY AUTOINCREMENT, created REAL NOT NULL, operator TEXT, activity TEXT NOT NULL, ref TEXT, incident_id TEXT, vehicle_id TEXT, status TEXT);
        ''')
        if c.execute('SELECT COUNT(*) FROM vehicles').fetchone()[0]==0:
            seed=[('A1','Ambulance','MKCG Hospital'),('A2','Ambulance','Bus Stand'),('P1','Police','Police HQ'),('P2','Police','Giri Road'),('F1','Fire','Fire Station'),('F2','Fire','PMEC Campus'),('D1','Disaster Response','Market Yard'),('R1','Rescue','Town Hall'),('O1','Other','Gate Bazaar')]
            for vid,svc,node in seed:
                lat,lon=NODES[node]; c.execute('INSERT INTO vehicles VALUES(?,?,?,?,?,?,?)',(vid,svc,node,'Available',None,lat,lon))
        if c.execute('SELECT COUNT(*) FROM logs').fetchone()[0]==0:
            log(c,'System','Backend initialized','SYSTEM',None,None,'Ready')

def log(c,operator,activity,ref,incident,vehicle,status):
    c.execute('INSERT INTO logs(created,operator,activity,ref,incident_id,vehicle_id,status) VALUES(?,?,?,?,?,?,?)',(time.time(),operator,activity,ref,incident,vehicle,status))

def shortest(start,end):
    if start not in NODES or end not in NODES: raise ValueError('Unknown graph junction')
    d={n:float('inf') for n in NODES}; prev={}; d[start]=0; todo=set(NODES)
    while todo:
        u=min(todo,key=lambda n:d[n])
        if d[u]==float('inf') or u==end: break
        todo.remove(u)
        for a,b,w in EDGES:
            v=b if a==u else a if b==u else None
            if v in todo and d[u]+w<d[v]: d[v]=d[u]+w; prev[v]=u
    if d[end]==float('inf'): return None
    path=[end]
    while path[-1]!=start: path.append(prev[path[-1]])
    path.reverse(); return {'path':path,'distance':round(d[end],2),'eta_minutes':max(1,round(d[end]*2.4))}

def service_for(kind):
    k=kind.lower()
    if 'medical' in k or 'accident' in k: return 'Ambulance'
    if 'fire' in k: return 'Fire'
    if 'police' in k or 'crime' in k: return 'Police'
    if 'disaster' in k: return 'Disaster Response'
    if 'rescue' in k: return 'Rescue'
    return 'Other'

def rowdict(r): return dict(r) if r else None

def snapshot():
    with connect() as c:
        incidents=[rowdict(r) for r in c.execute('SELECT * FROM incidents ORDER BY created DESC')]
        vehicles=[rowdict(r) for r in c.execute('SELECT * FROM vehicles ORDER BY id')]
        logs=[rowdict(r) for r in c.execute('SELECT * FROM logs ORDER BY id DESC LIMIT 150')]
    for x in incidents: x['created_at']=time.strftime('%Y-%m-%d %H:%M:%S',time.localtime(x.pop('created'))); x['updated_at']=time.strftime('%Y-%m-%d %H:%M:%S',time.localtime(x.pop('updated')))
    for x in logs: x['time']=time.strftime('%H:%M:%S',time.localtime(x.pop('created')))
    return {'incidents':incidents,'vehicles':vehicles,'logs':logs,'nodes':[{'name':n,'lat':v[0],'lon':v[1]} for n,v in NODES.items()],'edges':[{'from':a,'to':b,'weight':w} for a,b,w in EDGES]}

class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw): super().__init__(*a,directory=str(ROOT),**kw)
    def log_message(self,fmt,*args): print('[HTTP]',fmt%args)
    def send_json(self,obj,status=200):
        b=json.dumps(obj).encode(); self.send_response(status); self.send_header('Content-Type','application/json'); self.send_header('Content-Length',str(len(b))); self.send_header('Cache-Control','no-store'); self.end_headers(); self.wfile.write(b)
    def body(self):
        n=int(self.headers.get('Content-Length','0')); return json.loads(self.rfile.read(n) or b'{}')
    def do_GET(self):
        p=urlparse(self.path)
        if p.path=='/api/bootstrap': return self.send_json(snapshot())
        if p.path=='/api/incidents': return self.send_json({'incidents':snapshot()['incidents']})
        if p.path=='/api/vehicles': return self.send_json({'vehicles':snapshot()['vehicles']})
        if p.path=='/api/logs': return self.send_json({'logs':snapshot()['logs']})
        if p.path=='/api/route':
            q=parse_qs(p.query)
            try: return self.send_json(shortest(q.get('start',[''])[0],q.get('end',[''])[0]))
            except Exception as e: return self.send_json({'error':str(e)},400)
        if p.path=='/api/health': return self.send_json({'ok':True,'database':str(DB.name),'tracking':'SIMULATION'})
        return super().do_GET()
    def do_POST(self):
        p=urlparse(self.path); data=self.body()
        try:
            with connect() as c:
                if p.path=='/api/incidents':
                    required=['caller','phone','type','location','node','priority']
                    if any(not str(data.get(k,'')).strip() for k in required): return self.send_json({'error':'Missing required incident fields'},400)
                    if data['node'] not in NODES: return self.send_json({'error':'Select a valid graph junction'},400)
                    num=c.execute("SELECT COUNT(*) FROM incidents").fetchone()[0]+1
                    iid='UERS-'+time.strftime('%Y%m%d')+'-'+str(int(time.time()*1000))[-6:]
                    now=time.time(); c.execute('INSERT INTO incidents VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',(iid,data['caller'],data['phone'],data['type'],data['location'],data['node'],data.get('description',''),data['priority'],'Pending',None,now,now))
                    log(c,'Call Receiver','New incident registered',iid,iid,None,'Pending')
                    return self.send_json({'ok':True,'incident_id':iid,'snapshot':snapshot()},201)
                if p.path=='/api/dispatch':
                    iid=data.get('incident_id'); requested=data.get('service'); incident=c.execute('SELECT * FROM incidents WHERE id=?',(iid,)).fetchone()
                    if not incident or incident['status']!='Pending': return self.send_json({'error':'Incident is missing or no longer pending'},409)
                    service=requested or service_for(incident['type'])
                    requested_vehicle=data.get('vehicle_id')
                    if requested_vehicle:
                        chosen=c.execute('SELECT * FROM vehicles WHERE id=? AND service=? AND status="Available"',(requested_vehicle,service)).fetchone()
                        if not chosen: return self.send_json({'error':'Selected unit is unavailable or does not match the required service'},409)
                        route=shortest(chosen['node'],incident['node']); ranked=[(route['distance'],chosen,route)] if route else []
                    else:
                        candidates=c.execute('SELECT * FROM vehicles WHERE service=? AND status="Available"',(service,)).fetchall()
                        ranked=[]
                        for candidate in candidates:
                            candidate_route=shortest(candidate['node'],incident['node'])
                            if candidate_route: ranked.append((candidate_route['distance'],candidate,candidate_route))
                    if not ranked: return self.send_json({'error':f'No available {service} unit can reach this incident'},409)
                    _,v,route=min(ranked,key=lambda x:x[0]); c.execute('UPDATE vehicles SET status="Busy",incident_id=? WHERE id=?',(iid,v['id']))
                    c.execute('UPDATE incidents SET status="Dispatched",unit=?,updated=? WHERE id=?',(v['id'],time.time(),iid))
                    log(c,'Dispatcher',f'{service} {v["id"]} dispatched',iid,iid,v['id'],'Dispatched')
                    return self.send_json({'ok':True,'vehicle_id':v['id'],'route':route,'snapshot':snapshot()})
                return self.send_json({'error':'Unknown endpoint'},404)
        except Exception as e: return self.send_json({'error':str(e)},500)
    def do_PUT(self):
        p=urlparse(self.path); parts=p.path.strip('/').split('/'); data=self.body()
        if len(parts)==4 and parts[:2]==['api','incidents'] and parts[3]=='status':
            iid=parts[2]; status=data.get('status')
            if status not in ('Pending','Dispatched','Resolved'): return self.send_json({'error':'Invalid status'},400)
            with connect() as c:
                inc=c.execute('SELECT * FROM incidents WHERE id=?',(iid,)).fetchone()
                if not inc:return self.send_json({'error':'Incident not found'},404)
                c.execute('UPDATE incidents SET status=?,updated=? WHERE id=?',(status,time.time(),iid))
                if status=='Resolved' and inc['unit']:
                    c.execute('UPDATE vehicles SET status="Available",incident_id=NULL WHERE id=?',(inc['unit'],))
                    log(c,'System',f'Vehicle {inc["unit"]} released and available',iid,iid,inc['unit'],'Available')
                log(c,'Dispatcher',f'Incident status changed to {status}',iid,iid,inc['unit'],status)
            return self.send_json({'ok':True,'snapshot':snapshot()})
        if len(parts)==4 and parts[:2]==['api','vehicles'] and parts[3]=='location':
            vid=parts[2]; node=data.get('node')
            if node not in NODES: return self.send_json({'error':'A valid graph junction is required for simulated location updates'},400)
            lat,lon=NODES[node]
            with connect() as c:
                vehicle=c.execute('SELECT * FROM vehicles WHERE id=?',(vid,)).fetchone()
                if not vehicle: return self.send_json({'error':'Vehicle not found'},404)
                c.execute('UPDATE vehicles SET node=?,lat=?,lon=? WHERE id=?',(node,lat,lon,vid))
                log(c,'Operator',f'{vid} location manually set to {node} (SIMULATION)',vehicle['incident_id'],vehicle['incident_id'],vid,'Simulated location update')
            return self.send_json({'ok':True,'snapshot':snapshot(),'tracking':'SIMULATION'})
        return self.send_json({'error':'Unknown endpoint'},404)

# Movement simulation runs only for units with active dispatched incidents; explicitly marked SIMULATION.
def simulator():
    while True:
        try:
            with connect() as c:
                busy=c.execute('SELECT v.*,i.node AS target FROM vehicles v JOIN incidents i ON i.id=v.incident_id WHERE v.status="Busy" AND i.status="Dispatched"').fetchall()
                for v in busy:
                    route=shortest(v['node'],v['target'])
                    if not route: continue
                    path=route['path']
                    if len(path)>1:
                        nxt=path[1]; lat,lon=NODES[nxt]
                        c.execute('UPDATE vehicles SET node=?,lat=?,lon=? WHERE id=?',(nxt,lat,lon,v['id']))
                        iid=v['incident_id']; log(c,'Simulation',f'{v["id"]} moved to {nxt} (SIMULATED)',iid,iid,v['id'],'En route')
                    else:
                        already=c.execute('SELECT COUNT(*) FROM logs WHERE vehicle_id=? AND incident_id=? AND activity LIKE ?',(v['id'],v['incident_id'],'%reached destination%')).fetchone()[0]
                        if not already:
                            log(c,'Simulation',f'{v["id"]} reached destination (SIMULATED)',v['incident_id'],v['incident_id'],v['id'],'On scene')
        except Exception as e: print('[SIM]',e)
        time.sleep(8)

if __name__=='__main__':
    init_db(); threading.Thread(target=simulator,daemon=True).start()
    print(f'UERS backend running at http://{HOST}:{PORT}')
    print('Tracking mode: SIMULATION (not real GPS). Database:',DB)
    ThreadingHTTPServer((HOST,PORT),Handler).serve_forever()
