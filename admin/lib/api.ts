import { supabase } from './supabase';

function throwErr(message: string) {
  const err: Error & { response?: { data: { error: string } } } = new Error(message);
  err.response = { data: { error: message } };
  throw err;
}

export const analyticsApi = {
  getPlatformAnalytics: async () => {
    const [
      { count: totalUsers },
      { count: totalStores },
      { count: totalOffers },
      { count: totalRedemptions },
      { count: pendingStores },
    ] = await Promise.all([
      supabase.from('users').select('*', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('stores').select('*', { count: 'exact', head: true }).eq('is_approved', true),
      supabase.from('offers').select('*', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('coupons').select('*', { count: 'exact', head: true }).eq('status', 'REDEEMED'),
      supabase.from('stores').select('*', { count: 'exact', head: true }).eq('is_approved', false).eq('is_deleted', false),
    ]);
    return {
      data: {
        stats: {
          totalUsers,
          totalStores,
          totalOffers,
          totalRedemptions,
          pendingStores,
          fraudAlerts: 0,
        },
      },
    };
  },
};

export const adminApi = {
  getPendingStores: async () => {
    const { data, error } = await supabase
      .from('stores')
      .select('*, owner:users(name, email)')
      .eq('is_approved', false)
      .eq('is_deleted', false)
      .order('created_at', { ascending: false });
    if (error) throwErr(error.message);
    return { data: { stores: data ?? [] } };
  },
  approveStore: async (id: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throwErr('Not authenticated');
    await supabase.from('stores').update({ is_approved: true }).eq('id', id);
    await supabase.from('audit_logs').insert({
      actor_id: user.id,
      actor_role: 'SUPER_ADMIN',
      action: 'STORE_APPROVED',
      resource_type: 'store',
      resource_id: id,
    });
    return { data: {} };
  },
  rejectStore: async (id: string, reason?: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throwErr('Not authenticated');
    await supabase.from('stores').update({ is_deleted: true }).eq('id', id);
    await supabase.from('audit_logs').insert({
      actor_id: user.id,
      actor_role: 'SUPER_ADMIN',
      action: 'STORE_REJECTED',
      resource_type: 'store',
      resource_id: id,
      metadata: { reason },
    });
    return { data: {} };
  },
  getAuditLogs: async () => {
    const { data, error } = await supabase
      .from('audit_logs')
      .select('*, actor:users(name, email)')
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) throwErr(error.message);
    const logs = (data ?? []).map((log: Record<string, unknown>) => ({
      ...log,
      createdAt: log.created_at,
      actorRole: log.actor_role,
      resourceType: log.resource_type,
      resourceId: log.resource_id,
    }));
    return { data: { logs } };
  },
};
