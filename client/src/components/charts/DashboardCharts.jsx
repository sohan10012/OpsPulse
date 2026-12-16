import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatChartTimestamp } from '../../utils/formatters.js';

const HEALTH_COLORS = {
  operational: '#22C55E',
  degraded: '#F59E0B',
  down: '#EF4444',
  paused: '#64748B',
  unknown: '#475569',
};

const SEVERITY_COLORS = {
  critical: '#EF4444',
  high: '#F97316',
  medium: '#F59E0B',
  low: '#38BDF8',
};

function ChartEmpty({ message = 'No monitoring data available for this time range.' }) {
  return (
    <div className="flex h-[240px] items-center justify-center text-xs text-[#64748B]">
      {message}
    </div>
  );
}

const tooltipStyle = {
  backgroundColor: '#161E2E',
  border: '1px solid #334155',
  borderRadius: '6px',
  fontSize: '12px',
  color: '#F8FAFC',
};

export function ResponseTimeChart({ data = [], range = '24h' }) {
  if (!data || data.length === 0) {
    return <ChartEmpty />;
  }

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="latencyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
          <XAxis
            dataKey="timestamp"
            tickFormatter={(v) => formatChartTimestamp(v, range)}
            stroke="#64748B"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#64748B"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `${v}ms`}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            labelFormatter={(v) => formatChartTimestamp(v, range)}
            formatter={(value) => [`${value} ms`, 'Avg Latency']}
          />
          <Area
            type="monotone"
            dataKey="avgLatencyMs"
            stroke="#10B981"
            strokeWidth={2}
            fill="url(#latencyGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function UptimeTrendChart({ data = [], range = '24h' }) {
  if (!data || data.length === 0) {
    return <ChartEmpty />;
  }

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
          <XAxis
            dataKey="timestamp"
            tickFormatter={(v) => formatChartTimestamp(v, range)}
            stroke="#64748B"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            domain={[0, 100]}
            stroke="#64748B"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `${v}%`}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            labelFormatter={(v) => formatChartTimestamp(v, range)}
            formatter={(value) => [`${value}%`, 'Observed Uptime']}
          />
          <Line
            type="monotone"
            dataKey="uptimePercent"
            stroke="#22C55E"
            strokeWidth={2}
            dot={{ r: 2.5, fill: '#22C55E' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HealthDistributionChart({ data = [] }) {
  if (!data || data.length === 0) {
    return <ChartEmpty message="No services registered yet." />;
  }

  return (
    <div className="h-[240px] w-full flex flex-col sm:flex-row items-center justify-center gap-4">
      <div className="h-[190px] w-[190px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="count"
              nameKey="status"
              cx="50%"
              cy="50%"
              innerRadius={52}
              outerRadius={78}
              paddingAngle={3}
            >
              {data.map((entry) => (
                <Cell
                  key={entry.status}
                  fill={HEALTH_COLORS[entry.status] || '#64748B'}
                  stroke="transparent"
                />
              ))}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap sm:flex-col gap-2 text-xs">
        {data.map((entry) => (
          <div key={entry.status} className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0"
              style={{ backgroundColor: HEALTH_COLORS[entry.status] || '#64748B' }}
            />
            <span className="capitalize text-[#94A3B8] w-20">{entry.status}</span>
            <span className="font-mono font-semibold text-[#F8FAFC]">{entry.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SeverityDistributionChart({ data = [] }) {
  if (!data || data.length === 0) {
    return <ChartEmpty message="No incidents recorded in this time range." />;
  }

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
          <XAxis
            dataKey="severity"
            stroke="#64748B"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            allowDecimals={false}
            stroke="#64748B"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={44}>
            {data.map((entry) => (
              <Cell
                key={entry.severity}
                fill={SEVERITY_COLORS[entry.severity] || '#64748B'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
