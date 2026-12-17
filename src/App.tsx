import { useMemo, useRef, useState } from "react";
import {
  CartesianGrid, ComposedChart, Line, Scatter, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, ReferenceLine
} from "recharts";
import {
  Activity, ChartNoAxesCombined, Plus, Trash2, Download, Share2,
  FlaskConical, RotateCcw, Check, AlertCircle
} from "lucide-react";

type Point = { id: number; x: string; y: string };
type PlotPoint = { x: number; y: number };
type Quadrant = "1" | "2" | "3" | "4";

const initialRows = (): Point[] => [
  { id: 1, x: "10", y: "15" },
  { id: 2, x: "20", y: "25" },
  { id: 3, x: "30", y: "35" },
  { id: 4, x: "40", y: "45" },
  { id: 5, x: "50", y: "55" },
];

function App() {
  const [rows, setRows] = useState<Point[]>(initialRows);
  const [title, setTitle] = useState("Temperature vs Resistance");
  const [xLabel, setXLabel] = useState("Temperature (°C)");
  const [yLabel, setYLabel] = useState("Resistance (Ω)");
  const [kind, setKind] = useState<"line" | "scatter" | "bar">("line");
  const [quadrant, setQuadrant] = useState<Quadrant>("1");
  const [twoLayout, setTwoLayout] = useState("I-II");
  const [threeLayout, setThreeLayout] = useState("I-II-III");
  const [plotted, setPlotted] = useState<PlotPoint[] | null>(initialRows().map(r => ({x:+r.x,y:+r.y})));
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const graphWrap = useRef<HTMLDivElement>(null);

  const valid = useMemo(() => rows
    .filter(r => r.x.trim() !== "" && r.y.trim() !== "")
    .map(r => ({ x: Number(r.x), y: Number(r.y) }))
    .filter(p => Number.isFinite(p.x) && Number.isFinite(p.y)), [rows]);

  const invalidCount = rows.filter(r =>
    (r.x.trim() === "") !== (r.y.trim() === "") ||
    (r.x.trim() !== "" && r.y.trim() !== "" &&
      (!Number.isFinite(Number(r.x)) || !Number.isFinite(Number(r.y))))
  ).length;

  const outside = (p: PlotPoint) => {
    if (quadrant === "1") return p.x < 0 || p.y < 0;
    if (quadrant === "2") return twoLayout === "I-II" ? p.y < 0 : twoLayout === "II-III" ? p.x > 0 : twoLayout === "III-IV" ? p.y > 0 : p.x < 0;
    if (quadrant === "3") {
      const layouts: Record<string, (p: PlotPoint) => boolean> = {
        "I-II-III": p => p.x > 0 && p.y < 0,
        "I-II-IV": p => p.x < 0 && p.y < 0,
        "I-III-IV": p => p.x < 0 && p.y > 0,
        "II-III-IV": p => p.x > 0 && p.y > 0,
      };
      return layouts[threeLayout](p);
    }
    return false;
  };

  const generate = () => {
    setNotice(""); setError("");
    if (invalidCount) { setError("Please complete or correct every partially filled row."); return; }
    if (valid.length < 2) { setError("Enter at least two complete coordinate pairs."); return; }
    const bad = valid.filter(outside);
    if (bad.length) { setError(`${bad.length} point(s) fall outside the selected quadrant layout. Change the layout or edit the coordinates.`); return; }
    setPlotted(valid);
    setNotice("Graph generated successfully.");
  };

  const clear = () => {
    setRows([{id:Date.now(),x:"",y:""},{id:Date.now()+1,x:"",y:""},{id:Date.now()+2,x:"",y:""},{id:Date.now()+3,x:"",y:""},{id:Date.now()+4,x:"",y:""}]);
    setPlotted(null); setError(""); setNotice("Coordinate data cleared.");
  };
  const sample = () => {
    setRows(initialRows()); setPlotted(null); setError(""); setNotice("Sample data loaded. Select Generate Graph to plot it.");
  };
  const addRow = () => setRows(old => [...old, {id:Date.now()+Math.random(),x:"",y:""}]);
  const updateRow = (id:number, field:"x"|"y", value:string) =>
    setRows(old => old.map(r => r.id === id ? {...r,[field]:value} : r));

  const ranges = useMemo(() => {
    const data = plotted ?? [];
    const xs = data.map(p => p.x).filter(Number.isFinite);
    const ys = data.map(p => p.y).filter(Number.isFinite);
    const extent = (values: number[], axis: "x" | "y") => {
      // Four quadrants means a genuinely two-sided coordinate plane:
      // give each axis equal room below/above (or left/right) of zero.
      // This keeps the origin in the centre even when all entered values
      // happen to be positive or all happen to be negative.
      if (quadrant === "4") {
        const maxAbs = Math.max(1, ...values.map(value => Math.abs(value)));
        const limit = maxAbs * 1.12;
        return [-limit, limit] as [number, number];
      }

      let low = Math.min(0, ...values);
      let high = Math.max(0, ...values);
      if (low === high) { low -= 1; high += 1; }
      const span = high - low;
      low -= span * 0.12;
      high += span * 0.12;
      if (quadrant === "1") low = 0;
      if (quadrant === "2") {
        if (twoLayout === "I-II" && axis === "y") low = 0;
        if (twoLayout === "II-III" && axis === "x") high = 0;
        if (twoLayout === "I-IV" && axis === "x") low = 0;
        if (twoLayout === "III-IV" && axis === "y") high = 0;
      }
      if (quadrant === "3") {
        if (threeLayout === "I-II-III" && axis === "y") high = Math.max(high, 0.12 * Math.max(Math.abs(low), 1));
        if (threeLayout === "I-II-IV" && axis === "y") low = Math.min(low, -0.12 * Math.max(Math.abs(high), 1));
        if (threeLayout === "I-III-IV" && axis === "x") low = Math.min(low, -0.12 * Math.max(Math.abs(high), 1));
        if (threeLayout === "II-III-IV" && axis === "x") high = Math.max(high, 0.12 * Math.max(Math.abs(low), 1));
      }
      return [low, high] as [number, number];
    };
    const [xMin, xMax] = extent(xs, "x");
    const [yMin, yMax] = extent(ys, "y");
    return { xMin, xMax, yMin, yMax };
  }, [plotted, quadrant, twoLayout, threeLayout]);

  const exportPng = async () => {
    const svg = graphWrap.current?.querySelector("svg");
    if (!svg) { setError("Generate a graph before downloading."); return; }
    try {
      const clone = svg.cloneNode(true) as SVGSVGElement;
      clone.setAttribute("xmlns","http://www.w3.org/2000/svg");
      clone.setAttribute("width","1200"); clone.setAttribute("height","720");
      const style = document.createElementNS("http://www.w3.org/2000/svg","style");
      style.textContent = "text{font-family:Arial,sans-serif;}";
      clone.insertBefore(style,clone.firstChild);
      const svgText = new XMLSerializer().serializeToString(clone);
      const blob = new Blob([svgText],{type:"image/svg+xml;charset=utf-8"});
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width=2400; canvas.height=1440;
        const ctx=canvas.getContext("2d")!;
        ctx.fillStyle="#ffffff"; ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(img,0,0,canvas.width,canvas.height);
        URL.revokeObjectURL(url);
        canvas.toBlob(png => {
          if (!png) { setError("Could not export the graph."); return; }
          const link=document.createElement("a");
          link.href=URL.createObjectURL(png); link.download="plotlab-graph.png"; link.click();
          URL.revokeObjectURL(link.href); setNotice("PNG downloaded.");
        },"image/png");
      };
      img.onerror=()=>{URL.revokeObjectURL(url);setError("PNG export failed. Please try again.");};
      img.src=url;
    } catch { setError("PNG export is not available in this browser."); }
  };

  const share = async () => {
    const svg = graphWrap.current?.querySelector("svg");
    if (!svg) { setError("Generate a graph before sharing."); return; }
    try {
      const clone=svg.cloneNode(true) as SVGSVGElement;
      clone.setAttribute("xmlns","http://www.w3.org/2000/svg");
      const blob=new Blob([new XMLSerializer().serializeToString(clone)],{type:"image/svg+xml"});
      const url=URL.createObjectURL(blob);
      const img=new Image();
      img.onload=async()=>{
        const canvas=document.createElement("canvas"); canvas.width=1600; canvas.height=960;
        const ctx=canvas.getContext("2d")!; ctx.fillStyle="#fff";ctx.fillRect(0,0,1600,960);ctx.drawImage(img,0,0,1600,960);
        URL.revokeObjectURL(url);
        canvas.toBlob(async png=>{
          if (!png) return;
          const file=new File([png],"plotlab-graph.png",{type:"image/png"});
          try {
            if (navigator.canShare?.({files:[file]}) && navigator.share) {
              await navigator.share({title:"PlotLab Graph",text:title,files:[file]});
            } else if (navigator.share) {
              await navigator.share({title:"PlotLab Graph",text:title,url:location.href});
            } else {
              await navigator.clipboard.writeText(location.href);
              setNotice("Website link copied. PNG download is available separately.");
            }
          } catch (e) {
            if ((e as Error).name !== "AbortError") setError("Sharing was cancelled or is unavailable.");
          }
        },"image/png");
      };
      img.src=url;
    } catch { setError("Sharing is not supported in this browser."); }
  };

  const ordered = plotted ? [...plotted].sort((a,b)=>a.x-b.x) : [];
  const xDomain:[number,number]=[ranges.xMin,ranges.xMax];
  const yDomain:[number,number]=[ranges.yMin,ranges.yMax];

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-icon"><ChartNoAxesCombined size={22}/></span><span>Plot<span>Lab</span></span></a>
        <nav><a href="#data">Graph Plotter</a><a href="#about">About</a></nav>
        <span className="top-pill"><span className="pulse"/> Scientific Workspace</span>
      </header>

      <main>
        <section className="hero">
          <div className="eyebrow"><Activity size={15}/> ENGINEERING PHYSICS TOOL</div>
          <h1>Automated Graph <span>Plotter</span></h1>
          <p>Transform your experimental data into accurate scientific graphs in seconds.</p>
        </section>

        <section className="workspace">
          <div className="section-heading"><span className="step">01</span><div><h2>Coordinate Data</h2><p>Enter your experimental X and Y values.</p></div></div>
          <div className="panel data-panel" id="data">
            <div className="table-head"><span>Coordinate values</span><span className="row-count">{rows.length} rows</span></div>
            <div className="data-table">
              <div className="table-row table-labels"><span>#</span><span>X Coordinate</span><span>Y Coordinate</span><span></span></div>
              {rows.map((r,i)=><div className="table-row" key={r.id}>
                <span className="serial">{String(i+1).padStart(2,"0")}</span>
                <input aria-label={`Row ${i+1} X coordinate`} inputMode="decimal" value={r.x} placeholder="Enter X" onChange={e=>updateRow(r.id,"x",e.target.value)}/>
                <input aria-label={`Row ${i+1} Y coordinate`} inputMode="decimal" value={r.y} placeholder="Enter Y" onChange={e=>updateRow(r.id,"y",e.target.value)}/>
                <button className="icon-btn delete-btn" title="Delete row" onClick={()=>setRows(old=>old.filter(p=>p.id!==r.id))}><Trash2 size={16}/></button>
              </div>)}
            </div>
            <div className="table-actions">
              <button className="btn btn-light" onClick={addRow}><Plus size={16}/> Add Row</button>
              <div className="action-right">
                <button className="btn btn-quiet" onClick={sample}><FlaskConical size={16}/> Sample Data</button>
                <button className="btn btn-quiet danger-text" onClick={clear}><RotateCcw size={16}/> Clear All</button>
              </div>
            </div>
          </div>

          <div className="section-heading config-heading"><span className="step">02</span><div><h2>Graph Configuration</h2><p>Customize the appearance and coordinate plane.</p></div></div>
          <div className="panel config-panel">
            <div className="form-grid">
              <label className="field full"><span>Graph Title</span><input value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Temperature vs Resistance"/></label>
              <label className="field"><span>X-Axis Label</span><input value={xLabel} onChange={e=>setXLabel(e.target.value)} placeholder="e.g. Temperature (°C)"/></label>
              <label className="field"><span>Y-Axis Label</span><input value={yLabel} onChange={e=>setYLabel(e.target.value)} placeholder="e.g. Resistance (Ω)"/></label>
            </div>
            <div className="config-divider"/>
            <div className="choice-grid">
              <div className="choice-block"><span className="field-title">Graph Type</span><div className="segmented">
                <button className={kind==="line"?"selected":""} onClick={()=>setKind("line")}><Activity size={16}/> Line Graph</button>
                <button className={kind==="scatter"?"selected":""} onClick={()=>setKind("scatter")}><ChartNoAxesCombined size={16}/> Scatter Plot</button>
                <button className={kind==="bar"?"selected":""} onClick={()=>setKind("bar")}><Activity size={16}/> Bar Graph</button>
              </div></div>
              <div className="choice-block"><span className="field-title">Coordinate Plane</span><div className="quad-grid">
                {(["1","2","3","4"] as Quadrant[]).map(q=><button key={q} className={`quad-card ${quadrant===q?"active":""}`} onClick={()=>setQuadrant(q)}><strong>{q}</strong><span>{q==="1"?"Quadrant": "Quadrants"}</span></button>)}
              </div></div>
            </div>
            {quadrant==="2" && <label className="field layout-select"><span>Two-quadrant arrangement</span><select value={twoLayout} onChange={e=>setTwoLayout(e.target.value)}><option value="I-II">Quadrants I &amp; II</option><option value="I-IV">Quadrants I &amp; IV</option><option value="II-III">Quadrants II &amp; III</option><option value="III-IV">Quadrants III &amp; IV</option></select></label>}
            {quadrant==="3" && <label className="field layout-select"><span>Three-quadrant arrangement</span><select value={threeLayout} onChange={e=>setThreeLayout(e.target.value)}><option value="I-II-III">Quadrants I, II &amp; III</option><option value="I-II-IV">Quadrants I, II &amp; IV</option><option value="I-III-IV">Quadrants I, III &amp; IV</option><option value="II-III-IV">Quadrants II, III &amp; IV</option></select></label>}
            <button className="generate-btn" onClick={generate}><ChartNoAxesCombined size={19}/> Generate Graph <span>→</span></button>
            {error && <div className="feedback error"><AlertCircle size={16}/>{error}</div>}
            {notice && <div className="feedback success"><Check size={16}/>{notice}</div>}
          </div>

          <div className="section-heading graph-heading"><span className="step">03</span><div><h2>Generated Graph</h2><p>Your plotted experimental data, ready to export.</p></div></div>
          <div className="panel graph-panel">
            <div className="graph-title-row"><div><h3>{title || "Generated Graph"}</h3><p>{plotted?.length ?? 0} coordinate points plotted</p></div><span className="graph-status"><span/> {plotted ? "Ready" : "Awaiting data"}</span></div>
            <div className="chart-wrap" ref={graphWrap}>
              {plotted && plotted.length >= 2 ? <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={ordered} margin={{top:16,right:22,bottom:24,left:12}}>
                  <CartesianGrid stroke="#e8eef5" strokeDasharray="3 5"/>
                  <XAxis type="number" dataKey="x" domain={xDomain} tick={{fill:"#64748b",fontSize:11}} tickFormatter={(v) => Math.abs(Number(v)) < 1e-10 ? "0" : Number(Number(v).toPrecision(4)).toString()} tickLine={false} axisLine={false} label={{value:xLabel,position:"insideBottom",offset:-12,fill:"#475569",fontSize:12}}/>
                  <YAxis type="number" dataKey="y" domain={yDomain} tick={{fill:"#64748b",fontSize:11}} tickFormatter={(v) => Math.abs(Number(v)) < 1e-10 ? "0" : Number(Number(v).toPrecision(4)).toString()} tickLine={false} axisLine={false} label={{value:yLabel,angle:-90,position:"insideLeft",fill:"#475569",fontSize:12}}/>
                  <Tooltip cursor={{stroke:"#94a3b8",strokeDasharray:"4 4"}} contentStyle={{border:"1px solid #dbe5ef",borderRadius:12,boxShadow:"0 8px 24px #102a4314"}}/>
                  <ReferenceLine x={0} stroke="#334155" strokeWidth={2}/>
                  <ReferenceLine y={0} stroke="#334155" strokeWidth={2}/>
                  {kind==="line" && <Line data={ordered} type="linear" dataKey="y" stroke="#2478ce" strokeWidth={3} dot={{r:5,fill:"#2478ce",stroke:"#fff",strokeWidth:2}} activeDot={{r:7}} isAnimationActive={false}/>}
                  {kind==="scatter" && <Scatter data={ordered} dataKey="y" fill="#2478ce" shape="circle"/>}
                  {kind==="bar" && <Bar data={ordered} dataKey="y" fill="#2478ce" maxBarSize={42} radius={[5,5,0,0]}/> }
                </ComposedChart>
              </ResponsiveContainer> : <div className="empty-graph"><div className="empty-icon"><ChartNoAxesCombined size={30}/></div><strong>Your graph will appear here</strong><span>Enter coordinate values and select Generate Graph.</span></div>}
            </div>
            <div className="graph-actions">
              <button className="btn btn-primary" disabled={!plotted} onClick={exportPng}><Download size={17}/> Download Graph (PNG)</button>
              <button className="btn btn-share" disabled={!plotted} onClick={share}><Share2 size={17}/> Share Graph</button>
            </div>
          </div>
        </section>
        <footer id="about"><a className="brand footer-brand" href="#"><span className="brand-icon"><ChartNoAxesCombined size={18}/></span><span>Plot<span>Lab</span></span></a><span>Scientific graph plotting, made simple.</span><span>© {new Date().getFullYear()} PlotLab</span></footer>
      </main>
    </div>
  );
}

export default App;
