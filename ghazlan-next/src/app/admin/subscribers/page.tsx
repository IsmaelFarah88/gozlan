'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Subscriber {
  id: number;
  username: string;
  fullname: string;
  phone: string;
  national_id: string;
  expiry_date: string;
  plan_name: string;
  price: number;
  status: string;
  remaining_debt: number;
  notes: string;
  is_run_net?: number;
}

const PLAN_PRICE_MAP: Record<string, string> = {
  '2M': 'plan_2m_price',
  '4M': 'plan_4m_price',
  '6M': 'plan_6m_price',
  '8M': 'plan_8m_price',
  '16M': 'plan_16m_price',
  '24M': 'plan_24m_price',
};

interface Plan {
  id: number;
  name: string;
  price: number;
  speed_limit: string | null;
  mikrotik_profile: string;
}

export default function AdminSubscribers() {
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [search, setSearch] = useState('');
  const [filterRunNet, setFilterRunNet] = useState('');
  const [filterServer, setFilterServer] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [plansList, setPlansList] = useState<Plan[]>([]);
  const [allServers, setAllServers] = useState<any[]>([]);
  const [serverList, setServerList] = useState<any[]>([]);
  
  const getDefaultExpiryDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  };

  const [form, setForm] = useState({
    username: '',
    password: '',
    fullname: '',
    phone: '',
    national_id: '',
    birth_date: '',
    expiry_date: getDefaultExpiryDate(),
    plan_id: '',
    price: 0,
    notes: '',
    server_id: '',
    connection_type: 'pppoe',
    is_run_net: 0,
    national_id_front: '',
    national_id_back: '',
  });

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

  const fetchSubscribers = async (q = search, runNet = filterRunNet, serverId = filterServer) => {
    let url = `/api/subscribers?search=${encodeURIComponent(q)}`;
    if (runNet !== '') url += `&is_run_net=${runNet}`;
    if (serverId !== '') url += `&server_id=${serverId}`;
    const res = await fetch(url);
    const data = await res.json();
    setSubscribers(data.subscribers || []);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSubscribers(search, filterRunNet, filterServer);
    }, 200);
    return () => clearTimeout(timer);
  }, [search, filterRunNet, filterServer]);

  useEffect(() => {
    // Fetch dynamic plans
    fetch('/api/plans').then(r => r.json()).then(data => {
      const plans = data.plans || [];
      setPlansList(plans);
      if (plans.length > 0) {
        // Set default plan to the first active plan
        setForm(prev => ({
          ...prev,
          plan_id: plans[0].id.toString(),
          price: Number(plans[0].price),
        }));
      }
    }).catch(err => console.error('Fetch plans error:', err));

    // Fetch Mikrotik servers
    fetch('/api/mikrotik/servers').then(r => r.json()).then(data => {
      const servers = data.servers || [];
      setAllServers(servers);
      // Default to PPPoE servers
      setServerList(servers.filter((s: any) => s.type === 'both' || s.type === 'pppoe') || []);
    }).catch(() => {});
  }, []);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  // Update server list when connection type changes
  const handleConnectionTypeChange = (type: string) => {
    setForm(prev => {
      const filtered = allServers.filter((s: any) => {
        if (type === 'pppoe') return s.type === 'both' || s.type === 'pppoe';
        if (type === 'hotspot') return s.type === 'both' || s.type === 'hotspot';
        return false;
      });
      setServerList(filtered);
      return {
        ...prev,
        connection_type: type,
        server_id: '', // Reset selected server to default
      };
    });
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/subscribers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (data.success) {
      setShowAdd(false);
      fetchSubscribers();
      const msg = data.sync?.length > 0
        ? '✅ تمت الإضافة' + data.sync.map((s: any) => s.success ? `\n✔ ${s.server_name}` : `\n✘ ${s.server_name}: ${s.error}`).join('')
        : '✅ تمت الإضافة (بدون مزامنة)';
      alert(msg);
      // Reset form
      setForm({
        username: '',
        password: '',
        fullname: '',
        phone: '',
        national_id: '',
        birth_date: '',
        expiry_date: getDefaultExpiryDate(),
        plan_id: plansList.length > 0 ? plansList[0].id.toString() : '',
        price: plansList.length > 0 ? Number(plansList[0].price) : 0,
        notes: '',
        server_id: '',
        connection_type: 'pppoe',
        is_run_net: 0,
        national_id_front: '',
        national_id_back: '',
      });
      // Reset server filter
      setServerList(allServers.filter((s: any) => s.type === 'both' || s.type === 'pppoe') || []);
    } else {
      alert(data.error);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('هل أنت متأكد من حذف هذا المشترك؟')) return;
    await fetch(`/api/subscribers?id=${id}`, { method: 'DELETE' });
    fetchSubscribers();
  };

  const handleRenew = async (id: number) => {
    const res = await fetch('/api/bills', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscriber_id: id, amount: form.price, notes: 'تجديد يدوي' }),
    });
    const data = await res.json();
    if (data.success) {
      alert('تم إنشاء فاتورة التجديد');
    } else {
      alert(data.error);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 15, marginBottom: 25 }}>
        {/* Search & Main Action */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="🔍 ابحث بالاسم، اليوزر، أو الهاتف..."
            value={search}
            onChange={handleSearch}
            style={{
              flex: 1, minWidth: '250px', padding: '12px 20px', background: '#151515', border: '2px solid #222',
              borderRadius: 30, color: '#d4af37', fontSize: 16, textAlign: 'center', outline: 'none',
            }}
          />
          <button
            onClick={() => setShowAdd(!showAdd)}
            className="btn-gold"
            style={{ padding: '12px 25px', border: 'none', borderRadius: 30, cursor: 'pointer', fontWeight: 700 }}
          >
            <i className="fas fa-plus" /> إضافة مشترك
          </button>
        </div>

        {/* Filters and Print Action */}
        <div style={{ display: 'flex', gap: 15, flexWrap: 'wrap', alignItems: 'center', background: '#0a0a0a', padding: 15, borderRadius: 15, border: '1px solid #222' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ color: '#888', fontSize: 13 }}>🌐 نوع الشبكة:</span>
            <select
              value={filterRunNet}
              onChange={e => setFilterRunNet(e.target.value)}
              style={{
                background: '#151515', border: '1px solid #333', color: '#fff', padding: '8px 12px', borderRadius: 10, outline: 'none', fontSize: 13
              }}
            >
              <option value="">الكل (رن نت + مايكروتك)</option>
              <option value="1">رن نت فقط</option>
              <option value="0">مايكروتك فقط</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ color: '#888', fontSize: 13 }}>📶 السيرفر:</span>
            <select
              value={filterServer}
              onChange={e => setFilterServer(e.target.value)}
              style={{
                background: '#151515', border: '1px solid #333', color: '#fff', padding: '8px 12px', borderRadius: 10, outline: 'none', fontSize: 13
              }}
            >
              <option value="">كل السيرفرات</option>
              {allServers.map((s: any) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          <div style={{ marginRight: 'auto' }}>
            <a
              href={`/admin/subscribers/print?search=${encodeURIComponent(search)}&is_run_net=${filterRunNet}&server_id=${filterServer}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gold"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none',
                padding: '8px 20px', borderRadius: 20, fontSize: 13, fontWeight: 'bold'
              }}
            >
              <i className="fas fa-print" /> طباعة العقود المفلترة (عقد لكل صفحة)
            </a>
          </div>
        </div>
      </div>

      {showAdd && (
        <div style={{ background: 'linear-gradient(165deg, #1a1a1a, #0a0a0a)', border: '1px solid #d4af37', borderRadius: 20, padding: 25, marginBottom: 20 }}>
          <h3 style={{ color: '#d4af37', marginBottom: 20, fontSize: 22 }}>
            <i className="fas fa-user-plus" /> إضافة مشترك جديد
          </h3>
          <form onSubmit={handleAdd}>
            {/* Personal Data */}
            <div style={{ background: '#111', borderRadius: 15, padding: 20, marginBottom: 15, border: '1px solid #252525' }}>
              <h4 style={{ color: '#d4af37', marginBottom: 15, fontSize: 16 }}>
                <i className="fas fa-id-card" /> بيانات شخصية
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                <div>
                  <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>الاسم الكامل</label>
                  <input className="input-field" placeholder="الاسم الكامل" value={form.fullname} onChange={e => setForm({ ...form, fullname: e.target.value })} required />
                </div>
                <div>
                  <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>الرقم الوطني</label>
                  <input className="input-field" placeholder="الرقم الوطني" value={form.national_id} onChange={e => setForm({ ...form, national_id: e.target.value })} />
                </div>
                <div>
                  <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>تاريخ الميلاد</label>
                  <input className="input-field" type="date" value={form.birth_date} onChange={e => setForm({ ...form, birth_date: e.target.value })} />
                </div>

                <div style={{ gridColumn: 'span 1 md:span 3', display: 'flex', gap: 15, marginTop: 10, width: '100%', flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>صورة الهوية (الوجه الأول)</label>
                    <input type="file" accept="image/*" onChange={e => handleFileUpload(e, 'national_id_front')} style={{ display: 'none' }} id="id_front_input" />
                    <label htmlFor="id_front_input" style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center', height: 42, border: '1px dashed #d4af37',
                      borderRadius: 10, cursor: 'pointer', background: '#181818', color: '#d4af37', fontSize: 12, gap: 8, fontWeight: 'bold'
                    }}>
                      <i className="fas fa-upload" />
                      {uploadingFront ? 'جاري الرفع...' : (form.national_id_front ? '✓ تم رفع الوجه الأول' : 'رفع الوجه الأول')}
                    </label>
                    {form.national_id_front && (
                      <div style={{ marginTop: 8, position: 'relative' }}>
                        <img src={form.national_id_front} alt="Front ID" style={{ width: '100%', maxHeight: 100, objectFit: 'contain', borderRadius: 8, border: '1px solid #333' }} />
                        <button type="button" onClick={() => setForm(prev => ({ ...prev, national_id_front: '' }))} style={{ position: 'absolute', top: 4, left: 4, background: 'rgba(239,68,68,0.8)', border: 'none', color: '#fff', borderRadius: '50%', width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 10 }}>×</button>
                      </div>
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>صورة الهوية (الوجه الثاني)</label>
                    <input type="file" accept="image/*" onChange={e => handleFileUpload(e, 'national_id_back')} style={{ display: 'none' }} id="id_back_input" />
                    <label htmlFor="id_back_input" style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center', height: 42, border: '1px dashed #d4af37',
                      borderRadius: 10, cursor: 'pointer', background: '#181818', color: '#d4af37', fontSize: 12, gap: 8, fontWeight: 'bold'
                    }}>
                      <i className="fas fa-upload" />
                      {uploadingBack ? 'جاري الرفع...' : (form.national_id_back ? '✓ تم رفع الوجه الثاني' : 'رفع الوجه الثاني')}
                    </label>
                    {form.national_id_back && (
                      <div style={{ marginTop: 8, position: 'relative' }}>
                        <img src={form.national_id_back} alt="Back ID" style={{ width: '100%', maxHeight: 100, objectFit: 'contain', borderRadius: 8, border: '1px solid #333' }} />
                        <button type="button" onClick={() => setForm(prev => ({ ...prev, national_id_back: '' }))} style={{ position: 'absolute', top: 4, left: 4, background: 'rgba(239,68,68,0.8)', border: 'none', color: '#fff', borderRadius: '50%', width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 10 }}>×</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Server Data */}
            <div style={{ background: '#111', borderRadius: 15, padding: 20, marginBottom: 15, border: '1px solid #252525' }}>
              <h4 style={{ color: '#d4af37', marginBottom: 15, fontSize: 16 }}>
                <i className="fas fa-server" /> بيانات الاتصال والمخدم
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                <div>
                  <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>نوع الاتصال</label>
                  <select className="input-field" value={form.connection_type} onChange={e => handleConnectionTypeChange(e.target.value)}>
                    <option value="pppoe">PPPoE (منزلي)</option>
                    <option value="hotspot">Hotspot (شبكة لاسلكية)</option>
                  </select>
                </div>
                <div>
                  <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>اسم المستخدم</label>
                  <input className="input-field" placeholder="username" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} required />
                </div>
                <div>
                  <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>كلمة المرور</label>
                  <input className="input-field" placeholder="••••••" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
                </div>
                <div>
                  <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>الباقة</label>
                  <select className="input-field" value={form.plan_id} onChange={e => {
                    const planId = e.target.value;
                    const plan = plansList.find(p => p.id.toString() === planId);
                    setForm({ ...form, plan_id: planId, price: plan ? Number(plan.price) : form.price });
                  }}>
                    {plansList.map(plan => (
                      <option key={plan.id} value={plan.id}>{plan.name} ({plan.price.toLocaleString('ar-SA')} ل.س)</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>السعر (ل.س)</label>
                  <input className="input-field" type="number" placeholder="30000" value={form.price} onChange={e => setForm({ ...form, price: parseInt(e.target.value) || 0 })} required />
                </div>
                <div>
                  <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>السيرفر</label>
                  <select
                    className="input-field"
                    value={form.server_id}
                    onChange={e => setForm({ ...form, server_id: e.target.value })}
                    disabled={form.is_run_net === 1}
                  >
                    <option value="">{form.is_run_net === 1 ? 'بدون سيرفر (رن نت)' : (form.connection_type === 'pppoe' ? 'جميع سيرفرات PPPoE' : 'جميع سيرفرات Hotspot')}</option>
                    {form.is_run_net !== 1 && serverList.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 15 }}>
                <input
                  type="checkbox"
                  id="is_run_net"
                  checked={form.is_run_net === 1}
                  onChange={e => setForm(prev => ({ ...prev, is_run_net: e.target.checked ? 1 : 0 }))}
                  style={{ width: 18, height: 18, cursor: 'pointer' }}
                />
                <label htmlFor="is_run_net" style={{ color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                  مشترك رن نت (مزود خارجي - بدون سيرفر ميكروتك)
                </label>
              </div>
            </div>

            {/* Contact & Expiry */}
            <div style={{ background: '#111', borderRadius: 15, padding: 20, marginBottom: 15, border: '1px solid #252525' }}>
              <h4 style={{ color: '#d4af37', marginBottom: 15, fontSize: 16 }}>
                <i className="fas fa-phone" /> معلومات الاتصال والانتهاء
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                <div>
                  <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>رقم الهاتف</label>
                  <input className="input-field" placeholder="09xxxxxxxx" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div>
                  <label style={{ color: '#888', fontSize: 12, display: 'block', marginBottom: 4 }}>تاريخ الانتهاء</label>
                  <input className="input-field" type="date" value={form.expiry_date} onChange={e => setForm({ ...form, expiry_date: e.target.value })} required />
                </div>
              </div>
            </div>

            {/* Notes */}
            <div style={{ background: '#111', borderRadius: 15, padding: 20, marginBottom: 15, border: '1px solid #252525' }}>
              <h4 style={{ color: '#d4af37', marginBottom: 15, fontSize: 16 }}>
                <i className="fas fa-sticky-note" /> ملاحظات
              </h4>
              <textarea
                className="input-field"
                placeholder="ملاحظات إضافية..."
                value={form.notes}
                onChange={e => setForm({ ...form, notes: e.target.value })}
                style={{ width: '100%', minHeight: 80, resize: 'vertical', fontFamily: 'inherit' }}
              />
            </div>

            <button type="submit" className="btn-gold" style={{ width: '100%', padding: 14, border: 'none', borderRadius: 12, cursor: 'pointer', fontWeight: 700, fontSize: 16 }}>
              <i className="fas fa-save" /> حفظ المشترك
            </button>
          </form>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
        {subscribers.map((sub) => {
          const daysLeft = Math.floor((new Date(sub.expiry_date).getTime() - Date.now()) / 86400000);
          const statusColor = daysLeft < 0 ? '#ef4444' : daysLeft <= 3 ? '#d4af37' : '#22c55e';

          return (
            <div key={sub.id} style={{
              background: 'linear-gradient(165deg, #1a1a1a, #0a0a0a)',
              borderRadius: 25, border: '1px solid #252525',
              overflow: 'hidden', transition: '0.4s',
            }}>
              <div style={{ height: 6, background: statusColor, boxShadow: `0 2px 10px ${statusColor}` }} />
              <div style={{ padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 20, fontWeight: 900, color: '#fff' }}>{sub.fullname}</span>
                    {sub.is_run_net === 1 && (
                      <span style={{
                        fontSize: 10,
                        fontWeight: 900,
                        background: 'linear-gradient(135deg, #d4af37 0%, #aa7c11 100%)',
                        color: '#000',
                        padding: '2px 8px',
                        borderRadius: 6,
                        boxShadow: '0 2px 5px rgba(212,175,55,0.3)'
                      }}>
                        رن نت
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: 11, padding: '3px 10px', borderRadius: 10, background: sub.status === 'active' ? '#22c55e' : '#ef4444', color: '#fff' }}>
                    {sub.status === 'active' ? 'نشط' : 'منتهي'}
                  </span>
                </div>
                <div style={{ marginTop: 10 }}>
                  {[
                    ['👤', 'اسم المستخدم', sub.username],
                    ['📅', 'تاريخ الانتهاء', sub.expiry_date],
                    ['📶', 'الباقة', sub.plan_name],
                    ['💰', 'السعر', `${sub.price?.toLocaleString('ar-SA')} ل.س`],
                    ['📱', 'الهاتف', sub.phone],
                  ].map(([icon, label, value], i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #222', fontSize: 13 }}>
                      <span style={{ color: '#888' }}>{icon} {label}</span>
                      <span style={{ color: '#fff', fontWeight: 700 }}>{value}</span>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 15 }}>
                  <Link href={`/admin/subscribers/${sub.id}`} style={{
                    flex: 1, padding: 10, background: '#222', color: '#d4af37', border: '1px solid #d4af37',
                    borderRadius: 12, textDecoration: 'none', textAlign: 'center', fontWeight: 700, fontSize: 13,
                  }}>
                    <i className="fas fa-eye" /> عرض
                  </Link>
                  <Link href={`/admin/subscribers/edit?id=${sub.id}`} style={{
                    flex: 1, padding: 10, background: '#d4af37', color: '#000', border: 'none',
                    borderRadius: 12, textDecoration: 'none', textAlign: 'center', fontWeight: 700, fontSize: 13,
                  }}>
                    <i className="fas fa-edit" /> تعديل
                  </Link>
                  <button onClick={() => handleDelete(sub.id)} style={{ padding: '10px 15px', background: '#2d0a0a', color: '#ef4444', border: 'none', borderRadius: 12, cursor: 'pointer' }}>
                    <i className="fas fa-trash" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
