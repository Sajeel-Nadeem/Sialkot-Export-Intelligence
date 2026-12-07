import { desc, eq } from "drizzle-orm";
import { Download, FileUp } from "lucide-react";
import { ImportForm } from "@/components/import-form";
import { EmptyState, PageHeading } from "@/components/page-heading";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { importBatches, importStagingRecords } from "@/lib/db/schema";

const errorMessages: Record<string, string> = {
  file: "Choose a non-empty CSV file smaller than 10 MB.",
  csv: "The CSV file could not be parsed. Check its quote formatting.",
  headers: "The CSV is missing one or more required column headers. Download the template below.",
  rows: "The CSV must contain at least one data row and no more than 10,000 rows.",
};

export default async function ImportPage({ searchParams }: { searchParams: Promise<{ batch?: string; error?: string }> }) {
  const params = await searchParams;
  const user = await requireUser();
  const db = getDb();
  const batches = await db.select().from(importBatches).where(eq(importBatches.importedBy, user.id))
    .orderBy(desc(importBatches.createdAt)).limit(20);
  const selected = params.batch ? batches.find((batch) => batch.id === params.batch) : undefined;
  const errors = selected ? await db.select().from(importStagingRecords)
    .where(eq(importStagingRecords.importBatchId, selected.id)).orderBy(importStagingRecords.rowNumber).limit(100) : [];
  const failedRows = errors.filter((item) => item.status !== "imported");
  return <>
    <PageHeading title="Data import" description="Validate and import shipment records from a structured CSV file." />
    <div className="notice">Imported shipment records are stored as supplied. Values remain in the original currency. A CSV import may include records from incomplete sources; validation confirms relationships and formats, not real-world accuracy.</div>
    {params.error && errorMessages[params.error] && <p className="form-error">{errorMessages[params.error]}</p>}
    <div className="dashboard-grid equal">
      <section className="card"><div className="card-title"><div><h2>Upload and preview</h2><p>Rows are checked against companies, products, countries, codes, and sources in this database.</p></div></div><ImportForm />
        <p className="import-help">Required columns: <code>exporter</code> <code>buyer</code> <code>product</code> <code>shipment_date</code> <code>origin_iso2</code> <code>destination_iso2</code> <code>quantity</code> <code>quantity_unit</code> <code>reported_value</code> <code>currency</code>. Optional: <code>hs_code</code> <code>source</code> <code>transport_mode</code>.</p>
        <a className="button" href="/templates/shipments.csv" download><Download size={15} /> Download CSV template</a>
      </section>
      <section className="card"><div className="card-title"><div><h2>Recent import batches</h2><p>Latest 20 batches associated with your account</p></div></div>
        {batches.length ? <div className="table-wrap"><table><thead><tr><th>File</th><th>Status</th><th>Imported</th><th>Failed</th><th>Date</th></tr></thead><tbody>{batches.map((batch) => <tr key={batch.id}><td><a href={`/import?batch=${batch.id}`}>{batch.fileName}</a></td><td>{batch.status}</td><td>{batch.successfulRows}</td><td>{batch.failedRows}</td><td>{new Date(batch.createdAt).toLocaleDateString()}</td></tr>)}</tbody></table></div> : <EmptyState icon={FileUp} title="No imports yet" description="Your upload history will appear here." />}
      </section>
    </div>
    {selected && <section className="card"><div className="card-title"><div><h2>Import results: {selected.fileName}</h2><p>{selected.successfulRows} imported · {selected.failedRows} failed · {selected.totalRows} total rows</p></div></div>
      {failedRows.length ? <div className="table-wrap"><table><thead><tr><th>CSV row</th><th>Status</th><th>Validation messages</th><th>Submitted record</th></tr></thead><tbody>{failedRows.map((item) => <tr key={item.id}><td>{item.rowNumber}</td><td>{item.status}</td><td>{item.validationErrors.join(" ")}</td><td><code>{JSON.stringify(item.rawData).slice(0, 180)}</code></td></tr>)}</tbody></table></div> : <p className="card-note">All rows imported successfully.</p>}
    </section>}
  </>;
}
