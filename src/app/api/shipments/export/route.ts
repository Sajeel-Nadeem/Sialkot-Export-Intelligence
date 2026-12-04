import { getCurrentUser } from "@/lib/auth";
import { queryShipments, sanitizeShipmentFilters } from "@/lib/shipment-queries";

function csvCell(value: unknown) {
  let text = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  if (!(await getCurrentUser())) return new Response("Unauthorized", { status: 401 });
  const filters = sanitizeShipmentFilters(new URL(request.url).searchParams);
  const headers = ["Shipment date", "Exporter", "Buyer", "Product", "HS code", "Origin", "Destination", "Quantity", "Unit", "Reported value", "Currency", "Source", "Demo record"];
  const lines = [headers.map(csvCell).join(",")];
  for (let offset = 0; ; offset += 1000) {
    const rows = await queryShipments(filters, 1000, offset);
    for (const row of rows) lines.push([
      row.date, row.exporter, row.buyer, row.product, row.code, row.origin, row.destination,
      row.quantity, row.unit, row.value, row.currency, row.source, row.demo ? "yes" : "no",
    ].map(csvCell).join(","));
    if (rows.length < 1000) break;
  }
  return new Response(`\uFEFF${lines.join("\r\n")}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="sei-filtered-shipments.csv"',
      "Cache-Control": "no-store",
    },
  });
}
