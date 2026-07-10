'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import StatsCard from '@/components/StatsCard';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    total_subscribers: 0,
    active_subscribers: 0,
    expired_subscribers: 0,
    total_debt: 0,
    today_profit: 0,
    month_profit: 0,
    pending_bills: 0,
    online_count: 0,
  });
  const [appInstalls, setAppInstalls] = useState<number>(0);
  const [recentPayments, setRecentPayments] = useState<any[]>([]);
  const [pendingBills, setPendingBills] = useState<any[]>([]);
  const [serverStatus, setServerStatus] = useState<string>('');
  const [servers, setServers] = useState<any[]>([]);
  const [serverStats, setServerStats] = useState<Record<number, any>>({});
  const [backupStatus, setBackupStatus] = useState<string>('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [subRes, billRes, notifRes, mktRes, statsRes] = await Promise.all([
          fetch('/api/subscribers'),
          fetch('/api/bills'),
          fetch('/api/notifications'),
          fetch('/api/mikrotik/online').catch(() => ({ json: () => ({ count: 0 }) })),
          fetch('/api/admin/app-stats').catch(() => ({ json: () => ({ total_devices: 0 }) })),
        ]);

        const subs = await subRes.json();
        const bills = await billRes.json();
        const notifs = await notifRes.json();
        const mkt = await mktRes.json();
        const appStats = await statsRes.json();

        setAppInstalls(appStats.total_devices || 0);

        const subscribers = subs.subscribers || [];
        const active = subscribers.filter((s: any) => s.status === 'active');
        const expired = subscribers.filter((s: any) => s.status === 'expired');
        const total_debt = subscribers.reduce((sum: number, s: any) => sum + Number(s.remaining_debt || 0), 0);

        const paid = (bills.bills || []).filter((b: any) => b.status === 'paid');
        const today = new Date().toISOString().split('T')[0];
        const todayPaid = paid.filter((b: any) => b.paid_at?.startsWith(today));
        const todayProfit = todayPaid.reduce((sum: number, b: any) => sum + Number(b.amount_paid), 0);

        const pending = (bills.bills || []).filter((b: any) => b.status === 'pending');

        setStats({
          total_subscribers: subscribers.length,
          active_subscribers: active.length,
          expired_subscribers: expired.length,
          total_debt,
          today_profit: todayProfit,
          month_profit: todayProfit,
          pending_bills: pending.length,
          online_count: mkt.count || 0,
        });

        setServerStatus(mkt.count !== undefined ? 'متصل' : '');

        setRecentPayments(paid.slice(0, 10));
        setPendingBills(pending.slice(0, 10));

        // Fetch MikroTik servers for dashboard resources
        try {
          const res = await fetch('/api/mikrotik');
          if (res.ok) {
            const data = await res.json();
            const serverList = data.servers || [];
            setServers(serverList);
            serverList.forEach((s: any) => {
              if (s.connection?.success) {
                fetchServerResources(s.id);
              }
            });
          }
        } catch (err) {
          console.error(err);
        }

      } catch (err) {
        console.error(err);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchServerResources = async (serverId: number) => {
    try {
      const res = await fetch(`/api/mikrotik/resources?server_id=${serverId}`);
      if (res.ok) {
        const data = await res.json();
        setServerStats(prev => ({
          ...prev,
          [serverId]: { cpu: data.cpu, memory: data.memory, uptime: data.uptime }
        }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleBackup = async (serverId: number) => {
    setBackupStatus(String(serverId));
    try {
      const res = await fetch('/api/mikrotik/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ server_id: serverId })
      });
      const data = await res.json();
      if (res.ok) {
        alert(`✅ تم إنشاء النسخة الاحتياطية بنجاح وحفظها محلياً:\n/public/backups/${data.filename}`);
      } else {
        alert(`❌ فشل عمل النسخة الاحتياطية: ${data.error}`);
      }
    } catch {
      alert('خطأ في الاتصال بالسيرفر');
    } finally {
      setBackupStatus('');
    }
  };

  return (
    <div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-[15px] mb-[25px]">
        <StatsCard icon="fa-users" label="إجمالي المشتركين" value={stats.total_subscribers} color="#d4af37" />
        <StatsCard icon="fa-user-check" label="الفعالين" value={stats.active_subscribers} color="#22c55e" />
        <StatsCard icon="fa-user-clock" label="المنتهيين" value={stats.expired_subscribers} color="#ef4444" />
        <StatsCard icon="fa-file-invoice" label="فواتير معلقة" value={stats.pending_bills} color="#f59e0b" />
        <StatsCard icon="fa-wifi" label={serverStatus === 'met' || serverStatus === 'متصل' ? 'متصل الآن' : 'السيرفر'} value={serverStatus === 'متصل' ? stats.online_count : '—'} color="#3b82f6" />
        <StatsCard icon="fa-mobile-alt" label="تنزيلات التطبيق" value={appInstalls} color="#a855f7" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-[15px] mb-[25px]">
        <div style={{ background: '#1a1a1a', borderRight: '5px solid #00ff88', padding: '15px 20px', borderRadius: 10 }}>
          <span style={{ color: '#888', fontSize: 13 }}>💰 كاش اليوم</span>
          <h2 style={{ color: '#00ff88', margin: '5px 0 0 0' }}>{stats.today_profit.toLocaleString('ar-SA')} ل.س</h2>
        </div>
        <div style={{ background: '#1a1a1a', borderRight: '5px solid #d4af37', padding: '15px 20px', borderRadius: 10 }}>
          <span style={{ color: '#888', fontSize: 13 }}>📅 أرباح الشهر</span>
          <h2 style={{ color: '#d4af37', margin: '5px 0 0 0' }}>{stats.month_profit.toLocaleString('ar-SA')} ل.س</h2>
        </div>
        <div style={{ background: '#1a1a1a', borderRight: '5px solid #ef4444', padding: '15px 20px', borderRadius: 10 }}>
          <span style={{ color: '#888', fontSize: 13 }}>⚠️ إجمالي الديون</span>
          <h2 style={{ color: '#ef4444', margin: '5px 0 0 0' }}>{stats.total_debt.toLocaleString('ar-SA')} ل.س</h2>
        </div>
      </div>

      <div style={{ background: '#1a1a1a', borderRadius: 15, border: '1px solid #333', padding: '15px 20px', marginBottom: 20, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <span style={{ color: '#d4af37', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <i className="fas fa-bolt" /> إجراءات سريعة:
        </span>
        <Link href="/admin/subscribers" style={{ background: '#d4af37', color: '#000', padding: '8px 18px', borderRadius: 8, textDecoration: 'none', fontWeight: 700, fontSize: 13 }}>
          <i className="fas fa-plus" /> إضافة مشترك
        </Link>
        <Link href="/admin/mikrotik" style={{ background: '#ef4444', color: '#fff', padding: '8px 18px', borderRadius: 8, textDecoration: 'none', fontWeight: 700, fontSize: 13 }}>
          <i className="fas fa-plug-circle-xmark" /> فصل المنتهيين
        </Link>
        <Link href="/admin/mikrotik" style={{ background: '#3b82f6', color: '#fff', padding: '8px 18px', borderRadius: 8, textDecoration: 'none', fontWeight: 700, fontSize: 13 }}>
          <i className="fas fa-sync" /> سحب البيانات
        </Link>
        <Link href="/admin/broadcast" style={{ background: '#25d366', color: '#fff', padding: '8px 18px', borderRadius: 8, textDecoration: 'none', fontWeight: 700, fontSize: 13 }}>
          <i className="fab fa-whatsapp" /> تعميم
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-[20px]">
        <div style={{ background: '#1a1a1a', borderRadius: 15, border: '1px solid #333', padding: 20 }}>
          <h3 style={{ color: '#22c55e', marginBottom: 15, fontSize: 16 }}>
            <i className="fas fa-check-circle" /> آخر المدفوعات
          </h3>
          {recentPayments.length === 0 ? (
            <p style={{ color: '#666', textAlign: 'center', padding: 20 }}>لا توجد مدفوعات بعد</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table" style={{ fontSize: 13 }}>
                <thead>
                  <tr>
                    <th>المشترك</th>
                    <th>المبلغ</th>
                    <th>الدافع</th>
                    <th>التاريخ</th>
                  </tr>
                </thead>
                <tbody>
                  {recentPayments.map((bill: any) => (
                    <tr key={bill.id}>
                      <td style={{ color: '#d4af37' }}>{bill.subscriber_name || bill.subscriber_username}</td>
                      <td style={{ color: '#22c55e', fontWeight: 700 }}>{new Intl.NumberFormat('ar-SA').format(bill.amount_paid)}</td>
                      <td style={{ color: '#aaa' }}>{bill.payer_name || '—'}</td>
                      <td style={{ color: '#666', fontSize: 11 }}>{bill.paid_at ? new Date(bill.paid_at).toLocaleDateString('ar-SA') : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div style={{ background: '#1a1a1a', borderRadius: 15, border: '1px solid #333', padding: 20 }}>
          <h3 style={{ color: '#f59e0b', marginBottom: 15, fontSize: 16 }}>
            <i className="fas fa-clock" /> الفواتير المعلقة
          </h3>
          {pendingBills.length === 0 ? (
            <p style={{ color: '#666', textAlign: 'center', padding: 20 }}>لا توجد فواتير معلقة</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table" style={{ fontSize: 13 }}>
                <thead>
                  <tr>
                    <th>المشترك</th>
                    <th>المبلغ</th>
                    <th>تاريخ الاستحقاق</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingBills.map((bill: any) => (
                    <tr key={bill.id}>
                      <td style={{ color: '#d4af37' }}>{bill.subscriber_name || bill.subscriber_username}</td>
                      <td style={{ color: '#f59e0b', fontWeight: 700 }}>{new Intl.NumberFormat('ar-SA').format(bill.amount)}</td>
                      <td style={{ color: '#666', fontSize: 11 }}>{bill.due_date ? new Date(bill.due_date).toLocaleDateString('ar-SA') : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div style={{ marginTop: 25, background: '#1a1a1a', borderRadius: 15, border: '1px solid #333', padding: 20 }}>
        <h3 style={{ color: '#d4af37', marginBottom: 15 }}>
          <i className="fas fa-server" /> مراقبة موارد وحالة سيرفرات MikroTik
        </h3>
        {servers.length === 0 ? (
          <p style={{ color: '#666', textAlign: 'center', padding: 20 }}>لا توجد سيرفرات مضافة بعد.</p>
        ) : (
          <div style={{ display: 'grid', gap: 15 }}>
            {servers.map(server => {
              const stats = serverStats[server.id];
              const isConnected = !!server.connection?.success;
              return (
                <div key={server.id} style={{
                  background: '#111', border: `1px solid ${isConnected ? '#333' : '#ef4444'}`,
                  borderRadius: 12, padding: 15
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <div>
                      <h4 style={{ color: '#fff', margin: 0 }}>{server.name} ({server.host})</h4>
                      <span style={{ fontSize: 11, color: '#888' }}>النوع: {server.type} | الموقع: {server.location}</span>
                    </div>
                    <span style={{
                      padding: '4px 12px', borderRadius: 10, fontSize: 12, fontWeight: 700,
                      background: isConnected ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                      color: isConnected ? '#22c55e' : '#ef4444'
                    }}>
                      {isConnected ? 'متصل ومستقر' : 'غير متصل'}
                    </span>
                  </div>

                  {isConnected && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-[15px] items-center">
                      {/* CPU Bar */}
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#aaa', marginBottom: 4 }}>
                          <span>استهلاك المعالج (CPU)</span>
                          <span style={{ fontWeight: 700, color: stats ? (stats.cpu > 80 ? '#ef4444' : stats.cpu > 50 ? '#f59e0b' : '#22c55e') : '#fff' }}>
                            {stats ? `${stats.cpu}%` : 'جاري التحميل...'}
                          </span>
                        </div>
                        <div style={{ height: 8, background: '#222', borderRadius: 4, overflow: 'hidden' }}>
                          <div style={{
                            height: '100%',
                            width: stats ? `${stats.cpu}%` : '0%',
                            background: stats ? (stats.cpu > 80 ? '#ef4444' : stats.cpu > 50 ? '#f59e0b' : '#22c55e') : '#222',
                            transition: '0.5s'
                          }} />
                        </div>
                      </div>

                      {/* Memory Bar */}
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#aaa', marginBottom: 4 }}>
                          <span>الذاكرة المستخدمة (RAM)</span>
                          <span style={{ fontWeight: 700, color: stats ? (stats.memory > 80 ? '#ef4444' : stats.memory > 50 ? '#f59e0b' : '#22c55e') : '#fff' }}>
                            {stats ? `${stats.memory}%` : 'جاري التحميل...'}
                          </span>
                        </div>
                        <div style={{ height: 8, background: '#222', borderRadius: 4, overflow: 'hidden' }}>
                          <div style={{
                            height: '100%',
                            width: stats ? `${stats.memory}%` : '0%',
                            background: stats ? (stats.memory > 80 ? '#ef4444' : stats.memory > 50 ? '#f59e0b' : '#22c55e') : '#222',
                            transition: '0.5s'
                          }} />
                        </div>
                      </div>

                      {/* Active count & backup */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontSize: 11, color: '#888' }}>الجلسات النشطة:</div>
                          <div style={{ color: '#d4af37', fontWeight: 900, fontSize: 16 }}>{server.active_count || 0} مستخدم</div>
                          {stats?.uptime && <div style={{ fontSize: 10, color: '#666', marginTop: 2 }}>التشغيل: {stats.uptime}</div>}
                        </div>
                        <button
                          onClick={() => handleBackup(server.id)}
                          disabled={backupStatus === String(server.id)}
                          style={{
                            padding: '8px 12px', borderRadius: 8, cursor: 'pointer', fontSize: 12,
                            fontWeight: 700, background: 'rgba(212,175,55,0.1)', color: '#d4af37', border: '1px solid #d4af37'
                          }}
                        >
                          {backupStatus === String(server.id) ? 'جاري الحفظ...' : 'نسخ احتياطي 💾'}
                        </button>
                      </div>
                    </div>
                  )}

                  {!isConnected && (
                    <p style={{ color: '#ef4444', fontSize: 12, margin: 0 }}>
                      سبب المشكلة: {server.connection?.error || 'فشل الاتصال بسيرفر API للمايكروتيك'}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
