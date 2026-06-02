'use client';

import { useEffect, useState, useRef } from 'react';

interface Conversation {
  id: number;
  title: string;
  last_message: string;
  last_message_at: string;
  unread_count: number;
}

interface Message {
  id: number;
  conversation_id: number;
  sender_id: number;
  message: string;
  file_url: string | null;
  is_read: boolean;
  created_at: string;
  sender_name: string;
  sender_role: string;
}

interface User {
  id: number;
  username: string;
  full_name: string;
  role: string;
}

interface ChatInterfaceProps {
  role: 'admin' | 'agent' | 'employee' | 'subscriber';
  newConvTitle?: string;
}

function timeAgo(dateStr: string): string {
  const now = Date.now();
  const d = new Date(dateStr).getTime();
  const diff = now - d;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'الآن';
  if (mins < 60) return `منذ ${mins} د`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `منذ ${hours} س`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `منذ ${days} ي`;
  return new Date(dateStr).toLocaleDateString('ar-SA');
}

function isImageFile(url: string): boolean {
  return /\.(jpg|jpeg|png|gif|webp)$/i.test(url);
}

export default function ChatInterface({ role, newConvTitle }: ChatInterfaceProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedConv, setSelectedConv] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [showNewConv, setShowNewConv] = useState(false);
  const [convTitle, setConvTitle] = useState('');
  const [selectedParticipants, setSelectedParticipants] = useState<number[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [uploading, setUploading] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const rolePaths: Record<string, string> = {
    admin: '/admin/chat',
    employee: '/employee/chat',
    agent: '/agent/chat',
    subscriber: '/subscriber/chat',
  };

  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(data => setCurrentUser(data.user));
    fetchConversations();
    if (role === 'admin') fetchUsers();
    const params = new URLSearchParams(window.location.search);
    const convId = params.get('conv');
    if (convId) selectConversation(Number(convId));
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!selectedConv) return;
    const interval = setInterval(() => fetchMessages(selectedConv), 3000);
    return () => clearInterval(interval);
  }, [selectedConv]);

  const fetchConversations = async () => {
    const res = await fetch('/api/conversations');
    const data = await res.json();
    setConversations(data.conversations || []);
  };

  const fetchUsers = async () => {
    const res = await fetch('/api/users');
    const data = await res.json();
    setUsers(data.users || []);
  };

  const fetchMessages = async (convId: number) => {
    const res = await fetch(`/api/messages?conversation_id=${convId}`);
    const data = await res.json();
    setMessages(data.messages || []);
  };

  const selectConversation = (convId: number) => {
    setSelectedConv(convId);
    fetchMessages(convId);
    if (window.innerWidth < 768) setShowSidebar(false);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!newMessage.trim() && !fileInputRef.current?.files?.length) || !selectedConv) return;
    let fileUrl = '';
    const file = fileInputRef.current?.files?.[0];
    if (file) {
      setUploading(true);
      const fd = new FormData();
      fd.append('file', file);
      const uploadRes = await fetch('/api/upload', { method: 'POST', body: fd });
      const uploadData = await uploadRes.json();
      if (uploadData.success) fileUrl = uploadData.url;
      setUploading(false);
    }
    const res = await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        conversation_id: selectedConv,
        message: newMessage,
        file_url: fileUrl || undefined,
      }),
    });
    if (res.ok) {
      setNewMessage('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      fetchMessages(selectedConv);
      fetchConversations();
    }
  };

  const handleDeleteConversation = async () => {
    if (!selectedConv || !confirm('حذف المحادثة؟')) return;
    const res = await fetch(`/api/conversations/${selectedConv}`, { method: 'DELETE' });
    if (res.ok) {
      setSelectedConv(null);
      setMessages([]);
      fetchConversations();
    }
  };

  const createConversation = async (e: React.FormEvent) => {
    e.preventDefault();
    let participantIds = selectedParticipants;
    let title = convTitle;

    if (role !== 'admin') {
      const adminRes = await fetch('/api/users?role=admin');
      const adminData = await adminRes.json();
      const admin = (adminData.users || [])[0];
      if (!admin) { alert('لا يوجد مدير متاح'); return; }
      participantIds = [admin.id];
      title = newConvTitle
        ? `${newConvTitle} ${currentUser?.full_name || ''}`
        : `محادثة جديدة`;
    }

    const res = await fetch('/api/conversations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, participant_ids: participantIds }),
    });
    const data = await res.json();
    if (data.success) {
      setShowNewConv(false);
      setConvTitle('');
      setSelectedParticipants([]);
      fetchConversations();
      selectConversation(data.id);
    }
  };

  const toggleParticipant = (id: number) => {
    setSelectedParticipants(prev =>
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  };

  return (
    <div className="flex flex-col md:flex-row gap-5" style={{
      height: 'calc(100vh - 280px)',
      minHeight: 400,
    }}>
      {/* Conversation sidebar */}
      {showSidebar && (
        <div 
          className={`${selectedConv && !showSidebar ? 'hidden md:flex' : 'flex'} w-full md:w-[280px] lg:w-[300px] flex-col shrink-0`}
          style={{
            background: '#111',
            borderRadius: 15,
            border: '1px solid #333',
          }}
        >
          <div style={{
            padding: 15,
            borderBottom: '1px solid #222',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <h3 style={{ color: '#d4af37', margin: 0, fontSize: 16 }}>المحادثات</h3>
            <button
              onClick={() => role === 'admin' ? setShowNewConv(true) : createConversation({ preventDefault: () => {} } as any)}
              className="btn-gold"
              style={{ padding: '6px 12px', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 700, fontSize: 12 }}
              title={role === 'admin' ? 'محادثة جديدة' : 'محادثة جديدة مع الإدارة'}
            >
              <i className="fas fa-plus" />
            </button>
          </div>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {conversations.length === 0 && (
              <p style={{ color: '#666', textAlign: 'center', padding: 30, fontSize: 13 }}>لا توجد محادثات</p>
            )}
            {conversations.map(conv => (
              <div
                key={conv.id}
                onClick={() => selectConversation(conv.id)}
                style={{
                  padding: '12px 15px',
                  borderBottom: '1px solid #222',
                  cursor: 'pointer',
                  background: selectedConv === conv.id ? 'rgba(212,175,55,0.1)' : 'transparent',
                  borderRight: selectedConv === conv.id ? '3px solid #d4af37' : '3px solid transparent',
                  position: 'relative',
                }}
              >
                <div style={{ fontWeight: 700, color: '#fff', fontSize: 14 }}>
                  {conv.title || `محادثة #${conv.id}`}
                  {conv.unread_count > 0 && selectedConv !== conv.id && (
                    <span style={{
                      background: '#ef4444',
                      color: '#fff',
                      borderRadius: 10,
                      padding: '1px 7px',
                      fontSize: 11,
                      marginRight: 8,
                    }}>
                      {conv.unread_count}
                    </span>
                  )}
                </div>
                {conv.last_message && (
                  <div style={{
                    color: '#666',
                    fontSize: 12,
                    marginTop: 4,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {conv.last_message}
                  </div>
                )}
                <div style={{ color: '#555', fontSize: 10, marginTop: 4 }}>
                  {conv.last_message_at ? timeAgo(conv.last_message_at) : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Messages area */}
      <div 
        className={`${!selectedConv || (selectedConv && showSidebar) ? 'hidden md:flex' : 'flex'} flex-1 flex-col`}
        style={{
          background: '#111',
          borderRadius: 15,
          border: '1px solid #333',
          minWidth: 0,
        }}
      >
        {selectedConv ? (
          <>
            {/* Conversation header */}
            <div style={{
              padding: '12px 20px',
              borderBottom: '1px solid #222',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button
                  onClick={() => setShowSidebar(true)}
                  style={{ background: 'none', border: 'none', color: '#d4af37', cursor: 'pointer', fontSize: 18 }}
                  className="md:hidden"
                  title="العودة للمحادثات"
                >
                  <i className="fas fa-chevron-right" />
                </button>
                <button
                  onClick={() => setShowSidebar(!showSidebar)}
                  style={{ background: 'none', border: 'none', color: '#d4af37', cursor: 'pointer', fontSize: 18 }}
                  className="hidden md:inline-block"
                  title="توسيع/تصغير القائمة"
                >
                  <i className="fas fa-bars" />
                </button>
                <span style={{ color: '#d4af37', fontWeight: 700, fontSize: 15 }}>
                  {conversations.find(c => c.id === selectedConv)?.title || `محادثة #${selectedConv}`}
                </span>
              </div>
              <button
                onClick={handleDeleteConversation}
                style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: 14 }}
                title="حذف المحادثة"
              >
                <i className="fas fa-trash" />
              </button>
            </div>

            {/* Messages */}
            <div style={{
              flex: 1,
              overflowY: 'auto',
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}>
              {messages.length === 0 && (
                <p style={{ color: '#666', textAlign: 'center', padding: 30, fontSize: 13 }}>
                  لا توجد رسائل بعد. ابدأ المحادثة!
                </p>
              )}
              {messages.map(msg => {
                const isMine = msg.sender_id === currentUser?.id;
                return (
                  <div key={msg.id} style={{
                    maxWidth: '80%',
                    alignSelf: isMine ? 'flex-end' : 'flex-start',
                  }}>
                    {!isMine && (
                      <div style={{ fontSize: 11, color: '#d4af37', marginBottom: 3, marginRight: 5 }}>
                        {msg.sender_name}
                      </div>
                    )}
                    <div style={{
                      background: isMine ? 'linear-gradient(135deg, #d4af37, #b38b1b)' : '#222',
                      color: isMine ? '#000' : '#eee',
                      borderRadius: isMine ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                      padding: '10px 16px',
                      fontSize: 14,
                    }}>
                      {msg.message && <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{msg.message}</div>}
                      {msg.file_url && (
                        <div style={{ marginTop: msg.message ? 8 : 0 }}>
                          {isImageFile(msg.file_url) ? (
                            <img
                              src={msg.file_url}
                              alt="صورة"
                              style={{ maxWidth: '100%', maxHeight: 250, borderRadius: 10, cursor: 'pointer' }}
                              onClick={() => msg.file_url && window.open(msg.file_url, '_blank')}
                            />
                          ) : (
                            <a
                              href={msg.file_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                color: isMine ? '#000' : '#d4af37',
                                textDecoration: 'underline',
                                fontSize: 13,
                              }}
                            >
                              <i className="fas fa-paperclip" />
                              {msg.file_url.split('/').pop()}
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                    <div style={{
                      fontSize: 10,
                      color: '#555',
                      marginTop: 2,
                      textAlign: isMine ? 'left' : 'right',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                      justifyContent: isMine ? 'flex-end' : 'flex-start',
                    }}>
                      <span>{timeAgo(msg.created_at)}</span>
                      {isMine && (
                        <span style={{ color: msg.is_read ? '#22c55e' : '#666' }}>
                          <i className={`fas fa-${msg.is_read ? 'check-double' : 'check'}`} style={{ fontSize: 10 }} />
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleSend} style={{
              padding: 15,
              borderTop: '1px solid #222',
              display: 'flex',
              gap: 10,
              alignItems: 'center',
            }}>
              <input
                type="file"
                ref={fileInputRef}
                style={{ display: 'none' }}
                accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip,.rar"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                style={{
                  background: 'none',
                  border: '1px solid #333',
                  borderRadius: 10,
                  color: '#d4af37',
                  padding: '8px 10px',
                  cursor: 'pointer',
                  fontSize: 14,
                }}
                title="إرفاق ملف"
                disabled={uploading}
              >
                <i className={`fas fa-${uploading ? 'spinner fa-spin' : 'paperclip'}`} />
              </button>
              <input
                className="input-field"
                placeholder="اكتب رسالتك..."
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                style={{ flex: 1 }}
                disabled={uploading}
              />
              <button
                type="submit"
                className="btn-gold"
                style={{
                  padding: '10px 20px',
                  border: 'none',
                  borderRadius: 12,
                  cursor: 'pointer',
                  fontWeight: 700,
                }}
                disabled={uploading}
              >
                <i className="fas fa-paper-plane" />
              </button>
            </form>
          </>
        ) : (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            color: '#666',
          }}>
            <div style={{ textAlign: 'center' }}>
              <i className="fas fa-comments" style={{ fontSize: 50, color: '#333', marginBottom: 15 }} />
              <p>اختر محادثة للبدء</p>
              <button
                onClick={() => role === 'admin' ? setShowNewConv(true) : createConversation({ preventDefault: () => {} } as any)}
                className="btn-gold"
                style={{
                  marginTop: 10,
                  padding: '8px 20px',
                  border: 'none',
                  borderRadius: 10,
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: 13,
                }}
              >
                <i className="fas fa-plus" /> محادثة جديدة
              </button>
            </div>
          </div>
        )}
      </div>

      {/* New conversation modal (admin only) */}
      {showNewConv && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
        }}>
          <div style={{ background: '#111', border: '1px solid #d4af37', borderRadius: 20, padding: 30, width: 450, maxWidth: '90vw' }}>
            <h3 style={{ color: '#d4af37', marginBottom: 20 }}>محادثة جديدة</h3>
            <form onSubmit={createConversation}>
              <div style={{ marginBottom: 15 }}>
                <input className="input-field" placeholder="عنوان المحادثة" value={convTitle} onChange={e => setConvTitle(e.target.value)} />
              </div>
              <div style={{ marginBottom: 15 }}>
                <div style={{ color: '#888', marginBottom: 8, fontSize: 13 }}>اختر المشاركين:</div>
                <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                  {users.filter(u => u.id !== currentUser?.id).map(u => (
                    <label key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', cursor: 'pointer', borderBottom: '1px solid #222' }}>
                      <input type="checkbox" checked={selectedParticipants.includes(u.id)} onChange={() => toggleParticipant(u.id)} style={{ accentColor: '#d4af37' }} />
                      <span style={{ color: '#fff' }}>{u.full_name}</span>
                      <span style={{ color: '#888', fontSize: 11 }}>
                        ({u.role === 'employee' ? 'موظف' : u.role === 'agent' ? 'وكيل' : u.role === 'admin' ? 'مدير' : 'مشترك'})
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="btn-gold" style={{ flex: 1, padding: 12, border: 'none', borderRadius: 12, cursor: 'pointer', fontWeight: 700 }}>
                  إنشاء
                </button>
                <button onClick={() => setShowNewConv(false)} style={{ padding: '12px 20px', background: '#222', color: '#aaa', border: 'none', borderRadius: 12, cursor: 'pointer' }}>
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
