export type UserRole = 'admin' | 'employee' | 'agent' | 'subscriber';

export interface User {
  id: number;
  username: string;
  full_name: string;
  role: UserRole;
  phone: string;
  email: string | null;
  wallet_balance: number;
  is_active: boolean;
}

export interface Subscriber {
  id: number;
  user_id: number | null;
  username: string;
  fullname: string;
  phone: string;
  national_id: string;
  birth_date: string;
  expiry_date: string;
  plan_name: string;
  price: number;
  status: 'active' | 'expired';
  remaining_debt: number;
}

export interface Bill {
  id: number;
  subscriber_id: number;
  amount: number;
  amount_paid: number;
  status: 'pending' | 'paid' | 'cancelled';
  due_date: string;
  paid_at: string | null;
  paid_by: number | null;
  paid_from: 'wallet' | 'cash';
  notes: string;
  subscriber_name?: string;
  subscriber_username?: string;
  payer_name?: string;
}

export interface WalletTransaction {
  id: number;
  user_id: number;
  type: 'credit' | 'debit';
  amount: number;
  balance_before: number;
  balance_after: number;
  description: string;
  reference_type: string | null;
  created_at: string;
  user_name?: string;
}

export interface Conversation {
  id: number;
  title: string;
  last_message?: string;
  last_message_at?: string;
  unread_count?: number;
  participants?: User[];
}

export interface Message {
  id: number;
  conversation_id: number;
  sender_id: number;
  message: string;
  file_url: string | null;
  is_read: boolean;
  created_at: string;
  sender_name?: string;
  sender_role?: UserRole;
}

export interface Notification {
  id: number;
  user_id: number;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  link: string | null;
  created_at: string;
}
