import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL =
  import.meta.env?.VITE_SUPABASE_URL || 'https://nzyjiqsumzbaofiabval.supabase.co';
export const SUPABASE_ANON_KEY =
  import.meta.env?.VITE_SUPABASE_ANON_KEY || 'sb_publishable_sWsNbDk7kvhorApwpMiaZw_gIM3s_aW';

let supabaseClient = null;


try {
  if (
    SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_URL.startsWith('YOUR_') &&
    !SUPABASE_URL.startsWith('https://your-project')
  ) {
    supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { headers: { 'X-Client-Info': 'ced-grant-react-pwa' } }
    });
  } else {
    console.info('Supabase: No valid credentials found in .env — running in local-only mode.');
  }
} catch (e) {
  console.warn('Supabase initialization fallback to local mode:', e);
  supabaseClient = null;
}

export const supabase = supabaseClient;

export function mapApplicationToSupabase(a) {
  if (!a) return null;
  return {
    application_id: a.applicationId,
    member_id: a.memberId || null,
    team_id: a.teamId || null,
    ced_team_id: a.data?.teamId || null,
    type: a.type || 'individual',
    applicant_name: a.applicantName || 'Applicant',
    phone: a.phone || null,
    email: a.email || null,
    batch: a.batch || '2026-27',
    gender: a.gender || null,
    caste: a.caste || null,
    tier: a.tier || null,
    college: a.college || null,
    women_beneficiaries: Number(a.womenBeneficiaries) || 0,
    idea_name: a.ideaName || null,
    sector: a.sector || null,
    industry: a.industry || null,
    idea_description: a.ideaDescription || null,
    problem_statement: a.problemStatement || null,
    proposed_solution: a.proposedSolution || null,
    business_model: a.businessModel || null,
    expected_impact: a.expectedImpact || null,
    funding_requested: Number(a.fundingRequested) || 0,
    stage: a.stage || 'registration',
    status: a.status || 'pending',
    pitch_link: a.pitchLink || a.registration?.pitchLink || null,
    pitch_deck_link: a.pitchDeckLink || a.pitchLink || a.registration?.pitchLink || null,
    data_collection: a.data || {},
    rounds: a.rounds || {},
    final_eval: a.finalEval || {},
    edi: a.edi || {},
    bank: a.bank || {},
    registration: a.registration || {},
    grant_details: a.grant || {},
    documents: a.documents || [],
    notes: a.notes || [],
    history: a.history || [],
    created_date: a.createdDate || null,
    last_updated: a.lastUpdated || null,
    raw_data: a,
    roll_number: a.rollNumber || null,
    dob: a.dob || null,
    year: a.year || null,
    department: a.department || null,
    address: a.district || a.address || null,
    startup_registered: a.startupRegistered || null
  };
}

export function mapMemberToSupabase(m) {
  if (!m) return null;
  return {
    member_id: m.memberId,
    full_name: m.fullName || 'Member',
    phone: m.phone || '',
    email: m.email || null,
    college: m.college || null,
    department: m.department || null,
    district: m.district || null,
    state: m.state || null,
    address: m.address || null,
    gender: m.gender || null,
    caste: m.caste || null,
    tier: m.tier || null,
    dob: m.dob || null,
    roll_number: m.rollNumber || null,
    year: m.year || null,
    active: m.active !== false,
    raw_data: m
  };
}

export function mapUserToSupabase(u) {
  if (!u) return null;
  return {
    username: String(u.username),
    password: u.password || null,
    role: u.role || 'applicant',
    name: u.name || '',
    title: u.title || null,
    linked_application_id: u.linkedApplicationId || null,
    raw_data: u
  };
}

export async function syncApplicationRecord(app) {
  if (!supabaseClient || !app) return { success: false };
  try {
    const row = mapApplicationToSupabase(app);
    const { error } = await supabaseClient.from('ivp_applications').upsert([row], { onConflict: 'application_id' });
    if (error) console.warn('Supabase ivp_applications upsert error:', error.message);
    return { success: !error, error };
  } catch (e) {
    console.warn('syncApplicationRecord exception:', e);
    return { success: false, error: e };
  }
}

export async function syncMemberRecord(member) {
  if (!supabaseClient || !member) return { success: false };
  try {
    const row = mapMemberToSupabase(member);
    const { error } = await supabaseClient.from('ivp_members').upsert([row], { onConflict: 'member_id' });
    if (error) console.warn('Supabase ivp_members upsert error:', error.message);
    return { success: !error, error };
  } catch (e) {
    console.warn('syncMemberRecord exception:', e);
    return { success: false, error: e };
  }
}

export async function syncUserRecord(user) {
  if (!supabaseClient || !user) return { success: false };
  try {
    const row = mapUserToSupabase(user);
    const { error } = await supabaseClient.from('ivp_users').upsert([row], { onConflict: 'username' });
    if (error) console.warn('Supabase ivp_users upsert error:', error.message);
    return { success: !error, error };
  } catch (e) {
    console.warn('syncUserRecord exception:', e);
    return { success: false, error: e };
  }
}

export async function syncApplicantFull({ application, member, user, notification }) {
  if (!supabaseClient) return { success: false, error: 'Supabase client not initialized' };
  try {
    const promises = [];
    if (application) {
      promises.push(
        supabaseClient.from('ivp_applications').upsert([mapApplicationToSupabase(application)], { onConflict: 'application_id' })
      );
    }
    if (member) {
      promises.push(
        supabaseClient.from('ivp_members').upsert([mapMemberToSupabase(member)], { onConflict: 'member_id' })
      );
    }
    if (user) {
      promises.push(
        supabaseClient.from('ivp_users').upsert([mapUserToSupabase(user)], { onConflict: 'username' })
      );
    }
    if (notification) {
      promises.push(
        supabaseClient.from('ivp_notifications').upsert([{
          notif_id: notification.notifId,
          text: notification.text,
          read: false,
          created_at: notification.createdAt,
          raw_data: notification
        }], { onConflict: 'notif_id' })
      );
    }
    const results = await Promise.all(promises);
    const failed = results.find(r => r && r.error);
    return failed ? { success: false, error: failed.error } : { success: true };
  } catch (err) {
    console.warn('syncApplicantFull error:', err);
    return { success: false, error: err };
  }
}

export async function deleteApplicationFromSupabase(appId) {
  if (!supabaseClient || !appId) return;
  try {
    await supabaseClient.from('ivp_applications').delete().eq('application_id', appId);
  } catch (e) {
    console.warn('deleteApplicationFromSupabase error:', e);
  }
}


export function withTimeout(promise, ms = 5000) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      resolve({ data: null, error: new Error('Request timed out - fallback to local cache') });
    }, ms);
    Promise.resolve(promise)
      .then(res => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch(err => {
        clearTimeout(timer);
        resolve({ data: null, error: err });
      });
  });
}
