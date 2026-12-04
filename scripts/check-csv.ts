import assert from "node:assert/strict";
import { isRealDate, parseCsv } from "../src/lib/csv";

const rows = parseCsv('exporter,buyer,notes\r\n"Acme, Inc.","Buyer","said ""yes"""\r\n');
assert.equal(rows.length, 2);
assert.equal(rows[1][0], "Acme, Inc.");
assert.equal(rows[1][2], 'said "yes"');
assert.equal(isRealDate("2025-02-28"), true);
assert.equal(isRealDate("2025-02-30"), false);
assert.throws(() => parseCsv('a,b\n"unfinished,field'));
console.log("CSV parsing and strict date checks passed.");
