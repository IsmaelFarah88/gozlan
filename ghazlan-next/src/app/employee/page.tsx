'use client';

import { useEffect, useState } from 'react';
import StatsCard from '@/components/StatsCard';

interface Server {
  id: number;
  name: string;
  host: string;
  type: string;
  location: string;
  connection?: { success: boolean; identity?: string; error?: string };
  active_count?: number;
}

interface ServerStat {
  cpu: number;
  memory: number;
  uptime: string;
}

export default function EmployeeDashboard() {
  const [stats, setStats] = useState({ today_collected: 0, pending_bills: 0 });

  const fetchData = async () => {
    // Fetch stats
    const billRes = await fetch('/api/bills');
    const bills = await billRes.json();
    const billList = bills.bills || [];
    const today = new Date().toISOString().split('T')[0];
    const todayPaid = billList.filter((b: any) => b.status === 'paid' && b.paid_at?.startsWith(today));
    const pending = billList.filter((b: any) => b.status === 'pending');
    setStats({
      today_collected: todayPaid.reduce((s: number, b: any) => s + parseFloat(b.amount_paid), 0),
      pending_bills: pending.length,
    });


  };



  useEffect(() => {
    fetchData();
  }, []);



  return (
    <div style={{ fontFamily: 'Cairo, sans-serif' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 15, marginBottom: 25 }}>
        <StatsCard icon="fa-money-bill-wave" label="تم التحصيل اليوم" value={`${stats.today_collected.toLocaleString('ar-SA')} ل.س`} color="#22c55e" />
        <StatsCard icon="fa-clock" label="فواتير معلقة" value={stats.pending_bills} color="#f59e0b" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 25 }}>
        {/* Quick Actions */}
        <div style={{ background: '#1a1a1a', borderRadius: 15, border: '1px solid #333', padding: 20 }}>
          <h3 style={{ color: '#d4af37', marginBottom: 15 }}>
            <i className="fas fa-bullhorn" /> الإجراءات السريعة
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 15 }}>
            <a href="/employee/billing" style={{
              background: 'linear-gradient(45deg, #c5a059, #8c6d31)', color: '#000',
              padding: 20, borderRadius: 15, textDecoration: 'none', fontWeight: 900,
              fontSize: 16, textAlign: 'center', boxShadow: '0 10px 20px rgba(197,160,89,0.2)',
            }}>
              <i className="fas fa-cash-register" style={{ display: 'block', fontSize: 24, marginBottom: 8 }} />
              تحصيل فواتير
            </a>
            <a href="/employee/chat" style={{
              background: '#222', color: '#fff', padding: 20, borderRadius: 15,
              textDecoration: 'none', fontWeight: 900, fontSize: 16, textAlign: 'center',
              border: '1px solid #444',
            }}>
              <i className="fas fa-comments" style={{ display: 'block', fontSize: 24, marginBottom: 8, color: '#d4af37' }} />
              التواصل مع الإدارة
            </a>
          </div>
        </div>

        {/* Support Tickets and Receipts Quick Links */}
        <div style={{ background: '#1a1a1a', borderRadius: 15, border: '1px solid #333', padding: 20 }}>
          <h3 style={{ color: '#d4af37', marginBottom: 15 }}>
            <i className="fas fa-headset" /> نظام الدعم والمراجعة
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 15 }}>
            <a href="/employee/tickets" style={{
              background: '#222', color: '#fff', padding: 20, borderRadius: 15,
              textDecoration: 'none', fontWeight: 900, fontSize: 16, textAlign: 'center',
              border: '1px solid #444',
            }}>
              <i className="fas fa-ticket" style={{ display: 'block', fontSize: 24, marginBottom: 8, color: '#38bdf8' }} />
              تذاكر المشتركين
            </a>
          </div>
        </div>
      </div>


    </div>
  );
}
