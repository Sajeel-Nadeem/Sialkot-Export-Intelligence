"use client";

import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

export function ActivityChart({ data }: { data: { month: string; records: number }[] }) {
  if (!data.length) return <div className="chart-empty">Shipment activity will appear here once records are available.</div>;
  return <div className="chart-wrap"><ResponsiveContainer width="100%" height={250}><LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
    <CartesianGrid stroke="var(--chart-grid)" vertical={false} /><XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--muted)" }} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--muted)" }} /><Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 8, color: "var(--ink)" }} labelStyle={{ color: "var(--ink)" }} itemStyle={{ color: "var(--text-soft)" }} /><Line type="monotone" dataKey="records" stroke="var(--chart-1)" strokeWidth={2.5} dot={{ r: 3, fill: "var(--chart-1)" }} />
  </LineChart></ResponsiveContainer></div>;
}

export function DistributionChart({ data }: { data: { name: string; count: number }[] }) {
  if (!data.length) return <div className="chart-empty">Distribution will appear when shipment records are available.</div>;
  return <div className="chart-wrap chart-pie"><ResponsiveContainer width="100%" height={230}><PieChart><Pie data={data} dataKey="count" nameKey="name" innerRadius={56} outerRadius={85} paddingAngle={3} stroke="var(--surface)" strokeWidth={2}>{data.map((entry, index) => <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />)}</Pie><Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 8, color: "var(--ink)" }} labelStyle={{ color: "var(--ink)" }} itemStyle={{ color: "var(--text-soft)" }} /></PieChart></ResponsiveContainer><div className="chart-legend">{data.slice(0, 5).map((item, index) => <span key={item.name}><i style={{ backgroundColor: COLORS[index % COLORS.length] }} />{item.name}<b>{item.count}</b></span>)}</div></div>;
}

export function RankingChart({ data }: { data: { name: string; count: number }[] }) {
  if (!data.length) return <div className="chart-empty">Product records will appear here once available.</div>;
  return <div className="chart-wrap"><ResponsiveContainer width="100%" height={240}><BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 18 }}><CartesianGrid stroke="var(--chart-grid)" horizontal={false} /><XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--muted)" }} /><YAxis type="category" dataKey="name" width={120} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--muted)" }} /><Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 8, color: "var(--ink)" }} labelStyle={{ color: "var(--ink)" }} itemStyle={{ color: "var(--text-soft)" }} /><Bar dataKey="count" fill="var(--chart-2)" radius={[0, 4, 4, 0]} barSize={15} /></BarChart></ResponsiveContainer></div>;
}
