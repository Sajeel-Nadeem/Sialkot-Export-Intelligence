"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2, Check, CheckCircle2, MapPin, Search, ShieldCheck, SlidersHorizontal, X } from "lucide-react";

export type CompareCandidate = {
  id: string;
  name: string;
  city: string | null;
  country: string | null;
  verified: boolean;
  demo: boolean;
  shipments: number;
  buyers: number;
  destinations: number;
  products: number;
};

type Props = { companies: CompareCandidate[]; selectedIds: string[] };
type Filter = "all" | "activity" | "demo";
const MAX_SELECTION = 4;
const number = (value: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value);

export function CompareCompanyPicker({ companies, selectedIds }: Props) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>(selectedIds);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState("activity");
  const selectedCompanies = selected.map((id) => companies.find((company) => company.id === id)).filter((company): company is CompareCandidate => Boolean(company));

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return companies.filter((company) => {
      const matchesQuery = !q || [company.name, company.city, company.country].some((value) => value?.toLowerCase().includes(q));
      const matchesFilter = filter === "all" || (filter === "activity" ? company.shipments > 0 : company.demo);
      return matchesQuery && matchesFilter;
    }).sort((a, b) => sort === "name" ? a.name.localeCompare(b.name) : b.shipments - a.shipments || a.name.localeCompare(b.name));
  }, [companies, query, filter, sort]);

  function toggle(id: string) {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : current.length < MAX_SELECTION ? [...current, id] : current);
  }
  function compare() {
    if (selected.length < 2) return;
    const params = new URLSearchParams();
    selected.forEach((id) => params.append("ids", id));
    router.push(`/compare?${params.toString()}`);
  }
  function clear() { setSelected([]); }

  return <section className="compare-picker" aria-label="Choose exporters to compare">
    <div className="compare-picker-intro">
      <div>
        <div className="compare-eyebrow"><SlidersHorizontal size={13}/> COMPARISON BUILDER</div>
        <h2>Choose your exporters</h2>
        <p>Search the company directory, review each exporter’s recorded activity, then select the companies you want to compare.</p>
      </div>
      <div className="compare-selection-meter"><strong>{selected.length}<span> / {MAX_SELECTION}</span></strong><small>companies selected</small><div className="compare-meter-track"><i style={{ width: `${selected.length / MAX_SELECTION * 100}%` }}/></div></div>
    </div>

    <div className="compare-selection-panel">
      <div className="compare-selection-heading"><div><span className="compare-step">01</span><div><strong>Comparison shortlist</strong><small>{selected.length < 2 ? `Select ${2 - selected.length} more to compare` : "Ready to compare selected exporters"}</small></div></div><button type="button" className="compare-clear" onClick={clear} disabled={!selected.length}>Clear all</button></div>
      {selectedCompanies.length ? <div className="compare-selected-grid">{selectedCompanies.map((company, index) => <div className="compare-selected-company" key={company.id}><div className="compare-company-monogram">{company.name.trim().slice(0, 1).toUpperCase()}</div><div className="compare-selected-copy"><strong>{company.name}</strong><small>{[company.city, company.country].filter(Boolean).join(", ") || "Location not recorded"}</small></div><span className="compare-order">{String(index + 1).padStart(2, "0")}</span><button type="button" className="compare-remove" aria-label={`Remove ${company.name}`} onClick={() => toggle(company.id)}><X size={15}/></button></div>)}</div> : <div className="compare-shortlist-empty"><div className="compare-empty-icon"><Building2 size={20}/></div><div><strong>Your shortlist is empty</strong><p>Add two to four exporters from the directory below. Selected companies will appear here.</p></div></div>}
      <div className="compare-selection-footer"><span>{selected.length === MAX_SELECTION ? "Maximum selection reached" : `You can add ${MAX_SELECTION - selected.length} more ${MAX_SELECTION - selected.length === 1 ? "company" : "companies"}`}</span><button type="button" className="button button-primary compare-run-button" onClick={compare} disabled={selected.length < 2}>Compare {selected.length >= 2 ? `${selected.length} companies` : "companies"}<ArrowRight size={15}/></button></div>
    </div>

    <div className="compare-directory-header"><div><div className="compare-step">02</div><div><h3>Exporter directory</h3><p>{number(companies.length)} exporters available · sorted by recorded shipment activity</p></div></div><span className="compare-directory-count">Showing {number(visible.length)}</span></div>
    <div className="compare-directory-toolbar">
      <label className="compare-search"><Search size={17}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search company, city or country..." aria-label="Search exporters"/><kbd>⌕</kbd></label>
      <div className="compare-toolbar-controls"><div className="compare-filter-tabs" role="group" aria-label="Filter companies"><button type="button" className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>All companies</button><button type="button" className={filter === "activity" ? "active" : ""} onClick={() => setFilter("activity")}>With activity</button><button type="button" className={filter === "demo" ? "active" : ""} onClick={() => setFilter("demo")}>Demo data</button></div><select className="compare-sort" value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort companies"><option value="activity">Most active</option><option value="name">Name A–Z</option></select></div>
    </div>

    {visible.length ? <div className="compare-company-grid">{visible.map((company) => {
      const isSelected = selected.includes(company.id);
      const disabled = !isSelected && selected.length >= MAX_SELECTION;
      return <button type="button" key={company.id} className={`compare-company-card${isSelected ? " is-selected" : ""}${disabled ? " is-disabled" : ""}`} onClick={() => toggle(company.id)} disabled={disabled} aria-pressed={isSelected}>
        <div className="compare-company-card-top"><div className="compare-company-monogram">{company.name.trim().slice(0, 1).toUpperCase()}</div><span className={`compare-select-indicator${isSelected ? " checked" : ""}`}>{isSelected ? <Check size={14}/> : <span/>}</span></div>
        <div className="compare-company-name-row"><strong>{company.name}</strong>{company.verified && <span className="compare-verified" title="Verified company"><ShieldCheck size={13}/></span>}</div>
        <div className="compare-company-location"><MapPin size={12}/>{[company.city, company.country].filter(Boolean).join(", ") || "Location not recorded"}</div>
        <div className="compare-company-metrics"><div><strong>{number(company.shipments)}</strong><small>Shipments</small></div><div><strong>{number(company.buyers)}</strong><small>Buyers</small></div><div><strong>{number(company.destinations)}</strong><small>Markets</small></div></div>
        <div className="compare-company-card-bottom">{company.demo ? <span className="compare-demo-tag">Demo records</span> : <span className="compare-data-tag"><CheckCircle2 size={11}/> Recorded data</span>}<span className="compare-add-label">{isSelected ? "Selected" : "Add to compare"}</span></div>
      </button>;
    })}</div> : <div className="compare-no-results"><Search size={22}/><strong>No exporters found</strong><p>Try another company name, city or country, or change the directory filter.</p><button type="button" className="button" onClick={() => { setQuery(""); setFilter("all"); }}>Clear filters</button></div>}
    <p className="compare-data-footnote">Company activity is calculated from shipment records currently stored in SEI. A higher record count does not necessarily mean higher real-world export performance. Demo records are labelled separately.</p>
  </section>;
}
