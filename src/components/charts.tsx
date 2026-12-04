"use client";

import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

const COLORS = ["#166554", "#438b79", "#77ad9e", "#accfc4", "#d0e3db"];

export function ActivityChart({ data }: { data: { month: string; records: number }[] }) {
  if (!data.length) return <div className="chart-empty">Shipment activity will appear here once records are available.</div>;
  return <div className="chart-wrap"><ResponsiveContainer width="100%" height={250}><LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
    <CartesianGrid stroke="#e9eeeb" vertical={false} /><XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#718078" }} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#718078" }} /><Tooltip /><Line type="monotone" dataKey="records" stroke="#166554" strokeWidth={2.5} dot={{ r: 3, fill: "#166554" }} />
  </LineChart></ResponsiveContainer></div>;
}

export function DistributionChart({ data }: { data: { name: string; count: number }[] }) {
  if (!data.length) return <div className="chart-empty">Distribution will appear when shipment records are available.</div>;
  return <div className="chart-wrap chart-pie"><ResponsiveContainer width="100%" height={230}><PieChart><Pie data={data} dataKey="count" nameKey="name" innerRadius={56} outerRadius={85} paddingAngle={3}>{data.map((entry, index) => <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer><div className="chart-legend">{data.slice(0, 5).map((item, index) => <span key={item.name}><i style={{ backgroundColor: COLORS[index % COLORS.length] }} />{item.name}<b>{item.count}</b></span>)}</div></div>;
}

export function RankingChart({ data }: { data: { name: string; count: number }[] }) {
  if (!data.length) return <div className="chart-empty">Product records will appear here once available.</div>;
  return <div className="chart-wrap"><ResponsiveContainer width="100%" height={240}><BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 18 }}><CartesianGrid stroke="#e9eeeb" horizontal={false} /><XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#718078" }} /><YAxis type="category" dataKey="name" width={120} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#718078" }} /><Tooltip /><Bar dataKey="count" fill="#438b79" radius={[0, 4, 4, 0]} barSize={15} /></BarChart></ResponsiveContainer></div>;
}
