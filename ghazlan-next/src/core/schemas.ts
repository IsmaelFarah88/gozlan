import { z } from '@/core/validation';

export const loginSchema = z.object({
  username: z.string().min(1, 'اسم المستخدم مطلوب').max(50),
  password: z.string().min(1, 'كلمة المرور مطلوبة'),
});

export const createUserSchema = z.object({
  username: z.string().min(3, 'اسم المستخدم 3 أحرف على الأقل').max(50),
  password: z.string().min(4, 'كلمة المرور 4 أحرف على الأقل'),
  full_name: z.string().min(1, 'الاسم الكامل مطلوب').max(100),
  role: z.enum(['admin', 'employee', 'agent', 'subscriber']),
  phone: z.string().max(20).optional().default(''),
});

export const createSubscriberSchema = z.object({
  username: z.string().min(1).max(50),
  password: z.string().min(1).max(255),
  fullname: z.string().min(1).max(100),
  phone: z.string().max(20).default(''),
  national_id: z.string().max(20).default(''),
  birth_date: z.string().default(''),
  expiry_date: z.string().default(''),
  plan_name: z.string().max(20).default(''),
  price: z.coerce.number().min(0).default(0),
  status: z.enum(['active', 'expired']).default('active'),
  mikrotik_server_id: z.coerce.number().int().nullable().optional(),
});

export const createBillSchema = z.object({
  subscriber_id: z.coerce.number().int().positive(),
  amount: z.coerce.number().positive(),
  notes: z.string().max(500).optional().default(''),
});

export const processPaymentSchema = z.object({
  subscriber_id: z.coerce.number().int().positive(),
  amount: z.coerce.number().positive(),
  payFrom: z.enum(['wallet', 'cash']),
  notes: z.string().max(500).optional(),
});

export const walletTransferSchema = z.object({
  user_id: z.coerce.number().int().positive(),
  amount: z.coerce.number().positive(),
  description: z.string().max(255).optional().default('إيداع من المدير'),
});

export const createMessageSchema = z.object({
  conversation_id: z.coerce.number().int().positive(),
  message: z.string().max(5000).optional().default(''),
  file_url: z.string().max(500).optional().nullable(),
});

export const createConversationSchema = z.object({
  title: z.string().max(255).optional().default(''),
  participant_ids: z.array(z.coerce.number().int().positive()).optional().default([]),
});

export const createPaymentRequestSchema = z.object({
  subscriber_name: z.string().min(1).max(100),
  amount: z.coerce.number().positive(),
});

export const createNotificationSchema = z.object({
  user_id: z.coerce.number().int().positive().optional(),
  type: z.string().max(50).default('info'),
  title: z.string().max(255),
  message: z.string().max(2000),
  link: z.string().max(500).nullable().optional(),
});

export const mikrotikServerSchema = z.object({
  name: z.string().min(1).max(100),
  host: z.string().min(1).max(255),
  port: z.coerce.number().int().min(1).max(65535).default(8728),
  username: z.string().min(1).max(100),
  password: z.string().min(1).max(255),
  type: z.enum(['pppoe', 'hotspot', 'both']).default('both'),
  is_active: z.coerce.number().int().min(0).max(1).default(1),
});

export const settingsSchema = z.object({
  default_plan_name: z.string().max(50).optional(),
  default_plan_price: z.coerce.number().min(0).optional(),
  default_subscription_days: z.coerce.number().int().min(1).optional(),
  whatsapp_message: z.string().max(1000).optional(),
  company_name: z.string().max(100).optional(),
});
