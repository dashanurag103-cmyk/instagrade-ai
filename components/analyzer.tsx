"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, LoaderCircle, Search, ShieldCheck, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { accountTypes, goals, type AccountTypeId, type GoalId } from "../lib/data";
import type { LiveAuditPayload } from "../lib/types";
import ProfileAudit from "./profile-audit";

const stageText = ["Finding the profile…", "Reading available public data…", "Building your audit…"];

function normalizeInput(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return trimmed.replace(/^@/, "");
}

export default function Analyzer() {
  const [step, setStep] = useState(1);
  const [accountType, setAccountType] = useState<AccountTypeId>("creator");
  const [goal, setGoal] = useState<GoalId>("branding");
  const [profileInput, setProfileInput] = useState("");
  const [customGoal, setCustomGoal] = useState("");
  const [checking, setChecking] = useState(false);
  const [stage, setStage] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [audit, setAudit] = useState<LiveAuditPayload | null>(null);

  const account = useMemo(() => accountTypes.find((a) => a.id === accountType)!, [accountType]);
  const normalized = useMemo(() => normalizeInput(profileInput), [profileInput]);
  const valid = Boolean(normalized);

  const startLookup = async () => {
    if (!valid) {
      setNotice("Please enter a valid Instagram username or public profile URL.");
      return;
    }
    setChecking(true);
    setNotice(null);
    setAudit(null);
    setStage(0);

    try {
      const startResponse = await fetch("/api/profile/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: normalized, accountType, goal, customGoal }),
        cache: "no-store",
      });
      const startData = await startResponse.json().catch(() => null);
      if (!startResponse.ok || !startData?.ok) throw new Error(startData?.message || "Could not start the public profile lookup.");

      const runId = String(startData.runId);
      const params = new URLSearchParams({ runId, accountType, goal, customGoal });
      let lastStatus = "RUNNING";

      for (let attempt = 0; attempt < 80; attempt++) {
        if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 2500));
        const response = await fetch(`/api/profile/status?${params.toString()}`, { cache: "no-store" });
        const data = await response.json().catch(() => null);
        lastStatus = data?.status || lastStatus;
        if (lastStatus === "SUCCEEDED" && data?.ok) {
          setStage(2);
          setAudit(data as LiveAuditPayload);
          setChecking(false);

          // AI is deliberately a second request so a Gemini failure never blocks the core audit.
          try {
            const aiResponse = await fetch("/api/ai/analyze", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(data),
              cache: "no-store",
            });
            const aiData = await aiResponse.json().catch(() => null);
            if (aiData?.ok && aiData.ai) setAudit((current) => current ? { ...current, ai: aiData.ai } as LiveAuditPayload : current);
          } catch {
            // Core audit stays usable when AI is unavailable.
          }
          return;
        }
        if (!data?.ok && ["FAILED", "ABORTED", "TIMED-OUT", "PRIVATE"].includes(lastStatus)) {
          throw new Error(data?.message || "The public profile could not be analyzed.");
        }
        setStage(Math.min(2, attempt < 5 ? 0 : attempt < 12 ? 1 : 2));
      }
      throw new Error("The profile lookup is taking too long. Please try again.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "This profile could not be analyzed.");
      setChecking(false);
    }
  };

  if (audit) return <ProfileAudit payload={audit} accountType={accountType} goal={goal} onBack={() => { setAudit(null); setStep(3); }} />;

  return (
    <main className="page-shell">
      <section className="analyzer-shell">
        <div className="topline"><span className="brand-dot" /> InstaGrade AI <span className="secure"><ShieldCheck size={14} /> no password required</span></div>
        <div className="stepper">
          {["Account", "Goal", "Profile"].map((label, index) => {
            const number = index + 1;
            const active = step === number;
            const done = step > number;
            return <div className="step-item" key={label}><div className={`step-circle ${active || done ? "active" : ""}`}>{done ? <Check size={15} /> : number}</div><span>{label}</span></div>;
          })}
        </div>

        <motion.section className="panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} key={step}>
          {step === 1 && (
            <>
              <div className="eyebrow">01 / account type</div>
              <h1>What kind of account are you building?</h1>
              <p className="lead">This changes the rules used to judge the profile. Choose the closest fit—your account doesn't have to be perfect yet.</p>
              <div className="choice-grid">{accountTypes.map((item) => <button type="button" key={item.id} className={`choice ${accountType === item.id ? "selected" : ""}`} onClick={() => setAccountType(item.id)}><span>{item.label}</span><small>{item.description}</small></button>)}</div>
              <div className="actions"><span /><button className="primary-btn" onClick={() => setStep(2)}>Continue <ArrowRight size={16} /></button></div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="eyebrow">02 / goal</div>
              <h1>What should InstaGrade help you improve?</h1>
              <p className="lead">Your goal changes what matters most in the score.</p>
              <div className="goal-grid">{goals.map((item) => <button type="button" key={item.id} className={`goal-pill ${goal === item.id ? "selected" : ""}`} onClick={() => setGoal(item.id)}>{item.label}</button>)}</div>
              <label className="field-label">Custom goal <span>optional</span></label>
              <input className="text-input" value={customGoal} onChange={(e) => setCustomGoal(e.target.value)} placeholder="e.g. clean, premium and not too corporate" />
              <div className="selected-note"><Sparkles size={15} /> <span><strong>{account.label}</strong> · goal-aware scoring enabled</span></div>
              <div className="actions"><button className="ghost-btn" onClick={() => setStep(1)}><ArrowLeft size={16} /> Back</button><button className="primary-btn" onClick={() => setStep(3)}>Continue <ArrowRight size={16} /></button></div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="eyebrow">03 / profile</div>
              <h1>Which Instagram profile should we grade?</h1>
              <p className="lead">Enter only a username or public profile URL. No bio, caption, highlight or DP forms.</p>
              <label className="field-label">Instagram username or profile URL</label>
              <div className={`profile-input ${notice ? "error" : ""}`}><Search size={21} /><input aria-label="Instagram username or profile URL" value={profileInput} onChange={(e) => { setProfileInput(e.target.value); setNotice(null); }} placeholder="@username or https://www.instagram.com/username/" /><span>Instagram</span></div>
              <div className="input-meta"><span>@</span>{valid ? <><b>Ready to check @{normalized}</b><small>✓ Valid format</small></> : <small>Public profiles only · no Instagram password</small>}</div>
              {checking && <div className="progress-card"><div className="progress-head"><LoaderCircle className="spin" size={18} /><strong>{stageText[stage]}</strong><span>{stage + 1}/3</span></div><div className="progress-bar"><i style={{ width: `${(stage + 1) * 33.33}%` }} /></div><small>We never ask for your Instagram password.</small></div>}
              {notice && <div className="notice error"><span>!</span>{notice}</div>}
              <div className="actions"><button className="ghost-btn" onClick={() => setStep(2)}><ArrowLeft size={16} /> Back</button><button className="primary-btn" disabled={checking || !valid} onClick={startLookup}>{checking ? "Analyzing…" : "Analyze profile"} <ArrowRight size={16} /></button></div>
            </>
          )}
        </motion.section>
      </section>
    </main>
  );
}
