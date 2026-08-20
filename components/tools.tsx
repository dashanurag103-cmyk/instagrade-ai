"use client";

import { useState } from "react";
import { ArrowRight, Check, Sparkles } from "lucide-react";

const tools = [
  ["Bio analyzer", "Score clarity, positioning and next-step signals."],
  ["Caption analyzer", "Find weak hooks and generic wording."],
  ["Highlight planner", "Build a compact visitor navigation system."],
  ["Username & name", "Improve recognition and niche clarity."],
  ["Aesthetic brief", "Turn a style goal into a practical visual direction."],
];

export default function Tools() {
  const [selected, setSelected] = useState(0);
  const [text, setText] = useState("");
  const [result, setResult] = useState<string[]>([]);

  function analyze() {
    const value = text.trim();
    if (!value) return;
    if (selected === 0) setResult(["Lead with who you help + what you offer.", "Make the first two lines understandable without extra context.", "End with one clear action when the account needs conversion."]);
    if (selected === 1) setResult(["Make the opening more specific.", "Replace generic motivation with one concrete observation or story.", "Give the reader a reason to continue or respond."]);
    if (selected === 2) setResult(["ABOUT", "WORK", "RESULTS", "FAQ", "RESOURCES"]);
    if (selected === 3) setResult(["Keep the visible name easy to recognize.", "Avoid unnecessary numbers or clutter when a cleaner version is available.", "Make the name field reinforce your niche."]);
    if (selected === 4) setResult(["Choose one visual mood and repeat it consistently.", "Use a simple palette with 2–4 dominant tones.", "Keep covers and editing consistent rather than forcing identical posts."]);
  }

  return <main className="page-shell"><section className="tools-shell"><div className="eyebrow"><Sparkles size={14} /> free tools</div><h1>Fix one part of your Instagram.</h1><p className="lead">Use these smaller tools without running a full profile audit.</p><div className="tool-tabs">{tools.map(([name]) => <button type="button" key={name} className={selected === tools.findIndex((x) => x[0] === name) ? "selected" : ""} onClick={() => { setSelected(tools.findIndex((x) => x[0] === name)); setResult([]); }}>{name}</button>)}</div><div className="tool-editor"><label>{tools[selected][1]}</label><textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste your bio, caption, highlight list, username, or aesthetic goal…" /><div className="actions"><span /><button className="primary-btn" onClick={analyze}>Analyze <ArrowRight size={16} /></button></div></div>{result.length > 0 && <section className="tool-result">{result.map((item) => <div key={item}><Check size={15} /><span>{item}</span></div>)}</section>}</section></main>;
}
