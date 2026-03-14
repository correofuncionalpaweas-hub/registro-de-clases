import { useState, useEffect, useCallback } from "react";

const COLORS = ["#E8A87C","#85C1E9","#82E0AA","#F1948A","#BB8FCE","#F7DC6F","#76D7C4","#F0B27A"];
const INSTRUMENTOS = ["Piano","Guitarra","Canto","Bajo","Ukelele","Batería"];
const INST_EMOJI = { Piano:"🎹", Guitarra:"🎸", Canto:"🎤", Bajo:"🎸", Ukelele:"🪕", Batería:"🥁" };

const fmtDate = (d) => new Date(d).toLocaleDateString("es-ES", { day:"2-digit", month:"short" });
const today   = () => new Date().toISOString().split("T")[0];
const aColor  = (id) => COLORS[Math.abs((id||"0").charCodeAt(0) % COLORS.length)];
const F = "Verdana, Geneva, sans-serif";

/* ── Marimba sound via Web Audio API ── */
function playMarimba() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    // marimba-like: sine + slight detuned overtone, quick decay
    const notes = [523.25, 659.25]; // C5, E5
    notes.forEach((freq, i) => {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.value = freq;
      const t = ctx.currentTime + i * 0.06;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.28 - i*0.06, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.start(t); osc.stop(t + 0.55);
    });
  } catch {}
}

const inp = {
  width:"100%", background:"#0a0c10", border:"1px solid #252830", borderRadius:6,
  color:"#e8e8e8", padding:"7px 9px", fontSize:12, outline:"none",
  boxSizing:"border-box", fontFamily:F, fontWeight:"bold"
};

export default function App() {
  const [view, setView]               = useState("dashboard");
  const [alumnos, setAlumnos]         = useState([]);
  const [clases, setClases]           = useState([]);
  const [modalAlumno, setModalAlumno] = useState(false);
  const [modalClase, setModalClase]   = useState(false);
  const [editAlumno, setEditAlumno]   = useState(null);
  const [delConfirm, setDelConfirm]   = useState(null);
  const [filterAl, setFilterAl]       = useState("todos");
  const [toast, setToast]             = useState(null);

  useEffect(() => {
    try {
      const a = JSON.parse(localStorage.getItem("alumnos") || "null");
      const c = JSON.parse(localStorage.getItem("clases") || "null");
      if (a) setAlumnos(a);
      if (c) setClases(c);
    } catch {}
  }, []);

  const saveA  = (d) => { setAlumnos(d); localStorage.setItem("alumnos", JSON.stringify(d)); };
  const saveC  = (d) => { setClases(d); localStorage.setItem("clases", JSON.stringify(d)); };
  const toast2 = (m) => { setToast(m); setTimeout(() => setToast(null), 2000); };

  const tap = (fn) => { playMarimba(); fn && fn(); };

  const cxAl    = (id) => clases.filter(c => c.alumnoId === id);
  const cDesc   = [...clases].sort((a,b) => b.fecha?.localeCompare(a.fecha));
  const cFilt   = filterAl==="todos" ? cDesc : cDesc.filter(c=>c.alumnoId===filterAl);
  const esteMes = clases.filter(c=>c.fecha?.startsWith(new Date().toISOString().slice(0,7))).length;

  return (
    <div style={R.root}>
      <style>{css}</style>

      {/* TOP BAR */}
      <header style={R.top}>
        <span/>
        <BigBtn onClick={()=>tap(()=>setModalClase(true))} color="#4f8ef7">+ Clase</BigBtn>
      </header>

      {/* BODY */}
      <div style={R.body}>

        {/* ── DASHBOARD ── */}
        {view==="dashboard" && <div style={R.page}>

          {/* Stats */}
          <div style={R.grid4}>
            {[["👤",alumnos.length,"Alumnos"],["🎼",clases.length,"Clases"],
              ["📅",esteMes,"Este mes"],["📋",clases.filter(c=>c.partituras).length,"Con partitura"]
            ].map(([ic,v,lb],i)=>(
              <div key={i} style={R.sCard}>
                <span style={{fontSize:13}}>{ic}</span>
                <span style={R.sVal}>{v}</span>
                <span style={R.sLbl}>{lb}</span>
              </div>
            ))}
          </div>

          {/* Próximas partituras */}
          <SecHdr title="📄 Partituras para próxima clase" />
          {cDesc.filter(c=>c.partituras).length===0
            ? <Empty msg="Sin partituras anotadas"/>
            : <div style={R.list}>
                {cDesc.filter(c=>c.partituras).slice(0,4).map(c=>{
                  const al=alumnos.find(a=>a.id===c.alumnoId);
                  return (
                    <div key={c.id} style={R.partRow}>
                      <div style={{...R.dot, background:aColor(c.alumnoId), width:9, height:9}}/>
                      <div style={{flex:1}}>
                        <div style={R.cN}>{al?.nombre||"—"} {c.instrumento && <span style={R.badge}>{INST_EMOJI[c.instrumento]||"🎵"} {c.instrumento}</span>}</div>
                        <div style={R.partText}>🎼 {c.partituras}</div>
                      </div>
                      <span style={R.cDate}>{fmtDate(c.fecha)}</span>
                    </div>
                  );
                })}
              </div>
          }

          {/* Últimas clases */}
          <SecHdr title="Últimas clases" />
          {cDesc.length===0 ? <Empty/> :
            <div style={R.list}>
              {cDesc.slice(0,3).map(c=>{
                const al=alumnos.find(a=>a.id===c.alumnoId);
                return <ClaseRow key={c.id} c={c} al={al} onDel={()=>tap(()=>setDelConfirm({type:"clase",id:c.id}))}/>;
              })}
            </div>}

          {/* Alumnos chips */}
          {alumnos.length>0 && <>
            <SecHdr title="Alumnos" />
            <div style={R.chips}>
              {alumnos.map((a,i)=>(
                <div key={a.id} style={{...R.chip, borderColor:COLORS[i%COLORS.length]}}>
                  <div style={{...R.av, background:COLORS[i%COLORS.length]}}>{a.nombre[0].toUpperCase()}</div>
                  <div>
                    <div style={R.chipN}>{a.nombre}</div>
                    <div style={R.chipS}>{a.instrumento && (INST_EMOJI[a.instrumento]||"🎵")+" "}{cxAl(a.id).length}cl</div>
                  </div>
                </div>
              ))}
            </div>
          </>}
        </div>}

        {/* ── ALUMNOS ── */}
        {view==="alumnos" && <div style={R.page}>
          <SecHdr title="Mis alumnos" action={
            <BigBtn onClick={()=>tap(()=>{setEditAlumno(null);setModalAlumno(true);})} color="#4f8ef7" sm>+ Nuevo alumno</BigBtn>
          }/>
          {alumnos.length===0 ? <Empty msg="Sin alumnos"/> :
            alumnos.map((a,i)=>(
              <div key={a.id} style={{...R.aCard, borderLeftColor:COLORS[i%COLORS.length]}}>
                <div style={{...R.av, width:34, height:34, fontSize:15, background:COLORS[i%COLORS.length]}}>{a.nombre[0].toUpperCase()}</div>
                <div style={{flex:1}}>
                  <div style={R.aN}>{a.nombre}</div>
                  {a.instrumento && <div style={R.aSub}>{INST_EMOJI[a.instrumento]||"🎵"} {a.instrumento}</div>}
                  <div style={R.aStat}>{cxAl(a.id).length} clases</div>
                </div>
                <div style={{display:"flex",gap:4}}>
                  <button style={R.ico} onClick={()=>tap(()=>{setEditAlumno(a);setModalAlumno(true);})}>✏️</button>
                  <button style={R.ico} onClick={()=>tap(()=>setDelConfirm({type:"alumno",id:a.id}))}>🗑️</button>
                </div>
              </div>
            ))}
        </div>}

        {/* ── HISTORIAL ── */}
        {view==="clases" && <div style={R.page}>
          <SecHdr title="Historial" action={
            <select style={R.sel} value={filterAl} onChange={e=>{playMarimba();setFilterAl(e.target.value);}}>
              <option value="todos">Todos</option>
              {alumnos.map(a=><option key={a.id} value={a.id}>{a.nombre}</option>)}
            </select>}/>
          {cFilt.length===0 ? <Empty msg="Sin clases"/> :
            <div style={R.list}>
              {cFilt.map(c=>{
                const al=alumnos.find(a=>a.id===c.alumnoId);
                return <ClaseRow key={c.id} c={c} al={al} onDel={()=>tap(()=>setDelConfirm({type:"clase",id:c.id}))}/>;
              })}
            </div>}
        </div>}
      </div>

      {/* BOTTOM NAV */}
      <nav style={R.nav}>
        {[["dashboard","◈","Inicio"],["alumnos","◎","Alumnos"],["clases","≡","Historial"]].map(([id,ic,lb])=>(
          <button key={id} style={{...R.nBtn,...(view===id?R.nAct:{})}} onClick={()=>tap(()=>setView(id))}>
            <span style={{fontSize:20}}>{ic}</span>
            <span style={{fontSize:9}}>{lb}</span>
          </button>
        ))}
      </nav>

      {/* MODALS */}
      {modalAlumno && <Sheet onClose={()=>setModalAlumno(false)}>
        <AlumnoForm alumno={editAlumno}
          onSave={d=>{
            if(editAlumno){saveA(alumnos.map(a=>a.id===editAlumno.id?{...a,...d}:a));toast2("Alumno actualizado");}
            else{saveA([...alumnos,{...d,id:Date.now().toString()}]);toast2("Alumno agregado");}
            playMarimba(); setModalAlumno(false);
          }}
          onClose={()=>setModalAlumno(false)}/>
      </Sheet>}

      {modalClase && <Sheet onClose={()=>setModalClase(false)}>
        <ClaseForm alumnos={alumnos}
          onSave={d=>{ saveC([...clases,{...d,id:Date.now().toString()}]); playMarimba(); toast2("Clase guardada ✓"); setModalClase(false); }}
          onClose={()=>setModalClase(false)}/>
      </Sheet>}

      {delConfirm && <Sheet onClose={()=>setDelConfirm(null)}>
        <div style={R.mHd}><span style={R.mTit}>Confirmar</span><button style={R.xBtn} onClick={()=>setDelConfirm(null)}>×</button></div>
        <p style={{color:"#bbb",fontSize:12,margin:"0 0 16px"}}>
          {delConfirm.type==="alumno"?"¿Eliminar alumno y todas sus clases?":"¿Eliminar esta clase?"}
        </p>
        <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
          <BigBtn onClick={()=>setDelConfirm(null)} outline sm>Cancelar</BigBtn>
          <BigBtn color="#e57373" sm onClick={()=>{
            if(delConfirm.type==="alumno"){saveA(alumnos.filter(a=>a.id!==delConfirm.id));saveC(clases.filter(c=>c.alumnoId!==delConfirm.id));toast2("Eliminado");}
            else{saveC(clases.filter(c=>c.id!==delConfirm.id));toast2("Clase eliminada");}
            playMarimba(); setDelConfirm(null);
          }}>Eliminar</BigBtn>
        </div>
      </Sheet>}

      {toast && <div style={R.toast}>{toast}</div>}
    </div>
  );
}

/* ── BIG BULKY BUTTON ── */
function BigBtn({ children, onClick, color="#4f8ef7", outline=false, sm=false }) {
  const [pressed, setPressed] = useState(false);
  return (
    <button
      style={{
        background: outline ? "transparent" : color,
        color: outline ? "#888" : "#fff",
        border: outline ? "2px solid #333" : "none",
        borderRadius: sm ? 10 : 14,
        padding: sm ? "10px 16px" : "13px 22px",
        fontSize: sm ? 12 : 14,
        fontFamily: F, fontWeight:800,
        cursor:"pointer",
        letterSpacing: 0.3,
        transform: pressed ? "scale(0.95)" : "scale(1)",
        transition: "transform .08s, box-shadow .08s",
        boxShadow: pressed ? "none" : (outline ? "none" : `0 4px 14px ${color}55`),
      }}
      onPointerDown={()=>setPressed(true)}
      onPointerUp={()=>setPressed(false)}
      onPointerLeave={()=>setPressed(false)}
      onClick={onClick}
    >{children}</button>
  );
}

/* ── ALUMNO FORM ── */
function AlumnoForm({ alumno, onSave, onClose }) {
  const [form, setForm] = useState({ nombre:alumno?.nombre||"", instrumento:alumno?.instrumento||"", notas:alumno?.notas||"" });
  const s = k => e => setForm(f=>({...f,[k]:e.target.value}));
  return (
    <div>
      <div style={R.mHd}><span style={R.mTit}>{alumno?"Editar alumno":"Nuevo alumno"}</span><button style={R.xBtn} onClick={onClose}>×</button></div>
      <Lbl>Nombre *</Lbl>
      <input style={inp} value={form.nombre} onChange={s("nombre")} placeholder="Nombre del alumno" autoFocus/>
      <Lbl>Instrumento</Lbl>
      <select style={inp} value={form.instrumento} onChange={s("instrumento")}>
        <option value="">— elegir —</option>
        {INSTRUMENTOS.map(i=><option key={i}>{i}</option>)}
      </select>
      <Lbl>Notas</Lbl>
      <input style={inp} value={form.notas} onChange={s("notas")} placeholder="Opcional"/>
      <div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:16}}>
        <BigBtn outline sm onClick={onClose}>Cancelar</BigBtn>
        <BigBtn sm onClick={()=>form.nombre.trim()&&onSave(form)}>{alumno?"Guardar":"Agregar"}</BigBtn>
      </div>
    </div>
  );
}

/* ── CLASE FORM ── */
function ClaseForm({ alumnos, onSave, onClose }) {
  const [form, setForm] = useState({ alumnoId:alumnos[0]?.id||"", fecha:today(), instrumento:"", partituras:"", comentarios:"" });
  const s = k => e => setForm(f=>({...f,[k]:e.target.value}));
  return (
    <div>
      <div style={R.mHd}><span style={R.mTit}>Nueva clase</span><button style={R.xBtn} onClick={onClose}>×</button></div>
      {alumnos.length===0
        ? <p style={{color:"#e57373",fontSize:11,margin:"8px 0"}}>Primero agrega un alumno.</p>
        : <>
            <Lbl>Alumno</Lbl>
            <select style={inp} value={form.alumnoId} onChange={s("alumnoId")}>
              {alumnos.map(a=><option key={a.id} value={a.id}>{a.nombre}</option>)}
            </select>
          </>}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
        <div><Lbl>Fecha</Lbl><input style={inp} type="date" value={form.fecha} onChange={s("fecha")}/></div>
        <div>
          <Lbl>Instrumento</Lbl>
          <select style={inp} value={form.instrumento} onChange={s("instrumento")}>
            <option value="">—</option>
            {INSTRUMENTOS.map(i=><option key={i}>{i}</option>)}
          </select>
        </div>
      </div>
      <Lbl>🎼 Partituras para próxima clase</Lbl>
      <textarea style={{...inp,height:52,resize:"none"}} value={form.partituras} onChange={s("partituras")} placeholder="Ej: Für Elise p.3, escala de Re…"/>
      <Lbl>💬 Comentarios</Lbl>
      <textarea style={{...inp,height:40,resize:"none"}} value={form.comentarios} onChange={s("comentarios")} placeholder="Progreso, notas…"/>
      <div style={{display:"flex",gap:10,justifyContent:"flex-end",marginTop:16}}>
        <BigBtn outline sm onClick={onClose}>Cancelar</BigBtn>
        <BigBtn sm onClick={()=>form.alumnoId&&form.fecha&&onSave(form)}>Guardar clase</BigBtn>
      </div>
    </div>
  );
}

/* ── SMALL HELPERS ── */
function Lbl({ children }) {
  return <div style={{fontSize:9,color:"#555",textTransform:"uppercase",letterSpacing:.6,margin:"9px 0 3px"}}>{children}</div>;
}
function Sheet({ children, onClose }) {
  return (
    <div style={R.overlay} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={R.sheet}>{children}</div>
    </div>
  );
}
function SecHdr({ title, action }) {
  return (
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",margin:"8px 0 3px"}}>
      <span style={{fontSize:10,color:"#555",textTransform:"uppercase",letterSpacing:.8}}>{title}</span>
      {action}
    </div>
  );
}
function ClaseRow({ c, al, onDel }) {
  return (
    <div style={R.cRow}>
      <div style={{...R.dot, background:aColor(c.alumnoId)}}/>
      <div style={{flex:1}}>
        <div style={R.cN}>
          {al?.nombre||"—"}
          {c.instrumento && <span style={R.badge}>{INST_EMOJI[c.instrumento]||"🎵"} {c.instrumento}</span>}
        </div>
        {c.partituras && <div style={R.partText}>🎼 {c.partituras}</div>}
        {c.comentarios && <div style={R.cCom}>{c.comentarios}</div>}
      </div>
      <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4}}>
        <span style={R.cDate}>{fmtDate(c.fecha)}</span>
        <button style={R.delBtn} onClick={onDel}>×</button>
      </div>
    </div>
  );
}
function Empty({ msg="Sin clases aún" }) {
  return <div style={{textAlign:"center",padding:"18px 0",color:"#444",fontSize:11}}>📭 {msg}</div>;
}

/* ── STYLES ── */
const R = {
  root:     { display:"flex", flexDirection:"column", height:"100vh", maxWidth:430, margin:"0 auto", background:"#0a0c10", color:"#e8e8e8", fontFamily:F, fontWeight:"bold", overflow:"hidden" },
  top:      { display:"flex", alignItems:"center", justifyContent:"space-between", padding:"12px 16px 10px", background:"#13151a", borderBottom:"1px solid #1e2028", flexShrink:0 },
  logo:     { fontSize:15, fontWeight:800, color:"#fff" },
  body:     { flex:1, overflowY:"auto", padding:"10px 13px 6px" },
  page:     { display:"flex", flexDirection:"column", gap:6 },
  grid4:    { display:"grid", gridTemplateColumns:"1fr 1fr", gap:7 },
  sCard:    { background:"#13151a", border:"1px solid #1e2028", borderRadius:9, padding:"10px 9px", display:"flex", flexDirection:"column", gap:2 },
  sVal:     { fontSize:20, fontWeight:800, color:"#fff", lineHeight:1 },
  sLbl:     { fontSize:9, color:"#555" },
  list:     { display:"flex", flexDirection:"column", gap:5 },
  cRow:     { background:"#13151a", border:"1px solid #1e2028", borderRadius:8, padding:"9px 10px", display:"flex", alignItems:"flex-start", gap:8 },
  partRow:  { background:"#13151a", border:"1px solid #2a3a1e", borderRadius:8, padding:"9px 10px", display:"flex", alignItems:"center", gap:8, borderLeft:"3px solid #82E0AA" },
  dot:      { width:8, height:8, borderRadius:"50%", flexShrink:0, marginTop:3 },
  cN:       { fontSize:11, color:"#e8e8e8", display:"flex", alignItems:"center", gap:5, flexWrap:"wrap" },
  badge:    { background:"#1e2028", borderRadius:4, padding:"1px 5px", fontSize:9, color:"#aaa" },
  partText: { fontSize:11, color:"#82E0AA", marginTop:2 },
  cCom:     { fontSize:10, color:"#555", marginTop:1 },
  cDate:    { fontSize:9, color:"#444" },
  delBtn:   { background:"none", border:"none", color:"#333", fontSize:16, cursor:"pointer", padding:0, lineHeight:1 },
  chips:    { display:"flex", gap:7, flexWrap:"wrap" },
  chip:     { background:"#13151a", border:"2px solid", borderRadius:8, padding:"6px 9px", display:"flex", alignItems:"center", gap:7 },
  av:       { width:26, height:26, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, color:"#111", fontWeight:800, flexShrink:0 },
  chipN:    { fontSize:11, color:"#e8e8e8" },
  chipS:    { fontSize:9, color:"#555" },
  aCard:    { background:"#13151a", border:"1px solid #1e2028", borderLeft:"3px solid", borderRadius:8, padding:"10px 11px", display:"flex", alignItems:"center", gap:10 },
  aN:       { fontSize:12, color:"#fff" },
  aSub:     { fontSize:10, color:"#4f8ef7", marginTop:1 },
  aStat:    { fontSize:9, color:"#444", marginTop:1 },
  ico:      { background:"none", border:"none", cursor:"pointer", padding:4, fontSize:14 },
  sel:      { background:"#0a0c10", border:"1px solid #252830", borderRadius:5, color:"#e8e8e8", padding:"4px 7px", fontSize:10, outline:"none", fontFamily:F, fontWeight:"bold" },
  nav:      { display:"flex", background:"#13151a", borderTop:"1px solid #1e2028", flexShrink:0 },
  nBtn:     { flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"10px 0 8px", background:"none", border:"none", borderTop:"2px solid transparent", color:"#444", cursor:"pointer", gap:2, fontFamily:F, fontSize:22, letterSpacing:0 },
  nAct:     { color:"#4f8ef7", borderTop:"2px solid #4f8ef7" },
  overlay:  { position:"fixed", inset:0, background:"rgba(0,0,0,.78)", display:"flex", alignItems:"flex-end", justifyContent:"center", zIndex:100 },
  sheet:    { background:"#13151a", borderRadius:"14px 14px 0 0", padding:"16px 15px 30px", width:"100%", maxWidth:430 },
  mHd:      { display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 },
  mTit:     { fontSize:14, fontWeight:800, color:"#fff" },
  xBtn:     { background:"none", border:"none", color:"#555", fontSize:22, cursor:"pointer", lineHeight:1 },
  toast:    { position:"fixed", bottom:74, left:"50%", transform:"translateX(-50%)", background:"#22c55e", color:"#fff", borderRadius:16, padding:"8px 18px", fontSize:11, zIndex:200, whiteSpace:"nowrap", fontFamily:F, fontWeight:"bold" },
};

const css = `
  * { box-sizing:border-box; } body { margin:0; background:#0a0c10; }
  input:focus, select:focus, textarea:focus { border-color:#4f8ef7!important; }
  ::-webkit-scrollbar { width:3px; }
  ::-webkit-scrollbar-thumb { background:#1e2028; border-radius:4px; }
`;
