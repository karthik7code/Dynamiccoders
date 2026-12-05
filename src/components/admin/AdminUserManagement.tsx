import React, { useState, useEffect } from 'react';
import {
  Users,
  UserPlus,
  Shield,
  Building2,
  MapPin,
  Globe,
  Copy,
  Check,
  Ban,
  UserCheck,
  AlertCircle,
  Clock,
  ShieldCheck,
  Mail,
  Send,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  LogOut
} from 'lucide-react';
import type { AdminUser, AdminInvitation, AdminRole } from '../../types';
import {
  initGoogleWorkspaceAuth,
  googleWorkspaceSignIn,
  getWorkspaceAccessToken,
  googleWorkspaceLogout,
  saveAdminToFirestore
} from '../../firebase';
import {
  buildNodalOfficerInviteEmail,
  sendGmailMessageWithToken,
  NodalOfficerEmailPayload
} from '../../utils/gmailSender';
import { User } from 'firebase/auth';

interface AdminUserManagementProps {
  currentAdmin: AdminUser;
  onRefreshDashboard: () => void;
  autoOpenInvite?: boolean;
  onAutoOpenHandled?: () => void;
}

export const AdminUserManagement: React.FC<AdminUserManagementProps> = ({
  currentAdmin,
  onRefreshDashboard,
  autoOpenInvite,
  onAutoOpenHandled,
}) => {
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [invitations, setInvitations] = useState<AdminInvitation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  // Google Workspace Gmail OAuth state (strictly in-memory access token)
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [hasGmailToken, setHasGmailToken] = useState<boolean>(!!getWorkspaceAccessToken());
  const [isConnectingGmail, setIsConnectingGmail] = useState<boolean>(false);

  // Track which officer emails have had an invitation email dispatched in this session
  const [dispatchedEmails, setDispatchedEmails] = useState<Record<string, { sentAt: string; messageId?: string }>>({});

  // Invite Form State
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<AdminRole>(
    currentAdmin.role === 'CENTRAL_ADMIN' ? 'STATE_ADMIN' : 'LOCAL_ADMIN'
  );
  const [inviteState, setInviteState] = useState(
    currentAdmin.role === 'STATE_ADMIN' ? currentAdmin.state || '' : 'Karnataka'
  );
  const [inviteDistrict, setInviteDistrict] = useState(
    currentAdmin.role === 'STATE_ADMIN' ? 'Mysuru' : ''
  );
  const [inviteTaluk, setInviteTaluk] = useState('');
  const [sendEmailOnInvite, setSendEmailOnInvite] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [createdInvite, setCreatedInvite] = useState<AdminInvitation | null>(null);

  // Mandatory Explicit Confirmation Modal State for sending Nodal Officer invitation email via Gmail
  const [pendingEmailConfirm, setPendingEmailConfirm] = useState<NodalOfficerEmailPayload | null>(null);
  const [isSendingEmail, setIsSendingEmail] = useState<boolean>(false);
  const [emailDispatchError, setEmailDispatchError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = initGoogleWorkspaceAuth(({ user, isAuthenticated, needsTokenRefresh }) => {
      setGoogleUser(user);
      const token = getWorkspaceAccessToken();
      setHasGmailToken(isAuthenticated && !needsTokenRefresh && !!token);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (autoOpenInvite) {
      setShowInviteModal(true);
      setCreatedInvite(null);
      setMessage(null);
      if (onAutoOpenHandled) {
        onAutoOpenHandled();
      }
    }
  }, [autoOpenInvite, onAutoOpenHandled]);

  const parseJsonSafe = async (res: Response) => {
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      throw new Error(res.ok ? 'Invalid server response format.' : `Request failed (${res.status}).`);
    }
  };

  const fetchUsersAndInvites = async () => {
    setIsLoading(true);
    try {
      const headers = {
        Authorization: `Bearer ${localStorage.getItem('janai_admin_token') || ''}`,
      };

      const [usersRes, invitesRes] = await Promise.all([
        fetch('/api/admin/users', { headers }),
        fetch('/api/admin/invitations', { headers }),
      ]);

      const usersData = await parseJsonSafe(usersRes);
      const invitesData = await parseJsonSafe(invitesRes);

      if (usersData.success) setAdmins(usersData.admins || []);
      if (invitesData.success) setInvitations(invitesData.invitations || []);
    } catch (e) {
      console.error('Error fetching admin users:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsersAndInvites();
  }, [currentAdmin.id]);

  // Connect Google Workspace Gmail account
  const handleConnectGmail = async () => {
    setIsConnectingGmail(true);
    try {
      const { user, accessToken } = await googleWorkspaceSignIn();
      setGoogleUser(user);
      if (accessToken) {
        setHasGmailToken(true);
        setMessage({
          type: 'success',
          text: `Connected Google Workspace Gmail (${user.email}) for Nodal Officer invitation dispatch.`,
        });
      }
    } catch (err: any) {
      setMessage({
        type: 'error',
        text: err?.message || 'Google Sign-In was cancelled or failed.',
      });
    } finally {
      setIsConnectingGmail(false);
    }
  };

  const handleDisconnectGmail = async () => {
    await googleWorkspaceLogout();
    setGoogleUser(null);
    setHasGmailToken(false);
  };

  // Open the mandatory confirmation dialog to send/resend a Nodal Officer's email invite
  const openEmailConfirmationForInvitation = (inv: AdminInvitation) => {
    setEmailDispatchError(null);
    const payload = buildNodalOfficerInviteEmail(inv, currentAdmin.name || 'Central Nodal Authority');
    setPendingEmailConfirm(payload);
  };

  // Open the mandatory confirmation dialog from an active/invited AdminUser row
  const openEmailConfirmationForOfficer = (officer: AdminUser) => {
    // Check if there's an existing invitation for this officer
    const matchingInvite = invitations.find(
      (i) => i.email.toLowerCase() === officer.email.toLowerCase()
    );

    const syntheticInvite: AdminInvitation = matchingInvite || {
      id: `inv_${officer.id}`,
      email: officer.email,
      name: officer.name,
      role: officer.role,
      scopeLevel: officer.scopeLevel,
      state: officer.state,
      district: officer.district,
      taluk: officer.taluk,
      permissions: officer.permissions,
      invitationToken: `inv_${officer.role === 'STATE_ADMIN' ? 'state' : 'local'}_${officer.id.slice(-6)}`,
      invitedBy: currentAdmin.id,
      invitedByRole: currentAdmin.role,
      invitedByName: currentAdmin.name,
      status: 'PENDING',
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date().toISOString(),
    };

    openEmailConfirmationForInvitation(syntheticInvite);
  };

  // Create a new Nodal Officer invitation and immediately trigger the email dispatch confirmation flow
  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setMessage(null);
    setCreatedInvite(null);
    setEmailDispatchError(null);

    try {
      const res = await fetch('/api/admin/invitations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('janai_admin_token') || ''}`,
        },
        body: JSON.stringify({
          name: inviteName.trim() || undefined,
          email: inviteEmail.trim(),
          role: inviteRole,
          state: inviteRole === 'CENTRAL_ADMIN' ? undefined : inviteState.trim(),
          district: inviteRole === 'LOCAL_ADMIN' ? inviteDistrict.trim() : undefined,
          taluk: inviteRole === 'LOCAL_ADMIN' && inviteTaluk.trim() ? inviteTaluk.trim() : undefined,
        }),
      });

      const data = await parseJsonSafe(res);
      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error || 'Failed to issue invitation');
      }

      const newInvitation: AdminInvitation = data.invitation;
      if (data.admin) {
        saveAdminToFirestore(data.admin).catch(console.warn);
      }

      setCreatedInvite(newInvitation);
      setMessage({
        type: 'success',
        text: `Nodal Officer record created for ${newInvitation.email}. ${
          sendEmailOnInvite ? 'Review and confirm the Gmail invitation dispatch below.' : ''
        }`,
      });
      setInviteName('');
      setInviteEmail('');
      fetchUsersAndInvites();
      onRefreshDashboard();

      // If "Send official invitation email via Gmail" is enabled, immediately open the confirmation modal
      if (sendEmailOnInvite) {
        const emailPayload = buildNodalOfficerInviteEmail(
          newInvitation,
          currentAdmin.name || 'Central Nodal Authority'
        );
        setPendingEmailConfirm(emailPayload);
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Invitation failed' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Execute the Gmail API send call AFTER explicit user confirmation in the modal
  const handleConfirmAndSendEmail = async () => {
    if (!pendingEmailConfirm) return;
    setIsSendingEmail(true);
    setEmailDispatchError(null);

    try {
      const result = await sendGmailMessageWithToken({
        to: pendingEmailConfirm.toEmail,
        subject: pendingEmailConfirm.subject,
        body: pendingEmailConfirm.body,
        autoSignInIfNeeded: true,
      });

      if (!result.success) {
        throw new Error(result.error || 'Failed to send invitation email via Gmail.');
      }

      setHasGmailToken(!!getWorkspaceAccessToken());

      const targetEmailKey = pendingEmailConfirm.toEmail.toLowerCase();
      setDispatchedEmails((prev) => ({
        ...prev,
        [targetEmailKey]: {
          sentAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          messageId: result.messageId,
        },
      }));

      setMessage({
        type: 'success',
        text: `Official Nodal Officer invitation email sent via Gmail to ${pendingEmailConfirm.toEmail}!`,
      });
      setPendingEmailConfirm(null);
    } catch (err: any) {
      setEmailDispatchError(err?.message || 'Could not dispatch email via Gmail.');
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleToggleStatus = async (adminId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      const res = await fetch(`/api/admin/users/${adminId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('janai_admin_token') || ''}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok || !data.success) throw new Error(data.message || data.error);

      setMessage({ type: 'success', text: `Officer status changed to ${newStatus}` });
      fetchUsersAndInvites();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Failed to update status' });
    }
  };

  const handleCopyToken = (token: string) => {
    navigator.clipboard.writeText(token);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  return (
    <div className="space-y-6 w-full max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold text-primary px-2.5 py-0.5 rounded-full bg-primary-fixed border border-primary-fixed-dim">
              Delegated Governance & Gmail Dispatch
            </span>
            <span className="text-xs text-on-surface-variant font-medium">Access Control & Nodal Officer Onboarding</span>
          </div>
          <h2 className="text-2xl font-bold text-on-surface tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-primary" />
            <span>Nodal Officers & Administrative Hierarchy</span>
          </h2>
          <p className="text-xs text-on-surface-variant mt-1">
            Add new State or District Nodal Officers, delegate geographic jurisdictions, and dispatch official invitation emails via Google Workspace Gmail.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Google Workspace Gmail Connection Status Pill */}
          {hasGmailToken ? (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <div className="leading-tight">
                <span className="font-bold block text-[11px]">Gmail Mailer Connected</span>
                <span className="text-[10px] text-emerald-700 font-mono">
                  {googleUser?.email || 'Ready to send invites'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleDisconnectGmail}
                className="p-1 rounded-lg hover:bg-emerald-100 text-emerald-700 cursor-pointer"
                title="Disconnect Gmail"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            /* Official Google Sign-In Button for Connecting Gmail Mailer */
            <button
              type="button"
              onClick={handleConnectGmail}
              disabled={isConnectingGmail}
              className="flex items-center gap-2.5 bg-white hover:bg-slate-50 text-[#1f1f1f] font-semibold text-xs px-4 py-2.5 rounded-full border border-[#747775] shadow-xs hover:shadow-sm transition-all cursor-pointer disabled:opacity-60"
              title="Connect Google Workspace Gmail to send Nodal Officer invitation emails"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
                <path fill="none" d="M0 0h48v48H0z" />
              </svg>
              <span>{isConnectingGmail ? 'Connecting Gmail...' : 'Sign in with Google (Connect Mailer)'}</span>
            </button>
          )}

          {currentAdmin.role !== 'LOCAL_ADMIN' && (
            <button
              id="btn-open-invite-modal"
              onClick={() => {
                setShowInviteModal(true);
                setCreatedInvite(null);
                setMessage(null);
              }}
              className="px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-container text-white text-xs font-bold shadow-xs flex items-center gap-2 transition-all cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add & Email Nodal Officer</span>
            </button>
          )}
        </div>
      </div>

      {message && (
        <div
          className={`p-4 rounded-xl text-xs font-medium flex items-center justify-between shadow-xs ${
            message.type === 'success'
              ? 'bg-emerald-50 border border-emerald-300 text-emerald-900'
              : 'bg-red-50 border border-red-300 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' ? (
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
          <button onClick={() => setMessage(null)} className="text-slate-400 hover:text-slate-800 cursor-pointer">✕</button>
        </div>
      )}

      {/* ACTIVE OFFICERS TABLE */}
      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl overflow-hidden shadow-xs">
        <div className="p-4 sm:p-5 border-b border-outline-variant/20 flex items-center justify-between bg-surface-container-low">
          <h3 className="text-sm font-bold text-on-surface flex items-center gap-2">
            <Shield className="w-4 h-4 text-primary" />
            <span>Active & Invited Nodal Officers ({admins.length})</span>
          </h3>
          <span className="text-xs text-on-surface-variant">Real-time Directory</span>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-xs text-on-surface-variant">Loading authorized officers...</div>
        ) : admins.length === 0 ? (
          <div className="p-12 text-center text-xs text-on-surface-variant">No officers found in scope.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-outline-variant/20 bg-surface-container-low text-on-surface-variant uppercase tracking-wider text-[11px] font-semibold">
                <tr>
                  <th className="py-3 px-4">Officer Name & Email</th>
                  <th className="py-3 px-3">Role / Level</th>
                  <th className="py-3 px-3">Jurisdiction Scope</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Email Invite</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/15">
                {admins.map((adm) => {
                  const emailKey = adm.email.toLowerCase();
                  const dispatchInfo = dispatchedEmails[emailKey];

                  return (
                    <tr key={adm.id} className="hover:bg-surface-container-low/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <div>
                          <div className="font-semibold text-on-surface">{adm.name}</div>
                          <div className="text-[11px] text-on-surface-variant font-mono">{adm.email}</div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-surface-container text-on-surface border border-outline-variant/30">
                          {adm.role === 'STATE_ADMIN'
                            ? 'STATE NODAL OFFICER'
                            : adm.role === 'LOCAL_ADMIN'
                            ? 'DISTRICT NODAL OFFICER'
                            : adm.role}
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <span className="text-on-surface flex items-center gap-1.5 font-medium">
                          {adm.role === 'CENTRAL_ADMIN' ? (
                            <>
                              <Globe className="w-3.5 h-3.5 text-primary" />
                              <span>National</span>
                            </>
                          ) : adm.role === 'STATE_ADMIN' ? (
                            <>
                              <Building2 className="w-3.5 h-3.5 text-emerald-700" />
                              <span>{adm.state || 'State'}</span>
                            </>
                          ) : (
                            <>
                              <MapPin className="w-3.5 h-3.5 text-blue-700" />
                              <span>{adm.district || 'District'} ({adm.state})</span>
                            </>
                          )}
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            adm.status === 'ACTIVE'
                              ? 'bg-emerald-100 text-emerald-800'
                              : adm.status === 'INVITED'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              adm.status === 'ACTIVE'
                                ? 'bg-emerald-600'
                                : adm.status === 'INVITED'
                                ? 'bg-amber-600'
                                : 'bg-red-600'
                            }`}
                          />
                          {adm.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        {dispatchInfo ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Sent ({dispatchInfo.sentAt})</span>
                          </span>
                        ) : adm.role === 'CENTRAL_ADMIN' ? (
                          <span className="text-[11px] text-on-surface-variant">Root Owner</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openEmailConfirmationForOfficer(adm)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            <Mail className="w-3 h-3 text-indigo-700" />
                            <span>Send Invite Mail</span>
                          </button>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {adm.role !== 'CENTRAL_ADMIN' && (
                            <button
                              type="button"
                              onClick={() => openEmailConfirmationForOfficer(adm)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 cursor-pointer transition-colors"
                              title="Send / Resend Nodal Officer Invitation Email via Gmail"
                            >
                              <Send className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {currentAdmin.id !== adm.id && currentAdmin.role === 'CENTRAL_ADMIN' && (
                            <button
                              onClick={() => handleToggleStatus(adm.id, adm.status)}
                              className={`p-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                                adm.status === 'ACTIVE'
                                  ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                              }`}
                              title={adm.status === 'ACTIVE' ? 'Suspend Officer' : 'Reactivate Officer'}
                            >
                              {adm.status === 'ACTIVE' ? <Ban className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* PENDING INVITATIONS TABLE */}
      {invitations.length > 0 && (
        <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl overflow-hidden shadow-xs">
          <div className="p-4 sm:p-5 border-b border-outline-variant/20 flex items-center justify-between bg-surface-container-low">
            <h3 className="text-sm font-bold text-on-surface flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-700" />
              <span>Pending Nodal Officer Invitations ({invitations.length})</span>
            </h3>
            <span className="text-[11px] text-on-surface-variant">
              Click "Send Invite in Mail" to email the invitation token via Gmail
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="border-b border-outline-variant/20 bg-surface-container-low text-on-surface-variant uppercase tracking-wider text-[11px] font-semibold font-sans">
                <tr>
                  <th className="py-2.5 px-4">Invited Nodal Officer</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Scope</th>
                  <th className="py-2.5 px-3">Invitation Token</th>
                  <th className="py-2.5 px-4 text-right font-sans">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/15 text-[11px]">
                {invitations.map((inv) => {
                  const tokenVal = inv.token || inv.invitationToken || '';
                  const sentInfo = dispatchedEmails[inv.email.toLowerCase()];

                  return (
                    <tr key={inv.id} className="hover:bg-surface-container-low/50">
                      <td className="py-3 px-4 font-sans">
                        <div className="font-semibold text-on-surface">{inv.name || 'Nodal Officer'}</div>
                        <div className="text-[11px] text-on-surface-variant font-mono">{inv.email}</div>
                      </td>
                      <td className="py-3 px-3 text-on-surface-variant font-sans">
                        {inv.role === 'STATE_ADMIN' ? 'State Nodal Officer' : 'District Nodal Officer'}
                      </td>
                      <td className="py-3 px-3 text-on-surface-variant font-sans">
                        {inv.state || 'National'} {inv.district ? `(${inv.district})` : ''}
                      </td>
                      <td className="py-3 px-3 text-primary font-bold">
                        <span className="bg-surface-container-low px-2 py-0.5 rounded border border-outline-variant/30">
                          {tokenVal}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-sans">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEmailConfirmationForInvitation(inv)}
                            className="px-3 py-1 rounded-lg bg-[#031635] hover:bg-[#1a2b4b] text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                          >
                            <Mail className="w-3 h-3 text-amber-300" />
                            <span>{sentInfo ? 'Resend Invite Mail' : 'Send Invite in Mail'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyToken(tokenVal)}
                            className="px-2.5 py-1 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            {copiedToken === tokenVal ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3 text-outline" />
                            )}
                            <span>{copiedToken === tokenVal ? 'Copied' : 'Copy Token'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD / INVITE NODAL OFFICER MODAL */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl max-w-lg w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3 mb-4">
              <h3 className="text-base font-bold text-on-surface flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-primary" />
                <span>Add & Invite Subordinate Nodal Officer</span>
              </h3>
              <button
                onClick={() => setShowInviteModal(false)}
                className="text-outline hover:text-on-surface cursor-pointer text-lg"
              >
                ✕
              </button>
            </div>

            {createdInvite ? (
              <div className="space-y-4">
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs">
                      <Check className="w-4 h-4 text-emerald-700" />
                      <span>Nodal Officer Added & Invitation Token Generated!</span>
                    </div>
                    {dispatchedEmails[createdInvite.email.toLowerCase()] && (
                      <span className="text-[10px] font-bold bg-emerald-200 text-emerald-950 px-2 py-0.5 rounded-full">
                        ✓ Sent via Gmail
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-on-surface-variant">
                    Official invitation for <strong>{createdInvite.name || createdInvite.email}</strong> ({createdInvite.email}).
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <input
                      readOnly
                      value={createdInvite.token || createdInvite.invitationToken || ''}
                      className="w-full bg-white border border-emerald-300 rounded-lg px-2.5 py-1.5 font-mono text-xs text-primary font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopyToken(createdInvite.token || createdInvite.invitationToken || '')}
                      className="px-3 py-1.5 bg-primary hover:bg-primary-container text-white rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                    >
                      {copiedToken === (createdInvite.token || createdInvite.invitationToken) ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => openEmailConfirmationForInvitation(createdInvite)}
                    className="px-4 py-2 bg-[#031635] hover:bg-[#1a2b4b] text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs"
                  >
                    <Mail className="w-4 h-4 text-amber-300" />
                    <span>
                      {dispatchedEmails[createdInvite.email.toLowerCase()]
                        ? 'Resend Invitation Email via Gmail'
                        : 'Send Invitation Email via Gmail'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowInviteModal(false);
                      setCreatedInvite(null);
                    }}
                    className="px-4 py-2 bg-surface-container hover:bg-surface-container-high text-on-surface rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateInvite} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Nodal Officer Full Name
                  </label>
                  <input
                    type="text"
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    placeholder="e.g. Smt. Lakshmi Devi"
                    className="w-full bg-surface-container-low border border-outline-variant/40 rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Nodal Officer Email Address (Invite Recipient)
                  </label>
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="e.g. officer@gmail.com or karnataka.deputy@janai.gov.in"
                    className="w-full bg-surface-container-low border border-outline-variant/40 rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                      Assigned Nodal Role
                    </label>
                    <select
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value as AdminRole)}
                      className="w-full bg-surface-container-low border border-outline-variant/40 rounded-xl px-2.5 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
                    >
                      {currentAdmin.role === 'CENTRAL_ADMIN' && (
                        <option value="STATE_ADMIN">State Nodal Officer (State Admin)</option>
                      )}
                      <option value="LOCAL_ADMIN">District Nodal Officer (Local Admin)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                      State Jurisdiction
                    </label>
                    <input
                      type="text"
                      required
                      value={inviteState}
                      disabled={currentAdmin.role === 'STATE_ADMIN'}
                      onChange={(e) => setInviteState(e.target.value)}
                      placeholder="e.g. Karnataka"
                      className="w-full bg-surface-container-low border border-outline-variant/40 rounded-xl px-3 py-2 text-xs text-on-surface disabled:opacity-60 focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                {inviteRole === 'LOCAL_ADMIN' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                        District
                      </label>
                      <input
                        type="text"
                        required
                        value={inviteDistrict}
                        onChange={(e) => setInviteDistrict(e.target.value)}
                        placeholder="e.g. Mysuru"
                        className="w-full bg-surface-container-low border border-outline-variant/40 rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                        Taluk / Block (Optional)
                      </label>
                      <input
                        type="text"
                        value={inviteTaluk}
                        onChange={(e) => setInviteTaluk(e.target.value)}
                        placeholder="e.g. Hunsur"
                        className="w-full bg-surface-container-low border border-outline-variant/40 rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                )}

                {/* Checkbox to trigger automatic email invitation dispatch */}
                <div className="p-3 rounded-xl bg-indigo-50/80 border border-indigo-200/80 flex items-start gap-2.5">
                  <input
                    id="chk-send-gmail-invite"
                    type="checkbox"
                    checked={sendEmailOnInvite}
                    onChange={(e) => setSendEmailOnInvite(e.target.checked)}
                    className="mt-0.5 rounded border-indigo-300 text-primary focus:ring-primary cursor-pointer"
                  />
                  <label htmlFor="chk-send-gmail-invite" className="text-xs text-slate-800 cursor-pointer leading-snug">
                    <span className="font-bold text-[#031635] block">
                      Send invitation email to Nodal Officer via Google Workspace Gmail
                    </span>
                    <span className="text-[11px] text-slate-600">
                      Automatically prepares an official onboarding email with their assigned jurisdiction and invitation token for one-click Gmail dispatch.
                    </span>
                  </label>
                </div>

                <div className="pt-3 flex justify-end gap-2 border-t border-outline-variant/20">
                  <button
                    type="button"
                    onClick={() => setShowInviteModal(false)}
                    className="px-3.5 py-2 bg-surface-container text-on-surface rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || !inviteEmail}
                    className="px-4 py-2 bg-primary hover:bg-primary-container text-white rounded-xl text-xs font-bold disabled:opacity-50 cursor-pointer shadow-xs flex items-center gap-1.5"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>
                      {isSubmitting
                        ? 'Adding Officer...'
                        : sendEmailOnInvite
                        ? 'Add Officer & Prepare Email Invite'
                        : 'Generate Official Invitation'}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MANDATORY EXPLICIT CONFIRMATION DIALOG FOR SENDING NODAL OFFICER INVITATION EMAIL VIA GMAIL */}
      {pendingEmailConfirm && (
        <div className="fixed inset-0 z-[60] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 sm:p-5 bg-gradient-to-r from-[#031635] to-[#1a2b4b] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center text-amber-300">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold">
                    Confirm Sending Nodal Officer Invitation Email
                  </h3>
                  <p className="text-[11px] text-blue-200">
                    Review recipient and message details before dispatching via Google Workspace Gmail
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isSendingEmail}
                onClick={() => setPendingEmailConfirm(null)}
                className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {emailDispatchError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{emailDispatchError}</span>
                </div>
              )}

              {/* Summary Metadata Card */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    To (Nodal Officer Email)
                  </span>
                  <span className="font-bold text-slate-900 font-mono break-all">
                    {pendingEmailConfirm.toEmail}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Officer Name & Role
                  </span>
                  <span className="font-semibold text-slate-800">
                    {pendingEmailConfirm.officerName} ({pendingEmailConfirm.role === 'STATE_ADMIN' ? 'State Nodal Officer' : 'District Nodal Officer'})
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Assigned Jurisdiction
                  </span>
                  <span className="font-semibold text-emerald-800">
                    {pendingEmailConfirm.district ? `${pendingEmailConfirm.district}, ` : ''}
                    {pendingEmailConfirm.state || 'All India'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Official Invitation Token
                  </span>
                  <span className="font-mono font-bold text-[#031635]">
                    {pendingEmailConfirm.invitationToken}
                  </span>
                </div>
              </div>

              {/* Editable Email Subject */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Email Subject
                </label>
                <input
                  type="text"
                  value={pendingEmailConfirm.subject}
                  onChange={(e) =>
                    setPendingEmailConfirm({ ...pendingEmailConfirm, subject: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#031635]"
                />
              </div>

              {/* Editable Email Body */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Official Invitation Email Body
                </label>
                <textarea
                  rows={8}
                  value={pendingEmailConfirm.body}
                  onChange={(e) =>
                    setPendingEmailConfirm({ ...pendingEmailConfirm, body: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#031635] leading-relaxed"
                />
              </div>

              {/* Explicit Confirmation Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  disabled={isSendingEmail}
                  onClick={() => setPendingEmailConfirm(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>

                {hasGmailToken ? (
                  <button
                    type="button"
                    disabled={isSendingEmail}
                    onClick={handleConfirmAndSendEmail}
                    className="px-5 py-2.5 rounded-xl bg-[#031635] hover:bg-[#1a2b4b] text-white text-xs font-bold flex items-center gap-2 shadow-md transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {isSendingEmail ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Sending via Gmail...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 text-amber-300" />
                        <span>Confirm & Send Invitation Email</span>
                      </>
                    )}
                  </button>
                ) : (
                  /* Official Google Sign-In Button that connects Gmail and dispatches the confirmed invite */
                  <button
                    type="button"
                    disabled={isSendingEmail}
                    onClick={handleConfirmAndSendEmail}
                    className="flex items-center gap-2.5 bg-white hover:bg-slate-50 text-[#1f1f1f] font-semibold text-xs px-5 py-2.5 rounded-full border border-[#747775] shadow-md hover:shadow-lg transition-all cursor-pointer disabled:opacity-60"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                      <path fill="none" d="M0 0h48v48H0z" />
                    </svg>
                    <span>
                      {isSendingEmail
                        ? 'Authorizing & Sending...'
                        : 'Sign in with Google & Send Invite Email'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
