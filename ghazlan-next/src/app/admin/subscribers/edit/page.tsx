'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

interface Plan {
  id: number;
  name: string;
  price: number;
  speed_limit: string | null;
  mikrotik_profile: string;
}

export default function EditSubscriber() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get('id');

  const [form, setForm] = useState({
    username: '', password: '', fullname: '', phone: '', national_id: '',
    birth_date: '', expiry_date: '', plan_id: '', plan_name: '', price: 0, status: 'active', notes: '',
    connection_type: 'pppoe',
    national_id_front: '',
    national_id_back: '',
  });
  const [plansList, setPlansList] = useState<Plan[]>([]);
  const [msg, setMsg] = useState('');

  const [uploadingFront, setUploadingFront] = useState(false);
  const [uploadingBack, setUploadingBack] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: 'national_id_front' | 'national_id_back') => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (field === 'national_id_front') setUploadingFront(true);
    else setUploadingBack(true);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', 'id');

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        setForm(prev => ({ ...prev, [field]: data.url }));
      } else {
        alert(data.error || 'فشل رفع الملف');
      }
    } catch {
      alert('خطأ في الاتصال بالخادم');
    } finally {
      if (field === 'national_id_front') setUploadingFront(false);
      else setUploadingBack(false);
    }
  };

  useEffect(() => {
    // Fetch plans
    fetch('/api/plans').then(r => r.json()).then(data => {
      setPlansList(data.plans || []);
    }).catch(err => console.error('Fetch plans error:', err));
  }, []);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/subscribers?id=${id}`).then(r => r.json()).then(data => {
      const sub = data.subscribers?.[0];
      if (sub) {
        setForm({
          username: sub.username,
          password: sub.password,
          fullname: sub.fullname,
          phone: sub.phone || '',
          national_id: sub.national_id || '',
          birth_date: sub.birth_date?.split('T')[0] || '',
          expiry_date: sub.expiry_date?.split('T')[0] || '',
          plan_id: sub.plan_id ? sub.plan_id.toString() : '',
          plan_name: sub.plan_name || '',
          price: sub.price || 0,
          status: sub.status,
          notes: sub.notes || '',
          connection_type: sub.connection_type || 'pppoe',
          national_id_front: sub.national_id_front || '',
          national_id_back: sub.national_id_back || '',
        });
      }
    });
  }, [id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;

    const res = await fetch('/api/subscribers', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: parseInt(id), ...form }),
    });
    const data = await res.json();
    setMsg(data.success ? '✅ تم الحفظ بنجاح' : `❌ ${data.error}`);
    setTimeout(() => setMsg(''), 3000);
  };

  return (
    <div style={{ maxWidth: 600, margin: '0 auto' }}>
      <h2 style={{ color: '#d4af37', marginBottom: 20 }}>✏️ تعديل المشترك</h2>

      {msg && (
        <div style={{ padding: 12, marginBottom: 15, borderRadius: 10, background: msg.includes('✅') ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)', color: msg.includes('✅') ? '#22c55e' : '#ef4444', textAlign: 'center', fontWeight: 700 }}>
          {msg}
        </div>
      )}

      <form onSubmit={handleSave} style={{ background: '#111', border: '1px solid #333', borderRadius: 15, padding: 25 }}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 4 }}>نوع الاتصال</label>
            <select className="input-field" value={form.connection_type} onChange={e => setForm({ ...form, connection_type: e.target.value })}>
              <option value="pppoe">PPPoE (منزلي)</option>
              <option value="hotspot">Hotspot (شبكة لاسلكية)</option>
            </select>
          </div>
          <div>
            <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 4 }}>الاسم الكامل</label>
            <input className="input-field" value={form.fullname} onChange={e => setForm({ ...form, fullname: e.target.value })} required />
          </div>
          <div>
            <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 4 }}>اسم المستخدم</label>
            <input className="input-field" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} required disabled />
          </div>
          <div>
            <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 4 }}>كلمة المرور</label>
            <input className="input-field" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
          </div>
          <div>
            <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 4 }}>رقم الهاتف</label>
            <input className="input-field" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 4 }}>الرقم الوطني</label>
            <input className="input-field" value={form.national_id} onChange={e => setForm({ ...form, national_id: e.target.value })} />
          </div>
          <div>
            <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 4 }}>تاريخ الميلاد</label>
            <input className="input-field" type="date" value={form.birth_date} onChange={e => setForm({ ...form, birth_date: e.target.value })} />
          </div>

          <div className="col-span-1 sm:col-span-2 grid grid-cols-2 gap-3" style={{ background: '#0a0a0a', border: '1px solid #222', borderRadius: 10, padding: 12, marginBottom: 5 }}>
            <div>
              <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>صورة الهوية (الوجه الأول)</label>
              <input type="file" accept="image/*" onChange={e => handleFileUpload(e, 'national_id_front')} style={{ display: 'none' }} id="id_front_input" />
              <label htmlFor="id_front_input" style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', height: 40, border: '1px dashed #d4af37',
                borderRadius: 8, cursor: 'pointer', background: '#151515', color: '#d4af37', fontSize: 12, gap: 6, fontWeight: 'bold'
              }}>
                <i className="fas fa-upload" />
                {uploadingFront ? 'جاري الرفع...' : (form.national_id_front ? '✓ تم رفع الوجه الأول' : 'رفع الوجه الأول')}
              </label>
              {form.national_id_front && (
                <div style={{ marginTop: 6, position: 'relative' }}>
                  <img src={form.national_id_front} alt="Front ID" style={{ width: '100%', maxHeight: 90, objectFit: 'contain', borderRadius: 6, border: '1px solid #333' }} />
                  <button type="button" onClick={() => setForm(prev => ({ ...prev, national_id_front: '' }))} style={{ position: 'absolute', top: 2, left: 2, background: 'rgba(239,68,68,0.8)', border: 'none', color: '#fff', borderRadius: '50%', width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 10 }}>×</button>
                </div>
              )}
            </div>
            <div>
              <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>صورة الهوية (الوجه الثاني)</label>
              <input type="file" accept="image/*" onChange={e => handleFileUpload(e, 'national_id_back')} style={{ display: 'none' }} id="id_back_input" />
              <label htmlFor="id_back_input" style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', height: 40, border: '1px dashed #d4af37',
                borderRadius: 8, cursor: 'pointer', background: '#151515', color: '#d4af37', fontSize: 12, gap: 6, fontWeight: 'bold'
              }}>
                <i className="fas fa-upload" />
                {uploadingBack ? 'جاري الرفع...' : (form.national_id_back ? '✓ تم رفع الوجه الثاني' : 'رفع الوجه الثاني')}
              </label>
              {form.national_id_back && (
                <div style={{ marginTop: 6, position: 'relative' }}>
                  <img src={form.national_id_back} alt="Back ID" style={{ width: '100%', maxHeight: 90, objectFit: 'contain', borderRadius: 6, border: '1px solid #333' }} />
                  <button type="button" onClick={() => setForm(prev => ({ ...prev, national_id_back: '' }))} style={{ position: 'absolute', top: 2, left: 2, background: 'rgba(239,68,68,0.8)', border: 'none', color: '#fff', borderRadius: '50%', width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 10 }}>×</button>
                </div>
              )}
            </div>
          </div>
          <div>
            <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 4 }}>تاريخ الانتهاء</label>
            <input className="input-field" type="date" value={form.expiry_date} onChange={e => setForm({ ...form, expiry_date: e.target.value })} required />
          </div>
          <div>
            <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 4 }}>الباقة</label>
            <select className="input-field" value={form.plan_id} onChange={e => {
              const planId = e.target.value;
              const plan = plansList.find(p => p.id.toString() === planId);
              setForm({ ...form, plan_id: planId, plan_name: plan ? plan.name : '', price: plan ? Number(plan.price) : form.price });
            }}>
              {plansList.map(plan => (
                <option key={plan.id} value={plan.id}>{plan.name} ({plan.price.toLocaleString('ar-SA')} ل.س)</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 4 }}>السعر</label>
            <input className="input-field" type="number" value={form.price} onChange={e => setForm({ ...form, price: parseInt(e.target.value) || 0 })} required />
          </div>
          <div>
            <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 4 }}>الحالة</label>
            <select className="input-field" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
              <option value="active">🟢 نشط</option>
              <option value="expired">🔴 منتهي</option>
            </select>
          </div>
          <div className="col-span-1 sm:col-span-2">
            <label style={{ color: '#888', fontSize: 13, display: 'block', marginBottom: 4 }}>ملاحظات</label>
            <textarea className="input-field" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} style={{ width: '100%', minHeight: 60, resize: 'vertical', fontFamily: 'inherit' }} />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
          <button type="submit" className="btn-gold" style={{ flex: 1, padding: 12, border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700 }}>
            <i className="fas fa-save" /> حفظ التعديلات
          </button>
          {id && (
            <Link href={`/admin/subscribers/${id}/contract`} style={{ padding: '12px 20px', background: '#1e3a8a', color: '#60a5fa', borderRadius: 10, textDecoration: 'none', fontWeight: 700, fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <i className="fas fa-print" /> طباعة العقد
            </Link>
          )}
          <button type="button" onClick={() => router.back()} style={{ padding: '12px 20px', background: '#222', color: '#aaa', border: 'none', borderRadius: 10, cursor: 'pointer' }}>
            إلغاء
          </button>
        </div>
      </form>
    </div>
  );
}
