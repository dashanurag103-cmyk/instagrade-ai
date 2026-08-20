"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, Check, CircleAlert, ExternalLink, MessageCircle, Send, ShieldCheck, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import type { AccountTypeId, GoalId } from "../lib/data";
import type { LiveAuditPayload } from "../lib/types";

function compact(value: number | undefined) {
  if (value == null) return "—";
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join("").toUpperCase() || "IG";
}

function mediaProxy(url?: string) {
  if (!url) return "";
  return `/api/image-proxy?url=${encodeURIComponent(url)}`;
}

export default function ProfileAudit({ payload, accountType, goal, onBack }: { payload: LiveAuditPayload; accountType: AccountTypeId; goal: GoalId; onBack: () => void }) {
  const { profile, score, signals } = payload;
  const ai = (payload as LiveAuditPayload & { ai?: any }).ai;
  const [message, setMessage] = useState("");
  const [chatReply, setChatReply] = useState<string | null>(null);
  const [chatLoading, setChatLoading] = useState(false);
  const tone = useMemo(() => score.overall >= 80 ? "Strong foundation" : score.overall >= 65 ? "Good base, clear opportunities" : "Needs clearer positioning", [score.overall]);

  async function askAI(prefill?: string) {
    const text = (prefill ?? message).trim();
    if (!text || chatLoading) return;
    setMessage(text);
    setChatLoading(true);
    setChatReply(null);
    try {
      const response = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, request: text }),
        cache: "no-store",
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) throw new Error(data?.message || "AI request failed.");
      setChatReply(data.answer || data.ai?.summary || "I couldn't generate a response.");
    } catch (error) {
      setChatReply(error instanceof Error ? error.message : "AI request failed.");
    } finally {
      setChatLoading(false);
    }
  }

  const posts = (profile.latestPosts || []).filter((p) => p.displayUrl || p.imageUrl || p.thumbnailUrl).slice(0, 6);
  const avatarUrl = mediaProxy(profile.profilePicUrlHD || profile.profilePicUrl);

  return <main className="page-shell result-shell">
    <section className="result-hero">
      <div className="live-label"><span className="pulse-dot" /> LIVE PROFILE AUDIT</div>
      <div className="profile-summary">
        <div className="avatar-wrap">
          {avatarUrl ? <img src={avatarUrl} alt={`${profile.username} profile`} loading="eager" onError={(e) => { e.currentTarget.style.display = "none"; e.currentTarget.nextElementSibling?.classList.remove("hidden"); }} /> : null}
          <div className={`avatar-fallback ${avatarUrl ? "hidden" : ""}`}>{initials(profile.fullName || profile.username)}</div>
        </div>
        <div className="profile-copy">
          <div className="handle-row"><h2>@{profile.username}</h2><span className="type-chip">{accountType}</span></div>
          <div className="full-name">{profile.fullName || "Name not provided"}</div>
          <p className="bio-preview">{profile.biography || "No public bio returned."}</p>
          <div className="stats"><span>{compact(profile.followers)} <small>followers</small></span><span>{compact(profile.following)} <small>following</small></span><span>{compact(profile.postsCount)} <small>posts</small></span></div>
          <div className="observed"><span><ShieldCheck size={13} /> Public data observed</span><span>{signals.captionsAnalyzed} captions</span><span>{profile.externalUrl ? "Website found" : "No website observed"}</span></div>
        </div>
        <div className="score-circle"><strong>{score.overall}</strong><span>/ 100</span></div>
      </div>
      <div className="result-tone">{tone} · goal: {goal}</div>
    </section>

    {posts.length > 0 && <section className="media-section">
      <div className="section-heading"><div><div className="panel-kicker"><Sparkles size={14} /> Recent public posts</div><h3>What your visitors can see</h3></div><span>{posts.length} preview{posts.length === 1 ? "" : "s"}</span></div>
      <div className="media-grid">
        {posts.map((post, index) => {
          const src = mediaProxy(post.displayUrl || post.imageUrl || post.thumbnailUrl);
          return <motion.article key={post.id || `${post.timestamp}-${index}`} className="media-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }}>
            {src ? <img src={src} alt="Public Instagram post preview" loading="lazy" onError={(e) => { e.currentTarget.style.display = "none"; e.currentTarget.nextElementSibling?.classList.remove("hidden"); }} /> : null}
            <div className="media-fallback hidden">No image returned</div>
            {post.caption && <p>{post.caption}</p>}
          </motion.article>;
        })}
      </div>
    </section>}

    <section className="insight-grid">
      {ai?.enabled ? <motion.div className="ai-card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}><div className="panel-kicker"><Sparkles size={14} /> AI interpretation <span>{ai.confidence} confidence</span></div><h3>{ai.positioning}</h3><p>{ai.summary}</p>{ai.topIssues?.map((x: any) => <div className="ai-issue" key={x.title}><strong>{x.title}</strong><span>{x.why}</span><em>{x.fix}</em></div>)}</motion.div> : <div className="ai-card muted"><div className="panel-kicker"><Sparkles size={14} /> AI interpretation</div><h3>Rule-based audit is ready.</h3><p>{ai?.note || "AI is currently unavailable. Your core profile score is still valid for the observed data."}</p></div>}
      <div className="coverage-card"><div><strong>Observed</strong><span>Bio, name, website, profile image, professional metadata and returned public captions/media.</span></div><div><strong>Not scored as observed</strong><span>Highlights and visual style details when the provider did not return them.</span></div></div>
    </section>

    <section className="category-grid">{score.categories.map((item, index) => <motion.article className={`category-card ${item.priority}`} key={item.key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.035 }}><div className="category-top"><div className="category-icon">{item.priority === "high" ? <CircleAlert size={16} /> : <Check size={16} />}</div><div><strong>{item.label}</strong><small>{item.observed ? `${item.priority} priority` : "not observed"}</small></div><b>{item.observed ? item.score : "—"}</b></div><div className="meter"><i style={{ width: `${item.observed ? item.score : 0}%` }} /></div><p>{item.note}</p></motion.article>)}</section>

    <section className="priority-grid"><div className="priority-card"><div className="panel-kicker">Highest priority</div><h3>{score.highestPriority.title}</h3><p>{score.highestPriority.body}</p><div className="fix-box"><strong>Recommended fix</strong><span>{score.highestPriority.recommendation}</span></div></div><div className="quick-card"><div className="panel-kicker">Quick wins</div>{score.quickWins.map((win) => <div className="quick-row" key={win}><Check size={14} /><span>{win}</span></div>)}</div></section>

    <section className="ai-chat-card">
      <div className="panel-kicker"><MessageCircle size={15} /> Ask InstaGrade</div>
      <h3>Tell me what you want to improve.</h3>
      <p>Ask naturally—your profile, selected account type and audit are already in context.</p>
      <div className="chat-suggestions">
        {["Suggest a better bio", "How can I improve my profile picture?", "Give me 3 highlight ideas", "Make my profile look more premium"].map((text) => <button key={text} type="button" onClick={() => askAI(text)}>{text}</button>)}
      </div>
      <div className="chat-input-row">
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="e.g. suggest me a clean educator bio" rows={3} />
        <button type="button" className="primary-btn" onClick={() => askAI()} disabled={!message.trim() || chatLoading}>{chatLoading ? "Thinking…" : "Ask"} <Send size={15} /></button>
      </div>
      {chatReply && <motion.div className="chat-reply" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}><strong>InstaGrade</strong><div>{chatReply}</div></motion.div>}
    </section>

    <div className="result-actions"><button className="ghost-btn" onClick={onBack}><ArrowLeft size={16} /> Analyze another profile</button>{profile.externalUrl && <a className="primary-btn" href={profile.externalUrl} target="_blank" rel="noreferrer">Open website <ExternalLink size={15} /></a>}</div>
  </main>;
}
