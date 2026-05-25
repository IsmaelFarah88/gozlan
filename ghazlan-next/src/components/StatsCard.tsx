'use client';

interface StatsCardProps {
  icon: string;
  label: string;
  value: string | number;
  color?: string;
  bgColor?: string;
}

export default function StatsCard({ icon, label, value, color = '#fff', bgColor = '#111' }: StatsCardProps) {
  return (
    <div style={{
      background: bgColor,
      border: '1px solid #222',
      borderRadius: 25,
      padding: '25px 15px',
      textAlign: 'center',
      transition: '0.3s',
    }}>
      <i className={`fas ${icon}`} style={{ fontSize: 28, color: color, marginBottom: 10 }} />
      <div style={{ fontSize: 36, fontWeight: 900, color: color, lineHeight: 1.2, marginBottom: 5 }}>
        {value}
      </div>
      <div style={{ color: '#888', fontSize: 14, fontWeight: 700 }}>{label}</div>
    </div>
  );
}
