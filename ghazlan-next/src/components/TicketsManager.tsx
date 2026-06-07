'use client';

import { useEffect, useState } from 'react';

interface Ticket {
  id: number;
  subscriber_id: number;
  subscriber_name: string;
  subscriber_phone?: string;
  title: string;
  description: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high';
  assigned_employee_id: number | null;
  employee_name?: string;
  created_at: string;
}

interface Reply {
  id: number;
  sender_name: string;
  sender_role: string;
  message: string;
  created_at: string;
}

interface Employee {
  id: number;
  full_name: string;
}

interface TicketsManagerProps {
  role: 'admin' | 'employee';
}

export default function TicketsManager({ role }: TicketsManagerProps) {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingReplies, setLoadingReplies] = useState(false);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/tickets');
      if (res.ok) {
        const data = await res.json();
        setTickets(data.tickets || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await fetch('/api/users?role=employee');
      if (res.ok) {
        const data = await res.json();
        setEmployees(data.users || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchTickets();
    fetchEmployees();
  }, []);

  const selectTicket = async (ticket: Ticket) => {
    setSelectedTicket(ticket);
    setLoadingReplies(true);
    try {
      const res = await fetch(`/api/tickets/replies?ticket_id=${ticket.id}`);
      if (res.ok) {
        const data = await res.json();
        setReplies(data.replies || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingReplies(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;

    try {
      const res = await fetch('/api/tickets/replies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticket_id: selectedTicket.id, message: replyText })
      });
      if (res.ok) {
        setReplyText('');
        // Refresh replies & ticket status
        const repRes = await fetch(`/api/tickets/replies?ticket_id=${selectedTicket.id}`);
        const repData = await repRes.json();
        setReplies(repData.replies || []);
        fetchTickets();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateStatus = async (status: string) => {
    if (!selectedTicket) return;
    try {
      const res = await fetch('/api/tickets', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedTicket.id, status })
      });
      if (res.ok) {
        setSelectedTicket({ ...selectedTicket, status: status as any });
        fetchTickets();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAssignEmployee = async (employeeId: number | null) => {
    if (!selectedTicket) return;
    try {
      const res = await fetch('/api/tickets', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedTicket.id, assigned_employee_id: employeeId })
      });
      if (res.ok) {
        const empName = employees.find(e => e.id === employeeId)?.full_name || 'غير معين';
        setSelectedTicket({ ...selectedTicket, assigned_employee_id: employeeId, employee_name: empName });
        fetchTickets();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div style={{ fontFamily: 'Cairo, sans-serif' }}>
      <h2 style={{ color: '#d4af37', marginBottom: 20 }}>إدارة تذاكر الدعم الفني</h2>

      {selectedTicket ? (
        <div style={{ background: '#111', border: '1px solid #d4af37', borderRadius: 20, padding: 25 }}>
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-[15px] border-b border-[#333] pb-[15px] mb-[15px]">
            <div>
              <div className="flex items-center gap-[10px] flex-wrap mb-1">
                <span style={{
                  padding: '3px 10px', borderRadius: 8, fontSize: 11, fontWeight: 700,
                  background: selectedTicket.priority === 'high' ? 'rgba(239,68,68,0.2)' : 'rgba(212,175,55,0.2)',
                  color: selectedTicket.priority === 'high' ? '#ef4444' : '#d4af37',
                }}>
                  {selectedTicket.priority === 'high' ? 'أولوية قصوى' : selectedTicket.priority === 'medium' ? 'متوسطة' : 'منخفضة'}
                </span>
                <h3 style={{ color: '#fff', margin: 0 }}>{selectedTicket.title}</h3>
              </div>
              <p style={{ color: '#888', fontSize: 13, margin: 0 }}>
                المشترك: {selectedTicket.subscriber_name} | هاتف: {selectedTicket.subscriber_phone || '—'}
              </p>
            </div>
            <button onClick={() => setSelectedTicket(null)} className="btn-gold" style={{ padding: '8px 16px', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 12, flexShrink: 0 }}>
              العودة للتذاكر
            </button>
          </div>

          <p style={{ color: '#ccc', fontSize: 14, background: '#0a0a0a', padding: 15, borderRadius: 10, border: '1px solid #222' }}>
            <strong>شرح المشكلة:</strong><br />
            {selectedTicket.description}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-[15px] mb-[20px]">
            {/* Status Control */}
            <div style={{ background: '#0a0a0a', border: '1px solid #222', padding: 15, borderRadius: 12 }}>
              <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 6 }}>حالة التذكرة</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {['open', 'in_progress', 'resolved', 'closed'].map(s => {
                  const labels: Record<string, string> = { open: 'مفتوحة', in_progress: 'قيد المعالجة', resolved: 'محلولة', closed: 'مغلقة' };
                  const colors: Record<string, string> = { open: '#d4af37', in_progress: '#38bdf8', resolved: '#22c55e', closed: '#888' };
                  const active = selectedTicket.status === s;
                  return (
                    <button
                      key={s}
                      onClick={() => handleUpdateStatus(s)}
                      style={{
                        width: '100%', padding: '8px 4px', fontSize: 12, cursor: 'pointer', borderRadius: 8, fontWeight: 700,
                        border: active ? `1px solid ${colors[s]}` : '1px solid #333',
                        background: active ? `${colors[s]}22` : 'transparent',
                        color: active ? colors[s] : '#888'
                      }}
                    >
                      {labels[s]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Assignment Control */}
            <div style={{ background: '#0a0a0a', border: '1px solid #222', padding: 15, borderRadius: 12 }}>
              <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 6 }}>تعيين موظف للمتابعة</label>
              <select
                className="input-field"
                value={selectedTicket.assigned_employee_id || ''}
                onChange={e => handleAssignEmployee(e.target.value ? Number(e.target.value) : null)}
                style={{ width: '100%', height: 38, background: '#111', border: '1px solid #222', borderRadius: 8, color: '#fff', padding: '0 8px' }}
              >
                <option value="">غير معين</option>
                {employees.map(e => (
                  <option key={e.id} value={e.id}>{e.full_name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Chat Replies */}
          <h4 style={{ color: '#d4af37', marginBottom: 10 }}>محادثة الردود والحلول</h4>
          <div style={{ background: '#050505', border: '1px solid #222', padding: 15, borderRadius: 15, minHeight: 150, maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 15 }}>
            {loadingReplies ? (
              <p style={{ color: '#666', textAlign: 'center' }}>جاري تحميل المحادثة...</p>
            ) : replies.length === 0 ? (
              <p style={{ color: '#666', textAlign: 'center' }}>لا توجد ردود بعد. ابدأ بكتابة رد للمشترك.</p>
            ) : (
              replies.map(r => {
                const isSubscriber = r.sender_role === 'subscriber';
                return (
                  <div key={r.id} style={{
                    alignSelf: isSubscriber ? 'flex-end' : 'flex-start',
                    background: isSubscriber ? '#222' : 'rgba(212,175,55,0.1)',
                    border: isSubscriber ? '1px solid #444' : '1px solid #d4af37',
                    borderRadius: 10, padding: '8px 12px', maxWidth: '80%'
                  }}>
                    <div style={{ fontSize: 10, color: isSubscriber ? '#38bdf8' : '#d4af37', marginBottom: 2 }}>{r.sender_name} ({isSubscriber ? 'المشترك' : 'فريق الدعم'})</div>
                    <div style={{ color: '#fff', fontSize: 13 }}>{r.message}</div>
                    <div style={{ fontSize: 9, color: '#666', marginTop: 2, textAlign: 'left' }}>
                      {new Date(r.created_at).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleSendReply} className="flex gap-[10px]">
            <input className="input-field" placeholder="اكتب ردك هنا..." value={replyText} onChange={e => setReplyText(e.target.value)} required style={{ flex: 1 }} />
            <button type="submit" className="btn-gold" style={{ padding: '0 25px', borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 700, flexShrink: 0 }}>
              إرسال الرد
            </button>
          </form>
        </div>
      ) : (
        <div style={{ background: '#111', border: '1px solid #222', borderRadius: 20, padding: 20 }}>
          {loading ? (
            <p style={{ color: '#666', textAlign: 'center', padding: 20 }}>جاري تحميل التذاكر...</p>
          ) : tickets.length === 0 ? (
            <p style={{ color: '#666', textAlign: 'center', padding: 40 }}>لا توجد تذاكر دعم فني في النظام.</p>
          ) : (
            <div style={{ overflowX: 'auto', width: '100%' }}>
              <table style={{ width: '100%', minWidth: 800, borderCollapse: 'collapse', color: '#fff', fontSize: 14, direction: 'rtl', textAlign: 'right' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #222', color: '#888' }}>
                    <th style={{ padding: '12px 8px' }}>تاريخ الإنشاء</th>
                    <th style={{ padding: '12px 8px' }}>المشترك</th>
                    <th style={{ padding: '12px 8px' }}>العنوان</th>
                    <th style={{ padding: '12px 8px' }}>الأولوية</th>
                    <th style={{ padding: '12px 8px' }}>المسؤول</th>
                    <th style={{ padding: '12px 8px' }}>الحالة</th>
                    <th style={{ padding: '12px 8px' }}>إجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map(t => {
                    const statusLabels: Record<string, string> = { open: 'مفتوحة', in_progress: 'قيد المعالجة', resolved: 'محلولة', closed: 'مغلقة' };
                    const statusColors: Record<string, string> = { open: '#d4af37', in_progress: '#38bdf8', resolved: '#22c55e', closed: '#888' };
                    return (
                      <tr key={t.id} style={{ borderBottom: '1px solid #1a1a1a' }}>
                        <td style={{ padding: '12px 8px', color: '#888', fontSize: 12 }}>
                          {new Date(t.created_at).toLocaleDateString('ar-SA')}
                        </td>
                        <td style={{ padding: '12px 8px', fontWeight: 600 }}>{t.subscriber_name}</td>
                        <td style={{ padding: '12px 8px', color: '#fff' }}>{t.title}</td>
                        <td style={{ padding: '12px 8px' }}>
                          <span style={{
                            padding: '2px 8px', borderRadius: 8, fontSize: 11, fontWeight: 700,
                            background: t.priority === 'high' ? 'rgba(239,68,68,0.1)' : 'rgba(212,175,55,0.1)',
                            color: t.priority === 'high' ? '#ef4444' : '#d4af37'
                          }}>
                            {t.priority === 'high' ? 'مرتفعة' : t.priority === 'medium' ? 'متوسطة' : 'منخفضة'}
                          </span>
                        </td>
                        <td style={{ padding: '12px 8px', color: '#aaa', fontSize: 13 }}>
                          {t.employee_name || 'غير معين'}
                        </td>
                        <td style={{ padding: '12px 8px' }}>
                          <span style={{
                            padding: '4px 10px', borderRadius: 12, fontSize: 12, fontWeight: 700,
                            background: `${statusColors[t.status]}22`, color: statusColors[t.status]
                          }}>
                            {statusLabels[t.status]}
                          </span>
                        </td>
                        <td style={{ padding: '12px 8px' }}>
                          <button onClick={() => selectTicket(t)} className="btn-gold" style={{ padding: '6px 12px', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 12 }}>
                            عرض وتفاصيل
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
