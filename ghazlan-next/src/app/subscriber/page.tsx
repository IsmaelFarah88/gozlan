'use client';

import { useEffect, useState } from 'react';

interface SubscriberData {
  id: number;
  username: string;
  fullname: string;
  phone: string;
  national_id: string;
  birth_date: string;
  expiry_date: string;
  plan_name: string;
  price: number;
  status: string;
  remaining_debt: number;
  wallet_balance?: number;
  total_bytes_in?: number;
  total_bytes_out?: number;
  is_run_net?: number;
}

const formatBytes = (bytes?: number) => {
  if (bytes === undefined || bytes === null || isNaN(bytes)) return '0 بايت';
  const b = Number(bytes);
  if (b === 0) return '0 جيجابايت';
  const k = 1024;
  const sizes = ['بايت', 'كيلوبايت', 'ميجابايت', 'جيجابايت', 'تيرابايت'];
  const i = Math.floor(Math.log(b) / Math.log(k));
  return parseFloat((b / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export default function SubscriberDashboard() {
  const [subData, setSubData] = useState<SubscriberData | null>(null);
  const [bills, setBills] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'bills' | 'tickets'>('bills');

  // Tickets state
  const [tickets, setTickets] = useState<any[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [ticketReplies, setTicketReplies] = useState<any[]>([]);
  const [newTicket, setNewTicket] = useState({ title: '', description: '', priority: 'medium' });
  const [showNewTicketForm, setShowNewTicketForm] = useState(false);
  const [replyMessage, setReplyMessage] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);

  const fetchTickets = async () => {
    try {
      const res = await fetch('/api/tickets');
      if (res.ok) {
        const data = await res.json();
        setTickets(data.tickets || []);
      }
    } catch (err) {
      console.error('Error fetching tickets:', err);
    }
  };

  const fetchData = async () => {
    try {
      const meRes = await fetch('/api/auth/me');
      const meData = await meRes.json();
      setCurrentUser(meData.user);

      if (meData.user?.username) {
        const res = await fetch('/api/subscriber/me');
        const data = await res.json();
        if (res.ok && data.subscriber) {
          setSubData(data.subscriber);
          setBills(data.bills || []);
          fetchTickets();
        } else {
          setError(data.error || 'فشل تحميل بيانات الاشتراك.');
        }
      } else {
        setError('يرجى تسجيل الدخول أولاً.');
      }
    } catch (err) {
      setError('حدث خطأ في الاتصال بالسيرفر.');
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSelfRenew = async () => {
    if (!subData) return;
    const confirmMsg = `تأكيد تجديد الاشتراك:\nسوف يتم خصم سعر باقتك (${subData.price?.toLocaleString('ar-SA')} ل.س) من رصيد محفظتك وتمديد الاشتراك 30 يوماً.\n\nهل أنت متأكد من المتابعة؟`;
    if (!confirm(confirmMsg)) return;

    setLoading(true);
    try {
      const res = await fetch('/api/subscriber/renew', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        const syncMsg = data.sync?.map((s: any) => s.success ? `✔ ${s.action}` : `✘ ${s.action}: ${s.error || ''}`).join('\n') || '';
        alert(`✅ ${data.message}\n\n${syncMsg}`);
        fetchData();
      } else {
        alert(`❌ ${data.error}`);
      }
    } catch (err) {
      alert('❌ حدث خطأ أثناء محاولة التجديد.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectTicket = async (ticket: any) => {
    setSelectedTicket(ticket);
    try {
      const res = await fetch(`/api/tickets/replies?ticket_id=${ticket.id}`);
      if (res.ok) {
        const data = await res.json();
        setTicketReplies(data.replies || []);
      }
    } catch (err) {
      console.error('Error fetching replies:', err);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTicket),
      });
      if (res.ok) {
        alert('تم فتح تذكرة الدعم الفني بنجاح');
        setNewTicket({ title: '', description: '', priority: 'medium' });
        setShowNewTicketForm(false);
        fetchTickets();
      } else {
        const err = await res.json();
        alert(`خطأ: ${err.error}`);
      }
    } catch {
      alert('خطأ في الاتصال بالخادم');
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyMessage.trim() || !selectedTicket) return;
    setSubmittingReply(true);
    try {
      const res = await fetch('/api/tickets/replies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticket_id: selectedTicket.id, message: replyMessage }),
      });
      if (res.ok) {
        setReplyMessage('');
        handleSelectTicket(selectedTicket);
      } else {
        const err = await res.json();
        alert(`خطأ: ${err.error}`);
      }
    } catch {
      alert('خطأ في الاتصال بالخادم');
    } finally {
      setSubmittingReply(false);
    }
  };



  if (error) {
    return (
      <div style={{ textAlign: 'center', padding: 60, color: '#ef4444' }}>
        <i className="fas fa-exclamation-triangle" style={{ fontSize: 50, marginBottom: 15 }} />
        <p style={{ fontSize: 16, fontWeight: 700 }}>{error}</p>
        <button onClick={() => window.location.href = '/login'} className="btn-gold" style={{ marginTop: 20, padding: '10px 20px', border: 'none', borderRadius: 10, cursor: 'pointer' }}>
          تسجيل الدخول
        </button>
      </div>
    );
  }

  if (!subData) {
    return (
      <div style={{ textAlign: 'center', padding: 60, color: '#666' }}>
        <i className="fas fa-user-clock" style={{ fontSize: 50, color: '#333', marginBottom: 15 }} />
        <p>جاري تحميل بياناتك...</p>
      </div>
    );
  }

  const getDaysRemaining = (expiryDateStr: string) => {
    if (!expiryDateStr) return 0;
    const cleanDate = expiryDateStr.includes('T') ? expiryDateStr.split('T')[0] : expiryDateStr;
    const [ey, em, ed] = cleanDate.split('-').map(Number);
    if (isNaN(ey) || isNaN(em) || isNaN(ed)) return 0;
    
    const expiry = new Date(ey, em - 1, ed, 23, 59, 59, 999);
    const diffTime = expiry.getTime() - Date.now();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const daysLeft = getDaysRemaining(subData.expiry_date);

  const percentLeft = Math.max(0, Math.min(100, Math.ceil((daysLeft / 30) * 100)));
  const progressColor = (daysLeft <= 0 || subData.status === 'expired')
    ? 'linear-gradient(90deg, #ef4444, #991b1b)' 
    : daysLeft <= 3 
      ? 'linear-gradient(90deg, #ef4444, #f59e0b)' 
      : daysLeft <= 7 
        ? 'linear-gradient(90deg, #f59e0b, #d4af37)' 
        : 'linear-gradient(90deg, #d4af37, #10b981)';

  return (
    <div style={{ paddingBottom: 40 }}>
      {/* Keyframe animations style tag */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes pulse-status-dot {
          0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.7); }
          70% { transform: scale(1); box-shadow: 0 0 0 8px rgba(34, 197, 94, 0); }
          100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(34, 197, 94, 0); }
        }
        @keyframes pulse-expired-dot {
          0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7); }
          70% { transform: scale(1); box-shadow: 0 0 0 8px rgba(239, 68, 68, 0); }
          100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
        }
        @keyframes dashboard-fade-in {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: dashboard-fade-in 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}} />

      {/* Main Glassmorphic Header Card */}
      <div 
        className="animate-fade-in"
        style={{
          background: 'linear-gradient(145deg, rgba(30, 30, 30, 0.45), rgba(15, 15, 15, 0.45))',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderRadius: 24, 
          border: '1px solid rgba(212, 175, 55, 0.25)',
          padding: '30px 40px', 
          marginBottom: 30,
          boxShadow: '0 12px 40px rgba(0, 0, 0, 0.5), inset 0 0 20px rgba(212, 175, 55, 0.03)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20, marginBottom: 25 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 15 }}>
            <div style={{ 
              fontSize: 48, 
              color: '#d4af37', 
              background: 'rgba(212, 175, 55, 0.1)', 
              width: 70, 
              height: 70, 
              borderRadius: '50%', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              border: '1px solid rgba(212, 175, 55, 0.2)'
            }}>
              <i className="fas fa-user-circle" />
            </div>
            <div>
              <h2 style={{ color: '#fff', margin: '0 0 6px 0', fontSize: 24, fontWeight: 900 }}>{subData.fullname}</h2>
              <span style={{
                padding: '4px 14px', 
                borderRadius: 20, 
                fontSize: 12, 
                fontWeight: 900,
                background: subData.status === 'active' ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
                color: subData.status === 'active' ? '#22c55e' : '#ef4444',
                border: subData.status === 'active' ? '1px solid rgba(34,197,94,0.3)' : '1px solid rgba(239,68,68,0.3)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6
              }}>
                <span style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: subData.status === 'active' ? '#22c55e' : '#ef4444',
                  display: 'inline-block',
                  animation: subData.status === 'active' ? 'pulse-status-dot 1.5s infinite' : 'pulse-expired-dot 1.5s infinite',
                }} />
                {subData.status === 'active' ? 'مشترك فعال' : 'الاشتراك منتهي'}
              </span>
            </div>
          </div>

          {/* Time Remaining Indicator */}
          <div style={{ textAlign: 'left', minWidth: 150 }}>
            <div style={{ fontSize: 13, color: '#888', marginBottom: 4 }}>الوقت المتبقي للاشتراك</div>
            <div style={{
              fontSize: 32, 
              fontWeight: 900,
              color: (daysLeft <= 0 || subData.status === 'expired') ? '#ef4444' : daysLeft <= 3 ? '#f59e0b' : '#22c55e',
              textShadow: (daysLeft <= 0 || subData.status === 'expired') 
                ? '0 0 15px rgba(239,68,68,0.2)' 
                : daysLeft <= 3 
                  ? '0 0 15px rgba(245,158,11,0.2)' 
                  : '0 0 15px rgba(34,197,94,0.2)',
            }}>
              {(daysLeft <= 0 || subData.status === 'expired') ? 'منتهي الصلاحية' : `${daysLeft} يوم`}
            </div>
          </div>
        </div>

        {/* Subscription Progress Bar */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.02)',
          border: '1px solid rgba(255, 255, 255, 0.05)',
          borderRadius: 16,
          padding: 15,
          marginBottom: 30
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#aaa', marginBottom: 6 }}>
            <span>استهلاك باقة الـ 30 يوماً</span>
            <span style={{ fontWeight: 'bold', color: '#fff' }}>
              {daysLeft > 0 ? `${Math.round(percentLeft)}% متبقي` : '0% منتهي'}
            </span>
          </div>
          <div style={{ width: '100%', height: 10, background: '#121212', borderRadius: 10, overflow: 'hidden' }}>
            <div style={{
              width: `${percentLeft}%`,
              height: '100%',
              background: progressColor,
              borderRadius: 10,
              transition: 'width 1.2s cubic-bezier(0.16, 1, 0.3, 1)',
            }} />
          </div>
        </div>

        {/* Data Usage Section */}
        {subData.is_run_net !== 1 && (
          <div style={{
            background: 'rgba(255, 255, 255, 0.02)',
            border: '1px solid rgba(255, 255, 255, 0.05)',
            borderRadius: 16,
            padding: '18px 20px',
            marginBottom: 25
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <span style={{ fontSize: 18 }}>📊</span>
              <span style={{ color: '#d4af37', fontWeight: 900, fontSize: 14 }}>إحصائيات استهلاك البيانات وحجم الحركة (Data Usage)</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, textAlign: 'center' }}>
              <div style={{ background: 'rgba(0,0,0,0.3)', padding: 12, borderRadius: 12, border: '1px solid rgba(255,255,255,0.05)' }}>
                <span style={{ fontSize: 11, color: '#888', display: 'block', marginBottom: 4 }}>إجمالي البيانات المستهلكة</span>
                <span style={{ color: '#fff', fontSize: 15, fontWeight: 900, whiteSpace: 'nowrap' }}>
                  {formatBytes((subData.total_bytes_in || 0) + (subData.total_bytes_out || 0))}
                </span>
              </div>
              <div style={{ background: 'rgba(0,0,0,0.3)', padding: 12, borderRadius: 12, border: '1px solid rgba(255,255,255,0.05)' }}>
                <span style={{ fontSize: 11, color: '#888', display: 'block', marginBottom: 4 }}>حجم التحميل (Download)</span>
                <span style={{ color: '#22c55e', fontSize: 15, fontWeight: 900, whiteSpace: 'nowrap' }}>
                  {formatBytes(subData.total_bytes_out || 0)}
                </span>
              </div>
              <div style={{ background: 'rgba(0,0,0,0.3)', padding: 12, borderRadius: 12, border: '1px solid rgba(255,255,255,0.05)' }}>
                <span style={{ fontSize: 11, color: '#888', display: 'block', marginBottom: 4 }}>حجم الرفع (Upload)</span>
                <span style={{ color: '#38bdf8', fontSize: 15, fontWeight: 900, whiteSpace: 'nowrap' }}>
                  {formatBytes(subData.total_bytes_in || 0)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 15, marginBottom: 25 }}>
          {[
            ['👤', 'اسم المستخدم', subData.username, 'rgba(255,255,255,0.05)'],
            ['📶', 'باقة الإنترنت الحالية', subData.plan_name, 'rgba(212, 175, 55, 0.05)', '1px solid rgba(212, 175, 55, 0.15)'],
            ['💰', 'سعر الباقة الشهري', `${subData.price?.toLocaleString('ar-SA')} ل.س`, 'rgba(255,255,255,0.05)'],
            ['📅', 'تاريخ انتهاء الاشتراك', subData.expiry_date, 'rgba(255,255,255,0.05)'],
            ['💳', 'رصيد محفظتك', `${Number(subData.wallet_balance || 0).toLocaleString('ar-SA')} ل.س`, 'rgba(34, 197, 94, 0.05)', '1px solid rgba(34, 197, 94, 0.15)', '#22c55e'],
            ['📱', 'رقم الهاتف المسجل', subData.phone || '—', 'rgba(255,255,255,0.05)'],
          ].map(([icon, label, value, bg, border, valColor], i) => (
            <div 
              key={i} 
              style={{ 
                background: bg || 'rgba(20, 20, 20, 0.6)', 
                padding: '16px 20px', 
                borderRadius: 16, 
                border: border || '1px solid rgba(255, 255, 255, 0.05)',
                boxShadow: '0 4px 15px rgba(0,0,0,0.1)'
              }}
            >
              <div style={{ color: '#888', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <span>{icon}</span> <span>{label}</span>
              </div>
              <div style={{ color: valColor || '#fff', fontWeight: 900, fontSize: 16 }}>{value}</div>
            </div>
          ))}
        </div>

        {/* Quick Self-Renewal Button Container */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: 25 }}>
          <button
            onClick={handleSelfRenew}
            disabled={loading}
            style={{
              padding: '15px 45px',
              fontSize: 16,
              borderRadius: 16,
              fontWeight: 900,
              cursor: loading ? 'not-allowed' : 'pointer',
              boxShadow: '0 6px 20px rgba(212, 175, 55, 0.2)',
              border: 'none',
              background: 'linear-gradient(45deg, #d4af37, #b59243)',
              color: '#000',
              transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              opacity: loading ? 0.6 : 1
            }}
            onMouseOver={(e) => {
              if (loading) return;
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 10px 25px rgba(212, 175, 55, 0.35)';
            }}
            onMouseOut={(e) => {
              if (loading) return;
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 6px 20px rgba(212, 175, 55, 0.2)';
            }}
          >
            <i className={`fas ${loading ? 'fa-spinner fa-spin' : 'fa-sync-alt'}`} /> تجديد الاشتراك الآن تلقائياً
          </button>
          <span style={{ fontSize: 12, color: '#666', textAlign: 'center' }}>
            سيتم استقطاع قيمة الباقة مباشرة من رصيد المحفظة ويتم تجديد الاشتراك على سيرفر المايكروتك فوراً.
          </span>
        </div>
      </div>

      {/* Tabs Menu Navigation */}
      <div 
        className="animate-fade-in"
        style={{ 
          display: 'flex', 
          gap: 12, 
          marginBottom: 20, 
          flexWrap: 'wrap',
          background: 'rgba(20, 20, 20, 0.5)',
          padding: 6,
          borderRadius: 16,
          border: '1px solid rgba(255, 255, 255, 0.05)'
        }}
      >
        <button
          onClick={() => setActiveTab('bills')}
          style={{
            flex: 1, 
            padding: '14px 20px', 
            borderRadius: 12, 
            border: activeTab === 'bills' ? '1px solid rgba(212, 175, 55, 0.3)' : '1px solid transparent',
            background: activeTab === 'bills' ? 'linear-gradient(135deg, rgba(212, 175, 55, 0.15), rgba(212, 175, 55, 0.05))' : 'transparent',
            color: activeTab === 'bills' ? '#d4af37' : '#888', 
            cursor: 'pointer', 
            fontWeight: 900,
            transition: 'all 0.3s',
            minWidth: 140,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          <i className="fas fa-file-invoice" /> 
          <span>سجل فواتيري المترتبة</span>
        </button>
        <button
          onClick={() => setActiveTab('tickets')}
          style={{
            flex: 1, 
            padding: '14px 20px', 
            borderRadius: 12, 
            border: activeTab === 'tickets' ? '1px solid rgba(212, 175, 55, 0.3)' : '1px solid transparent',
            background: activeTab === 'tickets' ? 'linear-gradient(135deg, rgba(212, 175, 55, 0.15), rgba(212, 175, 55, 0.05))' : 'transparent',
            color: activeTab === 'tickets' ? '#d4af37' : '#888', 
            cursor: 'pointer', 
            fontWeight: 900,
            transition: 'all 0.3s',
            minWidth: 140,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          <i className="fas fa-headset" /> 
          <span>تذاكر الدعم الفني والمراسلات</span>
        </button>
      </div>

      {/* Tab Contents: Bills */}
      {activeTab === 'bills' && (
        <div 
          className="animate-fade-in"
          style={{ 
            background: 'rgba(25, 25, 25, 0.45)', 
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            borderRadius: 24, 
            border: '1px solid rgba(255, 255, 255, 0.05)', 
            padding: 25,
            boxShadow: '0 12px 32px rgba(0,0,0,0.3)'
          }}
        >
          <h3 style={{ color: '#d4af37', marginBottom: 20, marginTop: 0, display: 'flex', alignItems: 'center', gap: 8, fontSize: 18 }}>
            <i className="fas fa-file-invoice" /> 
            <span>كشف الفواتير والمدفوعات</span>
          </h3>
          {bills.length === 0 ? (
            <p style={{ color: '#666', textAlign: 'center', padding: '40px 0' }}>لا توجد فواتير صادرة لهذا الاشتراك حالياً.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table" style={{ fontSize: 13, width: '100%' }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: 'right', padding: 12 }}>#</th>
                    <th style={{ textAlign: 'right', padding: 12 }}>قيمة الفاتورة</th>
                    <th style={{ textAlign: 'right', padding: 12 }}>المبلغ المدفوع</th>
                    <th style={{ textAlign: 'right', padding: 12 }}>حالة الدفع</th>
                    <th style={{ textAlign: 'right', padding: 12 }}>تاريخ السداد</th>
                  </tr>
                </thead>
                <tbody>
                  {bills.map((bill, i) => (
                    <tr key={bill.id} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <td style={{ color: '#666', padding: 12 }}>{i + 1}</td>
                      <td style={{ fontWeight: 900, padding: 12 }}>{new Intl.NumberFormat('ar-SA').format(bill.amount)} ل.س</td>
                      <td style={{ color: '#22c55e', fontWeight: 700, padding: 12 }}>{new Intl.NumberFormat('ar-SA').format(bill.amount_paid)} ل.س</td>
                      <td style={{ padding: 12 }}>
                        <span style={{
                          padding: '3px 10px', 
                          borderRadius: 8, 
                          fontSize: 11,
                          fontWeight: 'bold',
                          background: bill.status === 'paid' ? 'rgba(34,197,94,0.15)' : 'rgba(245,158,11,0.15)',
                          color: bill.status === 'paid' ? '#22c55e' : '#f59e0b',
                          border: bill.status === 'paid' ? '1px solid rgba(34,197,94,0.2)' : '1px solid rgba(245,158,11,0.2)'
                        }}>
                          {bill.status === 'paid' ? 'تم الدفع كامل' : 'معلق / غير مدفوع'}
                        </span>
                      </td>
                      <td style={{ color: '#888', padding: 12 }}>
                        {bill.paid_at ? new Date(bill.paid_at).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab Contents: Tech Support */}
      {activeTab === 'tickets' && (
        <div 
          className="animate-fade-in"
          style={{ 
            background: 'rgba(25, 25, 25, 0.45)', 
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            borderRadius: 24, 
            border: '1px solid rgba(255, 255, 255, 0.05)', 
            padding: 25,
            boxShadow: '0 12px 32px rgba(0,0,0,0.3)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 10 }}>
            <h3 style={{ color: '#d4af37', margin: 0, display: 'flex', alignItems: 'center', gap: 8, fontSize: 18 }}>
              <i className="fas fa-headset" /> 
              <span>تذاكر وبلاغات الدعم الفني</span>
            </h3>
            <button 
              onClick={() => { setShowNewTicketForm(!showNewTicketForm); setSelectedTicket(null); }} 
              className="btn-gold" 
              style={{ padding: '8px 18px', borderRadius: 12, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 'bold' }}
            >
              {showNewTicketForm ? 'إلغاء البلاغ الجديد' : 'فتح بلاغ/تذكرة جديدة'}
            </button>
          </div>

          {/* New Ticket Form */}
          {showNewTicketForm && (
            <form 
              onSubmit={handleCreateTicket} 
              style={{ 
                background: 'rgba(0,0,0,0.2)', 
                padding: 20, 
                borderRadius: 16, 
                border: '1px dashed rgba(212, 175, 55, 0.3)', 
                marginBottom: 20,
                animation: 'dashboard-fade-in 0.3s ease-out'
              }}
            >
              <div style={{ display: 'grid', gap: 12 }}>
                <div>
                  <label style={{ color: '#aaa', fontSize: 12, display: 'block', marginBottom: 4 }}>عنوان المشكلة المختصر</label>
                  <input className="input-field" placeholder="مثال: بطء في التصفح، انقطاع الخدمة..." value={newTicket.title} onChange={e => setNewTicket({ ...newTicket, title: e.target.value })} required />
                </div>
                <div>
                  <label style={{ color: '#aaa', fontSize: 12, display: 'block', marginBottom: 4 }}>شرح تفصيلي للمشكلة والظروف</label>
                  <textarea className="input-field" placeholder="اكتب كل تفاصيل المشكلة لتسريع حلها من قبل الفنيين..." value={newTicket.description} onChange={e => setNewTicket({ ...newTicket, description: e.target.value })} required style={{ minHeight: 90, resize: 'vertical' }} />
                </div>
                <div>
                  <label style={{ color: '#aaa', fontSize: 12, display: 'block', marginBottom: 4 }}>أهمية البلاغ بالنسبة لك</label>
                  <select className="input-field" value={newTicket.priority} onChange={e => setNewTicket({ ...newTicket, priority: e.target.value })}>
                    <option value="low">منخفضة (استفسار عادي)</option>
                    <option value="medium">متوسطة (مشكلة تؤثر جزئياً)</option>
                    <option value="high">مرتفعة (انقطاع كامل للإنترنت)</option>
                  </select>
                </div>
                <button type="submit" className="btn-gold" style={{ padding: 12, borderRadius: 12, border: 'none', cursor: 'pointer', fontWeight: 900, fontSize: 14 }}>
                  إرسال البلاغ الآن إلى الإدارة
                </button>
              </div>
            </form>
          )}

          {/* Ticket Messages Interface */}
          {selectedTicket ? (
            <div 
              style={{ 
                background: 'rgba(10, 10, 10, 0.3)', 
                padding: 20, 
                borderRadius: 16, 
                border: '1px solid rgba(212, 175, 55, 0.2)',
                animation: 'dashboard-fade-in 0.3s ease-out'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: 15, marginBottom: 15, flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h4 style={{ color: '#d4af37', margin: '0 0 6px 0', fontSize: 16, fontWeight: 900 }}>{selectedTicket.title}</h4>
                  <span style={{ fontSize: 11, color: '#aaa', display: 'flex', gap: 10 }}>
                    <span>الأولوية: {selectedTicket.priority === 'high' ? '🔴 مرتفعة' : selectedTicket.priority === 'medium' ? '🟡 متوسطة' : '🟢 منخفضة'}</span>
                    <span>|</span>
                    <span>الحالة: {selectedTicket.status === 'open' ? 'مفتوحة' : selectedTicket.status === 'in_progress' ? 'قيد المعالجة' : selectedTicket.status === 'resolved' ? 'تم الحل' : 'مغلقة'}</span>
                  </span>
                </div>
                <button onClick={() => setSelectedTicket(null)} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', padding: '6px 15px', borderRadius: 8, cursor: 'pointer', fontSize: 12, fontWeight: 'bold' }}>
                  العودة للقائمة
                </button>
              </div>
              
              <div style={{ color: '#ddd', fontSize: 13, background: 'rgba(0,0,0,0.2)', padding: 12, borderRadius: 12, border: '1px solid rgba(255,255,255,0.03)', marginBottom: 20 }}>
                <strong style={{ color: '#d4af37', display: 'block', marginBottom: 4 }}>تفاصيل البلاغ الأصلي:</strong>
                {selectedTicket.description}
              </div>

              {/* Replies Chat */}
              <div style={{ 
                display: 'flex', 
                flexDirection: 'column', 
                gap: 12, 
                maxHeight: 280, 
                overflowY: 'auto', 
                marginBottom: 20, 
                padding: 15, 
                background: 'rgba(0,0,0,0.4)', 
                borderRadius: 16,
                border: '1px solid rgba(255,255,255,0.02)'
              }}>
                {ticketReplies.length === 0 ? (
                  <p style={{ color: '#555', fontSize: 12, textAlign: 'center', margin: '20px 0' }}>لا توجد ردود بعد من الدعم الفني.</p>
                ) : (
                  ticketReplies.map(r => {
                    const isSelf = r.sender_role === 'subscriber';
                    return (
                      <div 
                        key={r.id} 
                        style={{
                          alignSelf: isSelf ? 'flex-start' : 'flex-end',
                          background: isSelf ? 'rgba(212, 175, 55, 0.12)' : 'rgba(255, 255, 255, 0.05)',
                          border: isSelf ? '1px solid rgba(212, 175, 55, 0.25)' : '1px solid rgba(255, 255, 255, 0.1)',
                          borderRadius: isSelf ? '16px 16px 16px 2px' : '16px 16px 2px 16px',
                          padding: '10px 14px', 
                          maxWidth: '75%',
                          boxShadow: '0 2px 10px rgba(0,0,0,0.1)'
                        }}
                      >
                        <div style={{ fontSize: 10, color: isSelf ? '#d4af37' : '#38bdf8', fontWeight: 'bold', marginBottom: 4 }}>
                          {isSelf ? 'أنت' : r.sender_name} ({isSelf ? 'مشترك' : 'الدعم الفني'})
                        </div>
                        <div style={{ color: '#eee', fontSize: 13, lineHeight: 1.5, wordBreak: 'break-word' }}>{r.message}</div>
                        <div style={{ fontSize: 9, color: '#666', marginTop: 6, textAlign: 'left' }}>
                          {new Date(r.created_at).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {selectedTicket.status !== 'resolved' && selectedTicket.status !== 'closed' && (
                <form onSubmit={handleSendReply} style={{ display: 'flex', gap: 10 }}>
                  <input className="input-field" placeholder="اكتب ردك ومتابعتك هنا..." value={replyMessage} onChange={e => setReplyMessage(e.target.value)} required style={{ flex: 1 }} />
                  <button type="submit" disabled={submittingReply} className="btn-gold" style={{ padding: '0 25px', borderRadius: 12, border: 'none', cursor: 'pointer', fontWeight: 900, fontSize: 13 }}>
                    {submittingReply ? 'جاري الإرسال...' : 'إرسال الرد'}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div>
              {tickets.length === 0 ? (
                <p style={{ color: '#666', textAlign: 'center', padding: '30px 0' }}>لم تقم بفتح أي تذاكر دعم فني بعد.</p>
              ) : (
                <div style={{ display: 'grid', gap: 12 }}>
                  {tickets.map(t => (
                    <div 
                      key={t.id} 
                      onClick={() => handleSelectTicket(t)} 
                      style={{
                        background: 'rgba(20, 20, 20, 0.4)', 
                        padding: 18, 
                        borderRadius: 16, 
                        border: '1px solid rgba(255, 255, 255, 0.05)',
                        cursor: 'pointer', 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center',
                        transition: 'all 0.2s',
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(212, 175, 55, 0.3)';
                        e.currentTarget.style.background = 'rgba(25, 25, 25, 0.6)';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.05)';
                        e.currentTarget.style.background = 'rgba(20, 20, 20, 0.4)';
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 'bold', color: '#fff', fontSize: 14 }}>{t.title}</div>
                        <div style={{ fontSize: 11, color: '#666', marginTop: 6 }}>
                          تاريخ البلاغ: {new Date(t.created_at).toLocaleDateString('ar-SA')} | الأولوية: {t.priority === 'high' ? 'مرتفعة' : t.priority === 'medium' ? 'متوسطة' : 'منخفضة'}
                        </div>
                      </div>
                      <span style={{
                        padding: '4px 12px', 
                        borderRadius: 8, 
                        fontSize: 11, 
                        fontWeight: 900,
                        background: t.status === 'open' ? 'rgba(212,175,55,0.1)' : t.status === 'in_progress' ? 'rgba(56,189,248,0.1)' : 'rgba(34,197,94,0.1)',
                        color: t.status === 'open' ? '#d4af37' : t.status === 'in_progress' ? '#38bdf8' : '#22c55e',
                        border: t.status === 'open' ? '1px solid rgba(212,175,55,0.2)' : t.status === 'in_progress' ? '1px solid rgba(56,189,248,0.2)' : '1px solid rgba(34,197,94,0.2)'
                      }}>
                        {t.status === 'open' ? 'مفتوحة' : t.status === 'in_progress' ? 'قيد المعالجة' : t.status === 'resolved' ? 'تم الحل' : 'مغلقة'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
