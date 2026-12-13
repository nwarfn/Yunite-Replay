import { useMemo, useState } from 'react';
import { CapacitorHttp } from '@capacitor/core';
import { Activity, CalendarDays, ChevronDown, CircleDot, Crosshair, FileUp, Gamepad2, Map, Search, Shield, Users, Zap, Link2 } from 'lucide-react';
import { parseReplayInBrowser } from './replayParser';
import { downloadServerReplay } from './sessionReplay';

type Match = { id: string; title: string; date: string; players: number; status: string };
type Position = { x: number; y: number; time?: number };
type YuniteMatch = { leaderboard: any[]; analytics: any };

async function yuniteGet(path: string, token: string, guildId: string) {
  const response = await CapacitorHttp.get({
    url: 'https://yunite.xyz/api/v3/guild/' + encodeURIComponent(guildId) + path,
    headers: { 'Y-Api-Token': token }
  });
  if (response.status < 200 || response.status >= 300) {
    const message = (response.data as any)?.message || 'Yunite API request failed (' + response.status + ').';
    throw new Error(message);
  }
  return response.data;
}

export default function App() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [selected, setSelected] = useState('');
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('Connect your Yunite server or import replay files.');
  const [fileName, setFileName] = useState('');
  const [parsed, setParsed] = useState<any>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [apiToken, setApiToken] = useState('');
  const [guildId, setGuildId] = useState('');
  const [connected, setConnected] = useState(false);
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [selectedTournament, setSelectedTournament] = useState('');
  const [yuniteMatches, setYuniteMatches] = useState<any[]>([]);
  const [selectedSession, setSelectedSession] = useState('');
  const [yuniteMatch, setYuniteMatch] = useState<YuniteMatch | null>(null);
  const [busy, setBusy] = useState(false);
  const [sessionId, setSessionId] = useState('');
  const active = matches.find(m => m.id === selected) ?? matches[0];
  const filtered = useMemo(() => matches.filter(m => (m.title + m.id).toLowerCase().includes(query.toLowerCase())), [matches, query]);

  async function connectYunite() {
    if (!apiToken.trim() || !guildId.trim()) { setNotice('Enter your Yunite API v3 token and Discord server ID.'); return; }
    setBusy(true);
    try {
      const result: any = window.yuniteReplay
        ? await window.yuniteReplay.connectYunite(apiToken.trim(), guildId.trim())
        : await yuniteGet('/tournaments?page=1&pageSize=100', apiToken.trim(), guildId.trim());
      const list = Array.isArray(result) ? result : (result?.tournaments ?? result?.data?.tournaments ?? []);
      setTournaments(list);
      setConnected(true);
      if (list.length) {
        const id = String(list[0].id);
        setSelectedTournament(id);
        await loadTournamentMatches(id, apiToken.trim(), guildId.trim());
      }
      setNotice('Connected to Yunite. Loaded ' + list.length + ' tournaments.');
    } catch (error) {
      setConnected(false);
      setNotice(error instanceof Error ? error.message : String(error));
    } finally { setBusy(false); }
  }

  async function loadTournamentMatches(tournamentId: string, token = apiToken.trim(), guild = guildId.trim()) {
    setBusy(true);
    try {
      const data: any = window.yuniteReplay
        ? await window.yuniteReplay.getYuniteMatches(tournamentId)
        : await yuniteGet('/tournaments/' + encodeURIComponent(tournamentId) + '/matches', token, guild);
      const list = Array.isArray(data) ? data : (data?.matches ?? data?.data ?? []);
      setYuniteMatches(list);
      setSelectedSession('');
      setYuniteMatch(null);
      setNotice('Loaded ' + list.length + ' matches from Yunite.');
    } catch (error) { setNotice(error instanceof Error ? error.message : String(error)); }
    finally { setBusy(false); }
  }

  async function loadYuniteMatch(match: any) {
    const sessionId = String(match.sessionId || match.id || '');
    if (!sessionId) { setNotice('Yunite did not return a session ID for this match.'); return; }
    setBusy(true);
    setSelectedSession(sessionId);
    try {
      const round = Number.isInteger(match.round) ? match.round : undefined;
      let data: any;
      if (window.yuniteReplay) {
        data = await window.yuniteReplay.getYuniteMatch(selectedTournament, sessionId, round);
      } else {
        const roundPath = round === undefined ? '' : '/' + round;
        const base = '/tournaments/' + encodeURIComponent(selectedTournament) + '/matches/' + encodeURIComponent(sessionId) + roundPath;
        const [leaderboard, analytics] = await Promise.all([
          yuniteGet(base + '?includeLive=false&includeLocations=true', apiToken.trim(), guildId.trim()),
          yuniteGet(base + '/analytics', apiToken.trim(), guildId.trim())
        ]);
        data = { leaderboard, analytics };
      }
      const result = { leaderboard: Array.isArray(data.leaderboard) ? data.leaderboard : (data.leaderboard?.data ?? []), analytics: data.analytics?.data ?? data.analytics };
      setYuniteMatch(result);
      setNotice('Match loaded: ' + result.leaderboard.length + ' team entries, ' + (result.analytics?.zones?.length ?? 0) + ' storm phases.');
    } catch (error) { setNotice(error instanceof Error ? error.message : String(error)); }
    finally { setBusy(false); }
  }

  async function importSessionId() {
    const id = sessionId.trim().replace(/-/g, '').toLowerCase();
    if (!/^[a-f0-9]{32}$/.test(id)) { setNotice('Enter a valid 32-character Fortnite match Session ID.'); return; }
    setIsParsing(true);
    try {
      const bytes = await downloadServerReplay(id, message => setNotice(message));
      setFileName(id + '.replay');
      setNotice('Server replay downloaded. Parsing on this iPad…');
      const result = await parseReplayInBrowser(bytes);
      setParsed(result);
      const localId = 'YR-' + Date.now().toString().slice(-6);
      setMatches(current => [{ id: localId, title: String(result.info?.friendlyName || id), date: new Date().toLocaleString(), players: result.counts.players, status: 'SERVER' }, ...current]);
      setSelected(localId);
      setNotice(id + ': parsed ' + result.counts.players + ' players and ' + result.counts.zones + ' storm phases.');
    } catch (error) { setNotice(error instanceof Error ? error.message : String(error)); }
    finally { setIsParsing(false); }
  }

  async function importFiles(fileList?: FileList | null) {
    const files = Array.from(fileList ?? []).filter(file => file.name.toLowerCase().endsWith('.replay'));
    if (!files.length) return;
    setIsParsing(true);
    for (const file of files) {
      setFileName(file.name);
      setNotice('Parsing ' + file.name + ' locally…');
      try {
        const result = await parseReplayInBrowser(new Uint8Array(await file.arrayBuffer()));
        setParsed(result);
        const id = 'YR-' + Date.now().toString().slice(-6);
        const friendly = String(result.info?.friendlyName || file.name.replace(/\.replay$/i, ''));
        setMatches(current => [{ id, title: friendly, date: new Date().toLocaleString(), players: result.counts.players, status: 'PARSED' }, ...current]);
        setSelected(id);
        setNotice(file.name + ': parsed ' + result.counts.zones + ' storm updates, ' + result.counts.players + ' players and ' + result.counts.events + ' replay events.');
      } catch (error) { setNotice(file.name + ': ' + (error instanceof Error ? error.message : String(error))); }
    }
    setIsParsing(false);
  }

  const trackPlayers = useMemo(() => {
    if (!yuniteMatch) return parsed?.players ?? [];
    return (yuniteMatch.leaderboard || []).flatMap((entry: any) =>
      (entry.team?.sessionPlayers || []).map((player: any) => ({
        name: player.name || player.epicId,
        epicId: player.epicId,
        placement: entry.placement,
        kills: entry.kills,
        points: entry.locations?.[player.epicId] || [],
        crashed: player.crashed
      }))
    );
  }, [yuniteMatch, parsed]);

  const mapData = useMemo(() => {
    if (!yuniteMatch && !parsed) return null;
    const zones = yuniteMatch ? (yuniteMatch.analytics?.zones || []) : (parsed?.zones || []);
    const points = trackPlayers.flatMap((player: any) => player.points as Position[]);
    const xs = [...zones.flatMap((z: any) => [z.center.x - z.radius, z.center.x + z.radius]), ...points.map((p: Position) => p.x)];
    const ys = [...zones.flatMap((z: any) => [z.center.y - z.radius, z.center.y + z.radius]), ...points.map((p: Position) => p.y)];
    if (!xs.length || !ys.length) return { zones, players: [], mapX: (_x: number) => 0, mapY: (_y: number) => 0, radius: (_r: number) => 0 };
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const spanX = Math.max(1, maxX - minX), spanY = Math.max(1, maxY - minY);
    const scale = Math.min(932 / spanX, 632 / spanY);
    const centerX = (minX + maxX) / 2, centerY = (minY + maxY) / 2;
    const mapX = (x: number) => 500 + (x - centerX) * scale;
    const mapY = (y: number) => 350 - (y - centerY) * scale;
    const radius = (r: number) => r * scale;
    return { zones, players: trackPlayers.map((p: any, i: number) => ({ ...p, color: ['#5ce0c0','#f4c878','#8db8ff','#e38bff','#ff8b8b'][i % 5], coords: (p.points as Position[]).filter((_, index, arr) => index % Math.max(1, Math.ceil(arr.length / 350)) === 0).map(point => mapX(point.x) + ',' + mapY(point.y)).join(' ') })), mapX, mapY, radius };
  }, [yuniteMatch, parsed, trackPlayers]);

  const playersCount = yuniteMatch ? trackPlayers.length : parsed?.counts.players;
  const zonesCount = yuniteMatch ? (yuniteMatch.analytics?.zones?.length ?? 0) : parsed?.counts.zones;
  const eventCount = yuniteMatch ? (yuniteMatch.leaderboard || []).reduce((sum: number, row: any) => sum + (row.kills || 0), 0) : parsed?.counts.events;

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-icon"><Crosshair size={22}/></div><div><b>YUNITE<span> REPLAY</span></b><small>COMPETITIVE INTELLIGENCE</small></div></div>
      <div className="workspace"><span className="live-dot"/> LOCAL WORKSPACE <ChevronDown size={14}/></div>
      <div className="nav-label">WORKSPACE</div>
      <button className="nav active"><Gamepad2/> Match library</button>
      <button className="nav" onClick={() => setNotice('Choose a Yunite match to load its real storm and player data.')}><Map/> Zone analysis</button>
      <button className="nav" onClick={() => setNotice('Select a Yunite match to view player tracks and eliminations.')}><Users/> Player analytics</button>
      <div className="nav-label">TOOLS</div>
      <button className="nav" onClick={() => setNotice('Use the replay importer or connect your Yunite API.')}><FileUp/> Replay importer</button>
      <button className="nav" onClick={() => setNotice('Your API token stays in this app session and is not saved to the repository.')}><Shield/> API connection</button>
      <div className="sidebar-bottom"><div className="status-card"><div className="status-head"><span className="live-dot"/> SYSTEM STATUS</div><b>{connected ? 'Yunite connected' : 'Waiting for connection'}</b><small>On-device replay parser · Yunite API v3</small></div><small className="version">YUNITE REPLAY · v0.2.0</small></div>
    </aside>
    <main className="main">
      <header className="topbar"><div><span className="crumb">WORKSPACE</span><span className="slash">/</span><b>Match library</b></div><div className="top-actions"><span className="platform"><Shield size={14}/> Windows + iPadOS</span><div className="avatar">N</div></div></header>
      <section className="welcome"><div><div className="eyebrow"><span className="live-dot"/> REPLAY INTELLIGENCE PLATFORM</div><h1>See the game <em>behind</em><br/>the game.</h1><p>Load Yunite scrims, inspect storm phases, player rotations and eliminations.</p></div><div className="welcome-mark"><Crosshair size={112} strokeWidth={0.65}/><span/></div></section>
      <section className="stats">
        <div className="stat"><div className="stat-label">LOCAL REPLAYS <Gamepad2/></div><strong>{matches.length.toString().padStart(2,'0')}</strong><small><span className="muted">Imported files</span></small></div>
        <div className="stat"><div className="stat-label">PLAYERS TRACKED <Users/></div><strong>{playersCount ?? '—'}</strong><small><span className="muted">From selected match</span></small></div>
        <div className="stat"><div className="stat-label">STORM PHASES <CircleDot/></div><strong>{zonesCount ?? '—'}</strong><small><span className="muted">From selected match</span></small></div>
        <div className="stat"><div className="stat-label">ELIMINATIONS / EVENTS <Zap/></div><strong>{eventCount ?? '—'}</strong><small><span className="muted">Match data</span></small></div>
      </section>
      <section className="content-grid">
        <div className="panel matches-panel">
          <div className="panel-heading"><div><div className="eyebrow">YUNITE API V3</div><h2>Connect your server</h2></div><span className="count">{connected ? 'CONNECTED' : 'NOT CONNECTED'}</span></div>
          <div className="connect-form">
            <label>Yunite API token<input type="password" value={apiToken} onChange={e=>setApiToken(e.target.value)} placeholder="Paste your API v3 token"/></label>
            <label>Discord server ID<input value={guildId} onChange={e=>setGuildId(e.target.value)} placeholder="Your server ID"/></label>
            <button className="connect-button" onClick={connectYunite} disabled={busy}><Link2 size={15}/>{busy ? 'Connecting…' : 'Connect to Yunite'}</button>
          </div>
          <div className="panel-heading subheading"><div><div className="eyebrow">TOURNAMENTS</div><h2>Choose a tournament</h2></div></div>
          <select className="native-select" value={selectedTournament} onChange={e=>{setSelectedTournament(e.target.value); if(e.target.value) loadTournamentMatches(e.target.value);}} disabled={!connected || busy}>
            <option value="">Select tournament…</option>
            {tournaments.map(t=><option key={t.id} value={t.id}>{t.name || t.id}</option>)}
          </select>
          <div className="panel-heading subheading"><div><div className="eyebrow">MATCHES</div><h2>Hosted games</h2></div><span className="count">{yuniteMatches.length} MATCHES</span></div>
          <div className="search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search local imports..."/></div>
          <div className="match-list">
            {yuniteMatches.map((m:any)=><button key={m.sessionId} className={'match-row '+(selectedSession===m.sessionId?'selected':'')} onClick={()=>loadYuniteMatch(m)}><div className="match-icon"><Gamepad2 size={18}/></div><div className="match-info"><b>{m.timestamp ? new Date(m.timestamp).toLocaleString() : m.sessionId}</b><small>{m.sessionId} · {m.status || 'Yunite match'}</small></div><div className="match-meta"><b>{m.players ?? '—'}</b><small>players</small></div><span className="demo-tag">YUNITE</span></button>)}
            {filtered.map(m=><button key={m.id} className={'match-row '+(selected===m.id?'selected':'')} onClick={()=>setSelected(m.id)}><div className="match-icon"><Gamepad2 size={18}/></div><div className="match-info"><b>{m.title}</b><small>{m.id} · {m.date}</small></div><div className="match-meta"><b>{m.players}</b><small>players</small></div><span className="demo-tag">{m.status}</span></button>)}
          </div>
          <div className="session-import">
            <div className="eyebrow">SERVER REPLAY · MATCH ID</div>
            <label>Fortnite Session ID<input value={sessionId} onChange={e=>setSessionId(e.target.value)} placeholder="41f9c079bd2640e19d7a91f5c561ede0" autoCapitalize="none" autoCorrect="off"/></label>
            <button className="connect-button" onClick={importSessionId} disabled={isParsing || !sessionId.trim()}><Gamepad2 size={15}/>{isParsing ? 'Downloading / parsing…' : 'Load replay by Session ID'}</button>
            <small>Competitive and tournament matches only. Server replays may expire or be unavailable.</small>
          </div>
          <label className="upload-zone"><input type="file" accept=".replay" multiple onChange={e=>importFiles(e.target.files)}/><FileUp size={20}/><b>Import Fortnite replay files</b><span>{isParsing ? 'Parsing replay locally…' : 'Select .replay files · iPad or Windows'}</span></label>
          {fileName && <div className="file-note">Last selected: {fileName}</div>}
        </div>
        <div className="panel detail-panel">
          <div className="panel-heading"><div><div className="eyebrow">MATCH OVERVIEW</div><h2>{yuniteMatch ? 'Yunite match ' + selectedSession.slice(0,8) : active?.title ?? 'Select a hosted match'}</h2></div><span className="demo-tag">{yuniteMatch ? 'LIVE DATA' : active?.status ?? 'WAITING'}</span></div>
          <div className="map-wrap">
            {mapData ? <svg className="replay-map" viewBox="0 0 1000 700" role="img" aria-label="Storm circles and player rotation paths from the selected Yunite match">
              <defs><pattern id="map-grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M 50 0 L 0 0 0 50" fill="none" stroke="#29404a" strokeWidth="1"/></pattern></defs>
              <rect width="1000" height="700" fill="#0b1b24"/><rect width="1000" height="700" fill="url(#map-grid)"/>
              {mapData.zones.map((z:any,i:number)=><circle key={'z'+i} cx={mapData.mapX(z.center.x)} cy={mapData.mapY(z.center.y)} r={mapData.radius(z.radius)} fill="#4bd5d0" fillOpacity=".04" stroke="#5bd9e8" strokeWidth="2" strokeDasharray={i===mapData.zones.length-1?'0':'7 5'}/>)}
              {mapData.players.map((p:any,i:number)=><g key={p.epicId || i}><polyline points={p.coords} fill="none" stroke={p.color} strokeWidth="2" strokeOpacity=".8"/>{p.points.length>0 && <circle cx={mapData.mapX(p.points[p.points.length-1].x)} cy={mapData.mapY(p.points[p.points.length-1].y)} r="5" fill={p.color}/>}</g>)}
            </svg> : <div className="map-placeholder"><Crosshair size={34}/><b>Storm and player map</b><span>Import a local replay or select a hosted match to draw storm circles and player rotation paths.</span></div>}
          </div>
          <div className="zone-title"><div><div className="eyebrow">STORM PROGRESSION</div><h3>Zone timeline</h3></div><span>{(yuniteMatch?.analytics?.zones ?? parsed?.zones ?? []).length} PHASES</span></div>
          <div className="zone-timeline">{(yuniteMatch?.analytics?.zones ?? parsed?.zones ?? []).length ? (yuniteMatch?.analytics?.zones ?? parsed?.zones ?? []).map((z:any,i:number)=><div className="zone-step" key={i}><span>{i+1}</span><small>{Number(z.startShrink ?? 0).toFixed(0)}s</small></div>) : <span className="muted">Import a replay or select a hosted match to load storm timings.</span>}</div>
          <div className="insight"><Activity size={17}/><span>{notice}</span></div>
          {yuniteMatch && <div className="parsed-data">
            <div className="eyebrow">PLAYER ROTATIONS & RESULTS</div>
            {trackPlayers.slice(0,30).map((p:any,i:number)=><div className="data-row player-row" key={p.epicId || i}><b>{p.name}</b><span>#{p.placement ?? '—'} · {p.kills ?? 0} K</span><small>{p.points.length} recorded positions {p.crashed ? '· crashed' : ''}</small></div>)}
            <div className="eyebrow parsed-subhead">STORM PHASE DETAILS</div>
            {(yuniteMatch.analytics?.zones || []).map((z:any,i:number)=><div className="data-row" key={i}><b>Zone {i+1}</b><span>Radius {Math.round(z.radius)} · {z.playersAliveOnStartShrink ?? '—'} alive</span><small>{Number(z.startShrink ?? 0).toFixed(1)}s → {Number(z.endShrink ?? 0).toFixed(1)}s</small></div>)}
          </div>}
          {parsed && <div className="parsed-data"><div className="eyebrow">LOCAL REPLAY DATA</div><p>{parsed.counts.players} players · {parsed.counts.zones} storm phases · {parsed.counts.events} elimination events parsed.</p>{trackPlayers.slice(0,30).map((p:any,i:number)=><div className="data-row player-row" key={p.epicId || i}><b>{p.name}</b><span>#{p.placement ?? '—'} · {p.kills ?? 0} K</span><small>{p.points?.length ?? 0} recorded positions</small></div>)}</div>}
        </div>
      </section>
      <footer><span>YUNITE REPLAY <span className="muted">· BUILT FOR SCRIM ANALYSIS</span></span><span><CalendarDays size={13}/> {new Date().getFullYear()} <span className="muted">· API v3 + local replay parser</span></span></footer>
    </main>
  </div>;
}
