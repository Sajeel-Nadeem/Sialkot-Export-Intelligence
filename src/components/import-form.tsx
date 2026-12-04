"use client";

import { useState } from "react";
import { importCsvAction } from "@/app/actions/import";
import { SubmitButton } from "@/components/submit-button";

const REQUIRED = ["exporter", "buyer", "product", "shipment_date", "origin_iso2", "destination_iso2", "quantity", "quantity_unit", "reported_value", "currency"];

export function ImportForm() {
  const [preview, setPreview] = useState<{ fileName: string; rowCount: number; headers: string[]; example: string[]; error?: string } | null>(null);
  async function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return setPreview(null);
    if (file.size > 10 * 1024 * 1024) return setPreview({ fileName: file.name, rowCount: 0, headers: [], example: [], error: "Maximum file size is 10 MB." });
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((line) => line.trim());
    const headers = (lines[0] ?? "").split(",").map((value) => value.trim().toLowerCase());
    const missing = REQUIRED.filter((header) => !headers.includes(header));
    setPreview({
      fileName: file.name,
      rowCount: Math.max(0, lines.length - 1),
      headers,
      example: lines.slice(1, 4),
      error: missing.length ? `Missing required columns: ${missing.join(", ")}` : undefined,
    });
  }
  return <form action={importCsvAction} className="form-stack">
    <label>Choose CSV file<input type="file" name="file" accept=".csv,text/csv" required onChange={onChange} /></label>
    {preview && <div className="card" style={{ background: "#fbfcfb" }}>
      <strong>{preview.fileName}</strong><p style={{ color: "#748078", fontSize: 12 }}>{preview.rowCount.toLocaleString()} data rows detected</p>
      {preview.error ? <p className="form-error">{preview.error}</p> : <p style={{ color: "#28644f", fontSize: 12 }}>Required columns detected. Server validation will check every value and database relationship before recording results.</p>}
      {preview.example.length > 0 && <><p className="stat-label">Sample rows (raw CSV)</p><pre style={{ whiteSpace: "pre-wrap", color: "#64726a", fontSize: 10 }}>{preview.example.join("\n")}</pre></>}
    </div>}
    <SubmitButton className="button button-primary">Validate and import records</SubmitButton>
  </form>;
}
