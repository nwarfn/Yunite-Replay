import { useMemo, useState } from 'react';
import { Activity, ArrowDownRight, ArrowUpRight, CalendarDays, ChevronDown, CircleDot, Crosshair, FileUp, Gamepad2, Map, Play, Search, Shield, Users, Zap } from 'lucide-react';

type Match = { id: string; title: string; date: string; players: number; status: string };
const demoMatches: Match[] = [
  { id: 'YR-001', title: 'EU Open Scrims · Match 04', date: 'Demo data', players: 100, status: 'Demo' },
  { id: 'YR-002', title: 'EU Open Scrims · Match 03', date: 'Demo data', players: 98, status: 'Demo' },
  { id: 'YR-003', title: 'Zone Wars Practice · Match 02', date: 'Demo data', players: 64, status: 'Demo' }
];
const zones = ['1', '2', '3', '4', '5', '6', '7', '8'];
export default function App() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [selected, setSelected] = useState('YR-001');
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('Demo workspace · no real match data connected');
  const [fileName, setFileName] = useState('');
  const [parsed, setParsed] = useState<any>(null);
  const [isParsing, setIsParsing] = useState(false);
  const active = matches.find(m => m.id === selected) ?? matches[0];
  const filtered = useMemo(() => matches.filter(m => (m.title + m.id).toLowerCase().includes(query.toLowerCase())), [matches, query]);
  async function importFile(file?: File) {
    if (!file) return;
    setFileName(file.name);
    if (!window.yuniteReplay) {
      setNotice('This device build does not yet include the local replay parser. Use the Windows desktop build for local .replay parsing.');
      return;
    }
    setIsParsing(true);
    setNotice('Parsing Fortnite replay locally…');
    try {
      const result = await window.yuniteReplay.parseReplay(new Uint8Array(await file.arrayBuffer()));
      setParsed(result);
      const id = 'YR-' + Date.now().toString().slice(-6);
      const friendly = String(result.info?.FriendlyName || file.name.replace(/\\.replay$/i, ''));
      setMatches(current => [{ id, title: friendly, date: new Date().toLocaleString(), players: result.counts.players, status: 'PARSED' }, ...current]);
      setSelected(id);
      setNotice('Replay parsed locally. ' + result.counts.zones + ' storm updates, ' + result.counts.players + ' players and ' + result.counts.events + ' replay events found.');
    } catch (error) {
      setNotice('Could not parse this replay: ' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setIsParsing(false);
    }
  }
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-icon"><Crosshair size={22}/></div><div><b>YUNITE<span> REPLAY</span></b><small>COMPETITIVE INTELLIGENCE</small></div></div>
      <div className="workspace"><span className="live-dot"/> LOCAL WORKSPACE <ChevronDown size={14}/></div>
      <div className="nav-label">WORKSPACE</div>
      <button className="nav active"><Gamepad2/> Match library</button><button className="nav" onClick={() => setNotice('Select a match to explore its zone timeline. Real replay decoding is coming next.')}><Map/> Zone analysis</button><button className="nav" onClick={() => setNotice('Player analytics will populate once replay data is decoded.')}><Users/> Player analytics</button>
      <div className="nav-label">TOOLS</div><button className="nav" onClick={() => setNotice('Replay import is currently a UI placeholder; decoder integration is the next milestone.')}><FileUp/> Replay importer</button><button className="nav" onClick={() => setNotice('Settings are not available in this first scaffold.')}><Activity/> Settings</button>
      <div className="sidebar-bottom"><div className="status-card"><div className="status-head"><span className="live-dot"/> SYSTEM STATUS</div><b>Prototype mode</b><small>Waiting for replay decoder</small></div><small className="version">YUNITE REPLAY · v0.1.0</small></div>
    </aside>
    <main className="main">
      <header className="topbar"><div><span className="crumb">WORKSPACE</span><span className="slash">/</span><b>Match library</b></div><div className="top-actions"><span className="platform"><Shield size={14}/> Windows + iOS</span><div className="avatar">N</div></div></header>
      <section className="welcome"><div><div className="eyebrow"><span className="live-dot"/> REPLAY INTELLIGENCE PLATFORM</div><h1>See the game <em>behind</em><br/>the game.</h1><p>Review match flow, storm movement and player rotations in one place.</p></div><div className="welcome-mark"><Crosshair size={112} strokeWidth={0.65}/><span/></div></section>
      <section className="stats">
        <div className="stat"><div className="stat-label">MATCHES IN LIBRARY <Gamepad2/></div><strong>{matches.length.toString().padStart(2,'0')}</strong><small><span className="muted">Imported replay files</span></small></div>
        <div className="stat"><div className="stat-label">PLAYERS TRACKED <Users/></div><strong>{parsed?.counts.players ?? "—"}</strong><small><span className="muted">From parsed replay</span></small></div>
        <div className="stat"><div className="stat-label">ZONES ANALYZED <CircleDot/></div><strong>{parsed?.counts.zones ?? "—"}</strong><small><span className="muted">Storm updates parsed</span></small></div>
        <div className="stat"><div className="stat-label">REPLAY EVENTS <Zap/></div><strong>{parsed?.counts.events ?? "—"}</strong><small><span className="muted">Events parsed</span></small></div>
      </section>
      <section className="content-grid">
        <div className="panel matches-panel"><div className="panel-heading"><div><div className="eyebrow">YOUR SCRIM DATA</div><h2>Recent matches</h2></div><span className="count">{matches.length} TOTAL</span></div>
          <div className="search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search matches..."/></div>
          <div className="match-list">{filtered.map(m=><button key={m.id} className={'match-row '+(selected===m.id?'selected':'')} onClick={()=>setSelected(m.id)}><div className="match-icon"><Gamepad2 size={18}/></div><div className="match-info"><b>{m.title}</b><small>{m.id} · {m.date}</small></div><div className="match-meta"><b>{m.players}</b><small>players</small></div><span className="demo-tag">{m.status}</span></button>)}</div>
          <label className="upload-zone"><input type="file" accept=".replay" onChange={e=>importFile(e.target.files?.[0])}/><FileUp size={20}/><b>Import a Fortnite replay</b><span>{isParsing ? 'Parsing replay locally…' : 'Choose a .replay file · Windows desktop parser'}</span></label>
          {fileName && <div className="file-note">Selected: {fileName}</div>}
        </div>
        <div className="panel detail-panel"><div className="panel-heading"><div><div className="eyebrow">MATCH OVERVIEW</div><h2>{active?.title ?? 'Import a replay to begin'}</h2></div><span className="demo-tag">{active?.status ?? 'WAITING'}</span></div>
          <div className="map-wrap"><div className="map-grid"><div className="map-lines"/><div className="island"><div className="zone z1"/><div className="zone z2"/><div className="zone z3"/><div className="zone z4"/><div className="zone-core"/><span className="poi poi-a">A</span><span className="poi poi-b">B</span><span className="poi poi-c">C</span><span className="player p1"/><span className="player p2"/><span className="player p3"/><span className="player p4"/></div><span className="map-caption">MAP PROJECTION IS NEXT · STORM DATA BELOW IS FROM THE REPLAY</span></div></div>
          <div className="zone-title"><div><div className="eyebrow">STORM PROGRESSION</div><h3>Zone timeline</h3></div><span>8 PHASES</span></div><div className="zone-timeline">{zones.map((z,i)=><button key={z} className={'zone-step '+(i===2?'current':'')} onClick={()=>setNotice('Zone '+z+' selected. Actual timings and pulls require parsed replay data.')}><span>{z}</span><small>{i===0?'START':i===7?'END':'ZONE'}</small></button>)}</div>
          <div className="insight"><Activity size={17}/><span>{notice}</span></div>
          {parsed && <div className="parsed-data">
            <div className="eyebrow">PARSED STORM DATA</div>
            {parsed.zones.length ? parsed.zones.slice(0, 12).map((z: any, i: number) => <div className="data-row" key={i}><b>Zone update {i + 1}</b><span>Radius {Math.round(Number(z.Radius ?? z.NextRadius ?? 0))} · Next {Math.round(Number(z.NextRadius ?? 0))}</span><small>Starts {Number(z.SafeZoneStartShrinkTime ?? 0).toFixed(1)}s · Ends {Number(z.SafeZoneFinishShrinkTime ?? 0).toFixed(1)}s</small></div>) : <p className="muted">No storm updates were exposed by this replay. It may be incomplete or unsupported.</p>}
            <div className="eyebrow parsed-subhead">PLAYER DATA</div>
            {parsed.players.slice(0, 15).map((p: any, i: number) => <div className="data-row player-row" key={i}><b>{String(p.PlayerNamePrivate || p.PlayerName || "Unknown player")}</b><span>{p.bIsABot ? "BOT" : "PLAYER"}</span></div>)}
          </div>
          {parsed && <div className="parsed-data">
            <div className="eyebrow">PARSED STORM DATA</div>
            {parsed.zones.length ? parsed.zones.slice(0, 12).map((z: any, i: number) => <div className="data-row" key={i}><b>Zone update {i + 1}</b><span>Radius {Math.round(Number(z.Radius ?? z.NextRadius ?? 0))} · Next {Math.round(Number(z.NextRadius ?? 0))}</span><small>Starts {Number(z.SafeZoneStartShrinkTime ?? 0).toFixed(1)}s · Ends {Number(z.SafeZoneFinishShrinkTime ?? 0).toFixed(1)}s</small></div>) : <p className="muted">No storm updates were exposed by this replay. The replay may be incomplete or use an unsupported format.</p>}
            <div className="eyebrow parsed-subhead">PLAYER DATA</div>
            {parsed.players.slice(0, 15).map((p: any, i: number) => <div className="data-row player-row" key={i}><b>{String(p.PlayerNamePrivate || p.PlayerName || 'Unknown player')}</b><span>{p.bIsABot ? 'BOT' : 'PLAYER'}</span></div>)}
          </div>}
        </div>
      </section>
      <footer><span>YUNITE REPLAY <span className="muted">· BUILT FOR SCRIM ANALYSIS</span></span><span><CalendarDays size={13}/> {new Date().getFullYear()} <span className="muted">· Prototype build</span></span></footer>
    </main>
  </div>;
}
