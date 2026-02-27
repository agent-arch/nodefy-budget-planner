"use client";
import { useState, useMemo } from "react";

/* ── Channel data with benchmarks ── */
interface Channel {
  id: string;
  name: string;
  icon: string;
  description: string;
  benchmarks: { cpc: number; ctr: number; convRate: number; avgOrderValue: number };
  minBudget: number;
  recommended: boolean;
}

const CHANNELS: Channel[] = [
  { id: "google-search", name: "Google Search Ads", icon: "🔍", description: "Zoekadvertenties — hoog koopintentie verkeer",
    benchmarks: { cpc: 1.20, ctr: 5.0, convRate: 4.0, avgOrderValue: 120 }, minBudget: 500, recommended: true },
  { id: "google-pmax", name: "Google Performance Max", icon: "🚀", description: "AI-gestuurde campagnes over alle Google netwerken",
    benchmarks: { cpc: 0.80, ctr: 3.5, convRate: 3.0, avgOrderValue: 100 }, minBudget: 1000, recommended: true },
  { id: "meta-ads", name: "Meta Ads (FB/IG)", icon: "📱", description: "Social advertising — breed bereik, visueel sterk",
    benchmarks: { cpc: 0.65, ctr: 1.2, convRate: 2.5, avgOrderValue: 85 }, minBudget: 500, recommended: true },
  { id: "linkedin-ads", name: "LinkedIn Ads", icon: "💼", description: "B2B advertising — professionals targeten",
    benchmarks: { cpc: 5.50, ctr: 0.8, convRate: 2.0, avgOrderValue: 500 }, minBudget: 1000, recommended: false },
  { id: "tiktok-ads", name: "TikTok Ads", icon: "🎵", description: "Video advertising — jong publiek, lage CPM",
    benchmarks: { cpc: 0.40, ctr: 1.5, convRate: 1.5, avgOrderValue: 65 }, minBudget: 500, recommended: false },
  { id: "email", name: "Email Marketing", icon: "✉️", description: "Direct contact — hoge ROI, eigen database",
    benchmarks: { cpc: 0.10, ctr: 3.0, convRate: 5.0, avgOrderValue: 90 }, minBudget: 100, recommended: true },
  { id: "seo", name: "SEO & Content", icon: "📝", description: "Organisch verkeer — langetermijn investering",
    benchmarks: { cpc: 0.00, ctr: 3.0, convRate: 3.0, avgOrderValue: 100 }, minBudget: 1000, recommended: false },
  { id: "display", name: "Display & Video", icon: "🎬", description: "Banners & video — awareness & retargeting",
    benchmarks: { cpc: 0.35, ctr: 0.5, convRate: 0.8, avgOrderValue: 80 }, minBudget: 500, recommended: false },
];

const SECTORS = [
  { id: "ecommerce", name: "E-commerce / Retail", multiplier: 1.0 },
  { id: "saas", name: "SaaS / Software", multiplier: 1.3 },
  { id: "services", name: "Zakelijke Dienstverlening", multiplier: 1.1 },
  { id: "finance", name: "Finance / Verzekeringen", multiplier: 1.4 },
  { id: "health", name: "Gezondheidszorg", multiplier: 1.2 },
  { id: "education", name: "Onderwijs / Training", multiplier: 0.9 },
  { id: "real-estate", name: "Vastgoed", multiplier: 1.2 },
  { id: "hospitality", name: "Horeca / Toerisme", multiplier: 0.85 },
];

function fmt(n: number): string {
  return new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
}

function fmtK(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return n.toFixed(0);
}

/* ── Components ── */
function Slider({ label, value, onChange, min, max, step, format }: {
  label: string; value: number; onChange: (v: number) => void; min: number; max: number; step: number; format: (v: number) => string;
}) {
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ fontSize: 14, fontWeight: 600 }}>{label}</span>
        <span style={{ fontSize: 14, fontWeight: 700, color: "#0047FF" }}>{format(value)}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))}
        style={{ width: "100%", accentColor: "#0047FF" }} />
    </div>
  );
}

interface Allocation { channelId: string; budget: number; }

export default function Home() {
  const [step, setStep] = useState(0); // 0=setup, 1=allocate, 2=results
  const [totalBudget, setTotalBudget] = useState(5000);
  const [sector, setSector] = useState("ecommerce");
  const [goal, setGoal] = useState<"leads" | "sales" | "awareness">("sales");
  const [selectedChannels, setSelectedChannels] = useState<string[]>(["google-search", "meta-ads", "email"]);
  const [allocations, setAllocations] = useState<Allocation[]>([]);

  const sectorMultiplier = SECTORS.find(s => s.id === sector)?.multiplier || 1;

  const toggleChannel = (id: string) => {
    setSelectedChannels(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);
  };

  const initAllocations = () => {
    const count = selectedChannels.length;
    const perChannel = Math.floor(totalBudget / count);
    setAllocations(selectedChannels.map(id => ({ channelId: id, budget: perChannel })));
  };

  const projections = useMemo(() => {
    return allocations.map(a => {
      const ch = CHANNELS.find(c => c.id === a.channelId)!;
      const b = ch.benchmarks;
      const adjustedConvRate = b.convRate * (goal === "leads" ? 1.2 : goal === "awareness" ? 0.5 : 1.0);
      const adjustedAOV = b.avgOrderValue * sectorMultiplier;

      const clicks = b.cpc > 0 ? Math.floor(a.budget / b.cpc) : Math.floor(a.budget * 30); // SEO: content pieces → estimated traffic
      const conversions = Math.floor(clicks * (adjustedConvRate / 100));
      const revenue = conversions * adjustedAOV;
      const roas = a.budget > 0 ? revenue / a.budget : 0;
      const cpa = conversions > 0 ? a.budget / conversions : 0;

      return { ...a, channel: ch, clicks, conversions, revenue, roas, cpa };
    });
  }, [allocations, goal, sectorMultiplier]);

  const totals = useMemo(() => {
    const totalSpend = projections.reduce((s, p) => s + p.budget, 0);
    const totalClicks = projections.reduce((s, p) => s + p.clicks, 0);
    const totalConversions = projections.reduce((s, p) => s + p.conversions, 0);
    const totalRevenue = projections.reduce((s, p) => s + p.revenue, 0);
    const totalROAS = totalSpend > 0 ? totalRevenue / totalSpend : 0;
    return { totalSpend, totalClicks, totalConversions, totalRevenue, totalROAS };
  }, [projections]);

  // Step 0: Setup
  if (step === 0) {
    return (
      <div style={{ minHeight: "100vh", padding: "40px 24px" }}>
        <div style={{ maxWidth: 700, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 40 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#0047FF", letterSpacing: 2, marginBottom: 12 }}>NODEFY MARKETING BUDGET PLANNER</div>
            <h1 style={{ fontSize: 36, fontWeight: 800, lineHeight: 1.2, marginBottom: 12 }}>Plan je marketing budget slim</h1>
            <p style={{ fontSize: 16, color: "#8888AA" }}>Verdeel je budget over kanalen en zie direct de verwachte ROI op basis van industry benchmarks.</p>
          </div>

          <div style={{ background: "#12122A", borderRadius: 12, padding: 32, border: "1px solid #1E1E3A", marginBottom: 24 }}>
            <Slider label="Maandelijks marketing budget" value={totalBudget} onChange={setTotalBudget}
              min={1000} max={100000} step={500} format={fmt} />

            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 14, fontWeight: 600, display: "block", marginBottom: 8 }}>Sector</label>
              <select value={sector} onChange={e => setSector(e.target.value)}
                style={{ width: "100%", padding: "12px 16px", background: "#0A0A1A", border: "1px solid #1E1E3A", borderRadius: 8, color: "#E0E0F0", fontSize: 16 }}>
                {SECTORS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 14, fontWeight: 600, display: "block", marginBottom: 8 }}>Primair doel</label>
              <div style={{ display: "flex", gap: 12 }}>
                {([["sales", "💰 Omzet"], ["leads", "📋 Leads"], ["awareness", "📣 Bereik"]] as const).map(([v, l]) => (
                  <button key={v} onClick={() => setGoal(v)}
                    style={{ flex: 1, padding: "12px", background: goal === v ? "#0047FF20" : "#0A0A1A",
                      border: goal === v ? "2px solid #0047FF" : "1px solid #1E1E3A", borderRadius: 8,
                      color: goal === v ? "#0047FF" : "#8888AA", fontWeight: 700, cursor: "pointer", fontSize: 14 }}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div style={{ background: "#12122A", borderRadius: 12, padding: 32, border: "1px solid #1E1E3A", marginBottom: 24 }}>
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Kies je kanalen</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
              {CHANNELS.map(ch => (
                <button key={ch.id} onClick={() => toggleChannel(ch.id)}
                  style={{
                    padding: "16px", background: selectedChannels.includes(ch.id) ? "#0047FF15" : "#0A0A1A",
                    border: selectedChannels.includes(ch.id) ? "2px solid #0047FF" : "1px solid #1E1E3A",
                    borderRadius: 12, cursor: "pointer", textAlign: "left", position: "relative"
                  }}>
                  <div style={{ fontSize: 20, marginBottom: 4 }}>{ch.icon} <span style={{ fontSize: 16, fontWeight: 700, color: "#E0E0F0" }}>{ch.name}</span></div>
                  <div style={{ fontSize: 13, color: "#8888AA" }}>{ch.description}</div>
                  {ch.recommended && <span style={{ position: "absolute", top: 8, right: 8, fontSize: 10, background: "#00D68F20", color: "#00D68F", padding: "2px 8px", borderRadius: 10, fontWeight: 700 }}>AANBEVOLEN</span>}
                  <div style={{ fontSize: 12, color: "#8888AA", marginTop: 8 }}>Min. {fmt(ch.minBudget)}/mnd • CPC: {fmt(ch.benchmarks.cpc)}</div>
                </button>
              ))}
            </div>
          </div>

          <button onClick={() => { initAllocations(); setStep(1); }}
            disabled={selectedChannels.length === 0}
            style={{ width: "100%", padding: "16px", background: selectedChannels.length > 0 ? "#0047FF" : "#1E1E3A",
              border: "none", borderRadius: 8, color: "#fff", fontSize: 18, fontWeight: 700, cursor: "pointer" }}>
            Budget verdelen →
          </button>
        </div>
      </div>
    );
  }

  // Step 1: Allocate
  if (step === 1) {
    const allocated = allocations.reduce((s, a) => s + a.budget, 0);
    const remaining = totalBudget - allocated;

    return (
      <div style={{ minHeight: "100vh", padding: "40px 24px" }}>
        <div style={{ maxWidth: 700, margin: "0 auto" }}>
          <button onClick={() => setStep(0)} style={{ background: "none", border: "none", color: "#8888AA", cursor: "pointer", marginBottom: 20, fontSize: 14 }}>← Terug</button>
          <h2 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>Verdeel je budget</h2>
          <div style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
            <span style={{ background: "#12122A", padding: "8px 16px", borderRadius: 8, fontSize: 14 }}>Totaal: <strong>{fmt(totalBudget)}</strong></span>
            <span style={{ background: remaining > 0 ? "#FFB80020" : remaining < 0 ? "#FF475720" : "#00D68F20",
              padding: "8px 16px", borderRadius: 8, fontSize: 14, color: remaining > 0 ? "#FFB800" : remaining < 0 ? "#FF4757" : "#00D68F" }}>
              {remaining > 0 ? `${fmt(remaining)} over` : remaining < 0 ? `${fmt(Math.abs(remaining))} te veel` : "✓ Perfect verdeeld"}
            </span>
          </div>

          {allocations.map((a, i) => {
            const ch = CHANNELS.find(c => c.id === a.channelId)!;
            return (
              <div key={a.channelId} style={{ background: "#12122A", borderRadius: 12, padding: 24, border: "1px solid #1E1E3A", marginBottom: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                  <span style={{ fontSize: 20 }}>{ch.icon}</span>
                  <span style={{ fontWeight: 700 }}>{ch.name}</span>
                </div>
                <Slider label="" value={a.budget} onChange={v => {
                  const newAlloc = [...allocations];
                  newAlloc[i] = { ...newAlloc[i], budget: v };
                  setAllocations(newAlloc);
                }} min={0} max={totalBudget} step={100} format={fmt} />
              </div>
            );
          })}

          <button onClick={() => setStep(2)}
            style={{ width: "100%", padding: "16px", background: "#0047FF", border: "none", borderRadius: 8, color: "#fff", fontSize: 18, fontWeight: 700, cursor: "pointer", marginTop: 8 }}>
            Bekijk projecties →
          </button>
        </div>
      </div>
    );
  }

  // Step 2: Results
  return (
    <div style={{ minHeight: "100vh", padding: "40px 24px" }}>
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <button onClick={() => setStep(1)} style={{ background: "none", border: "none", color: "#8888AA", cursor: "pointer", marginBottom: 20, fontSize: 14 }}>← Budget aanpassen</button>
        <h2 style={{ fontSize: 28, fontWeight: 800, marginBottom: 24 }}>📊 Verwachte resultaten</h2>

        {/* Summary cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16, marginBottom: 32 }}>
          {[
            { label: "Budget", value: fmt(totals.totalSpend), color: "#E0E0F0" },
            { label: "Verwachte clicks", value: fmtK(totals.totalClicks), color: "#0047FF" },
            { label: "Verwachte conversies", value: fmtK(totals.totalConversions), color: "#00D68F" },
            { label: "Verwachte omzet", value: fmt(totals.totalRevenue), color: "#FFB800" },
            { label: "ROAS", value: `${totals.totalROAS.toFixed(1)}x`, color: totals.totalROAS >= 4 ? "#00D68F" : totals.totalROAS >= 2 ? "#FFB800" : "#FF4757" },
          ].map(c => (
            <div key={c.label} style={{ background: "#12122A", borderRadius: 12, padding: 20, border: "1px solid #1E1E3A", textAlign: "center" }}>
              <div style={{ fontSize: 12, color: "#8888AA", marginBottom: 4 }}>{c.label}</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: c.color }}>{c.value}</div>
            </div>
          ))}
        </div>

        {/* Per channel */}
        <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>Per kanaal</h3>
        {projections.filter(p => p.budget > 0).map(p => {
          const pctOfBudget = totalBudget > 0 ? (p.budget / totalBudget) * 100 : 0;
          return (
            <div key={p.channelId} style={{ background: "#12122A", borderRadius: 12, padding: 24, border: "1px solid #1E1E3A", marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 20 }}>{p.channel.icon}</span>
                  <span style={{ fontWeight: 700 }}>{p.channel.name}</span>
                </div>
                <span style={{ fontWeight: 700, color: "#0047FF" }}>{fmt(p.budget)} ({pctOfBudget.toFixed(0)}%)</span>
              </div>
              <div style={{ background: "#1E1E3A", borderRadius: 8, height: 6, marginBottom: 16 }}>
                <div style={{ background: "#0047FF", height: 6, borderRadius: 8, width: `${pctOfBudget}%` }} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
                {[
                  { l: "Clicks", v: fmtK(p.clicks) },
                  { l: "Conversies", v: fmtK(p.conversions) },
                  { l: "CPA", v: fmt(p.cpa) },
                  { l: "ROAS", v: `${p.roas.toFixed(1)}x` },
                ].map(m => (
                  <div key={m.l} style={{ textAlign: "center" }}>
                    <div style={{ fontSize: 11, color: "#8888AA" }}>{m.l}</div>
                    <div style={{ fontSize: 16, fontWeight: 700 }}>{m.v}</div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {/* CTA */}
        <div style={{ background: "#0047FF10", border: "1px solid #0047FF40", borderRadius: 12, padding: 32, textAlign: "center", marginTop: 32 }}>
          <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>🎯 Wil je deze resultaten echt behalen?</h3>
          <p style={{ color: "#8888AA", marginBottom: 20 }}>Nodefy beheert €5M+ aan ad spend en levert gemiddeld 4-8x ROAS. Laat ons je budget optimaal inzetten.</p>
          <a href="https://nodefy.nl/contact" target="_blank" rel="noopener"
            style={{ display: "inline-block", padding: "14px 32px", background: "#0047FF", borderRadius: 8, color: "#fff", fontSize: 16, fontWeight: 700, textDecoration: "none" }}>
            Gratis strategie gesprek →
          </a>
        </div>

        <p style={{ textAlign: "center", marginTop: 32, fontSize: 12, color: "#8888AA" }}>
          * Projecties op basis van industry benchmarks ({SECTORS.find(s => s.id === sector)?.name}). Werkelijke resultaten variëren.<br />
          Powered by <a href="https://nodefy.nl" style={{ color: "#0047FF" }}>Nodefy</a> — Performance Marketing × AI
        </p>
      </div>
    </div>
  );
}
