'use client';

import { useEffect, useState } from 'react';

interface Bill {
  id: number;
  subscriber_id: number;
  amount: number;
  amount_paid: number;
  status: string;
  paid_at: string;
  paid_by: number | null;
  paid_from: string;
  subscriber_name: string;
  subscriber_username: string;
  payer_name: string;
  created_at?: string;
  notes?: string;
}

export default function AdminBills() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [filter, setFilter] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);

  // Edit modal state
  const [editingBill, setEditingBill] = useState<Bill | null>(null);
  const [editForm, setEditForm] = useState({
    amount: 0,
    amount_paid: 0,
    status: 'pending',
    paid_from: 'cash',
    notes: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchSession = async () => {
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      if (data.user && data.user.role === 'admin') {
        setIsAdmin(true);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchBills = async (status = '') => {
    const url = status ? `/api/bills?status=${status}` : '/api/bills';
    const res = await fetch(url);
    const data = await res.json();
    setBills(data.bills || []);
  };

  useEffect(() => {
    fetchSession();
    fetchBills();
  }, []);

  const handleFilter = (status: string) => {
    setFilter(status);
    fetchBills(status);
  };

  const handleOpenEdit = (bill: Bill) => {
    setEditingBill(bill);
    setEditForm({
      amount: bill.amount,
      amount_paid: bill.amount_paid,
      status: bill.status,
      paid_from: bill.paid_from || 'cash',
      notes: bill.notes || '',
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBill) return;

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/bills', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingBill.id,
          ...editForm,
        }),
      });

      if (res.ok) {
        alert('تم تعديل الفاتورة بنجاح');
        setEditingBill(null);
        fetchBills(filter);
      } else {
        const err = await res.json();
        alert(`فشل التعديل: ${err.error || 'خطأ غير معروف'}`);
      }
    } catch {
      alert('خطأ في الاتصال بالخادم');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
        {[
          { value: '', label: 'الكل' },
          { value: 'pending', label: 'معلق' },
          { value: 'paid', label: 'مدفوع' },
          { value: 'cancelled', label: 'ملغي' },
        ].map(btn => (
          <button
            key={btn.value}
            onClick={() => handleFilter(btn.value)}
            style={{
              padding: '8px 20px',
              background: filter === btn.value ? '#d4af37' : '#222',
              color: filter === btn.value ? '#000' : '#aaa',
              border: 'none',
              borderRadius: 20,
              cursor: 'pointer',
              fontWeight: filter === btn.value ? 900 : 600,
            }}
          >
            {btn.label}
          </button>
        ))}
      </div>

      <div style={{ background: '#111', borderRadius: 15, border: '1px solid #333', overflowX: 'auto' }}>
        <table className="data-table" style={{ fontSize: 13 }}>
          <thead>
            <tr>
              <th>#</th>
              <th>المشترك</th>
              <th>المبلغ</th>
              <th>المدفوع</th>
              <th>الحالة</th>
              <th>طريقة الدفع</th>
              <th>الدافع</th>
              <th>التاريخ</th>
              {isAdmin && <th>العمليات</th>}
            </tr>
          </thead>
          <tbody>
            {bills.map((bill, i) => (
              <tr key={bill.id}>
                <td style={{ color: '#666' }}>{bill.id}</td>
                <td>
                  <div style={{ color: '#d4af37', fontWeight: 700 }}>{bill.subscriber_name || bill.subscriber_username}</div>
                </td>
                <td style={{ color: '#fff', fontWeight: 700 }}>{bill.amount.toLocaleString('ar-SA')}</td>
                <td style={{ color: '#22c55e' }}>{bill.amount_paid.toLocaleString('ar-SA')}</td>
                <td>
                  <span style={{
                    padding: '3px 12px', borderRadius: 10, fontSize: 11,
                    background: bill.status === 'paid' ? 'rgba(34,197,94,0.2)' : bill.status === 'pending' ? 'rgba(245,158,11,0.2)' : 'rgba(107,114,128,0.2)',
                    color: bill.status === 'paid' ? '#22c55e' : bill.status === 'pending' ? '#f59e0b' : '#6b7280',
                  }}>
                    {bill.status === 'paid' ? 'مدفوع' : bill.status === 'pending' ? 'معلق' : 'ملغي'}
                  </span>
                </td>
                <td style={{ color: '#888' }}>
                  {bill.paid_from === 'wallet' ? 'محفظة' : bill.paid_from === 'debt' ? 'دين' : 'كاش'}
                </td>
                <td style={{ color: '#888' }}>{bill.payer_name || '—'}</td>
                <td style={{ color: '#666', fontSize: 11 }}>
                  {bill.paid_at ? new Date(bill.paid_at).toLocaleDateString('ar-SA') : new Date(bill.created_at || '').toLocaleDateString('ar-SA')}
                </td>
                {isAdmin && (
                  <td>
                    <button
                      onClick={() => handleOpenEdit(bill)}
                      style={{
                        background: 'rgba(212, 175, 55, 0.1)',
                        border: '1px solid #d4af37',
                        color: '#d4af37',
                        borderRadius: 8,
                        padding: '4px 10px',
                        cursor: 'pointer',
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      <i className="fas fa-edit" style={{ marginLeft: 4 }} /> تعديل
                    </button>
                  </td>
                )}
              </tr>
            ))}
            {bills.length === 0 && (
              <tr>
                <td colSpan={isAdmin ? 9 : 8} style={{ textAlign: 'center', color: '#666', padding: 40 }}>لا توجد فواتير</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Edit Bill Modal */}
      {editingBill && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.85)', display: 'flex', justifyContent: 'center', alignItems: 'center',
          zIndex: 1000, padding: 20
        }}>
          <div style={{
            background: '#111', border: '1px solid #d4af37', borderRadius: 20,
            width: '100%', maxWidth: 500, padding: 25, boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
          }}>
            <h3 style={{ color: '#d4af37', marginTop: 0, marginBottom: 20, fontSize: 18, fontWeight: 900 }}>
              تعديل تفاصيل الفاتورة #{editingBill.id}
            </h3>
            <form onSubmit={handleSaveEdit} style={{ display: 'grid', gap: 15 }}>
              <div>
                <label style={{ display: 'block', color: '#888', fontSize: 12, marginBottom: 5 }}>المبلغ الإجمالي للفاتورة (ل.س)</label>
                <input
                  type="number"
                  required
                  className="input-field"
                  value={editForm.amount}
                  onChange={e => setEditForm({ ...editForm, amount: Number(e.target.value) })}
                  style={{ width: '100%', height: 45, background: '#1a1a1a', border: '1px solid #333', borderRadius: 10, color: '#fff', padding: '0 12px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', color: '#888', fontSize: 12, marginBottom: 5 }}>المبلغ المدفوع فعلياً (ل.س)</label>
                <input
                  type="number"
                  required
                  className="input-field"
                  value={editForm.amount_paid}
                  onChange={e => setEditForm({ ...editForm, amount_paid: Number(e.target.value) })}
                  style={{ width: '100%', height: 45, background: '#1a1a1a', border: '1px solid #333', borderRadius: 10, color: '#fff', padding: '0 12px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', color: '#888', fontSize: 12, marginBottom: 5 }}>حالة الدفع</label>
                  <select
                    className="input-field"
                    value={editForm.status}
                    onChange={e => setEditForm({ ...editForm, status: e.target.value })}
                    style={{ width: '100%', height: 45, background: '#1a1a1a', border: '1px solid #333', borderRadius: 10, color: '#fff', padding: '0 8px' }}
                  >
                    <option value="pending">معلق</option>
                    <option value="paid">مدفوع</option>
                    <option value="cancelled">ملغي</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', color: '#888', fontSize: 12, marginBottom: 5 }}>طريقة الدفع</label>
                  <select
                    className="input-field"
                    value={editForm.paid_from}
                    onChange={e => setEditForm({ ...editForm, paid_from: e.target.value })}
                    style={{ width: '100%', height: 45, background: '#1a1a1a', border: '1px solid #333', borderRadius: 10, color: '#fff', padding: '0 8px' }}
                  >
                    <option value="cash">نقداً (كاش)</option>
                    <option value="wallet">المحفظة الإلكترونية</option>
                    <option value="debt">دين (شحن على الحساب)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', color: '#888', fontSize: 12, marginBottom: 5 }}>ملاحظات الفاتورة</label>
                <textarea
                  className="input-field"
                  value={editForm.notes}
                  onChange={e => setEditForm({ ...editForm, notes: e.target.value })}
                  style={{ width: '100%', minHeight: 80, background: '#1a1a1a', border: '1px solid #333', borderRadius: 10, color: '#fff', padding: '10px 12px', resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-gold"
                  style={{ flex: 1, height: 45, borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 900 }}
                >
                  {isSubmitting ? 'جاري الحفظ...' : 'حفظ التعديلات'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingBill(null)}
                  style={{ flex: 1, height: 45, background: '#222', border: 'none', borderRadius: 10, color: '#aaa', cursor: 'pointer', fontWeight: 700 }}
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
