import { getWorkspaceAccessToken, googleWorkspaceSignIn } from '../firebase';
import type { AdminInvitation, AdminRole } from '../types';

export interface NodalOfficerEmailPayload {
  toEmail: string;
  officerName: string;
  role: AdminRole;
  state?: string;
  district?: string;
  taluk?: string;
  invitationToken: string;
  invitedByName: string;
  subject: string;
  body: string;
}

/**
 * Helper to encode RFC 2822 email message into base64url format for Gmail v1 API
 */
export function encodeRfc2822Base64Url(rawString: string): string {
  const utf8Bytes = new TextEncoder().encode(rawString);
  let binary = '';
  for (let i = 0; i < utf8Bytes.byteLength; i++) {
    binary += String.fromCharCode(utf8Bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Generates an official Government Nodal Officer invitation email subject and body
 */
export function buildNodalOfficerInviteEmail(
  invitation: AdminInvitation,
  invitedByName: string
): NodalOfficerEmailPayload {
  const roleLabel =
    invitation.role === 'STATE_ADMIN'
      ? 'Tier 2 State Nodal Officer (State Administrator)'
      : 'Tier 3 District / Local Nodal Officer (District Administrator)';

  const jurisdictionParts = [
    invitation.taluk ? `Taluk/Block: ${invitation.taluk}` : null,
    invitation.district ? `District: ${invitation.district}` : null,
    invitation.state ? `State: ${invitation.state}` : 'All India',
  ].filter(Boolean);

  const jurisdictionText = jurisdictionParts.join(' • ');
  const token = invitation.token || invitation.invitationToken;
  const portalUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/#admin`
      : 'https://janai-portal.gov.in/#admin';

  const officerDisplayName = invitation.name || invitation.email.split('@')[0] || 'Nodal Officer';

  const subject = `[Official Appointment] JanAI Nodal Officer Invitation — ${roleLabel} (${invitation.district ? `${invitation.district}, ` : ''}${invitation.state || 'India'})`;

  const body = [
    `Dear ${officerDisplayName},`,
    '',
    `You have been officially appointed and invited by ${invitedByName} to serve as a ${roleLabel} on the JanAI Government Welfare & Scheme Administration Portal.`,
    '',
    '==========================================================',
    'OFFICIAL NODAL OFFICER APPOINTMENT & CREDENTIALS',
    '==========================================================',
    `• Officer Name        : ${officerDisplayName}`,
    `• Official Email      : ${invitation.email}`,
    `• Assigned Role       : ${roleLabel} (${invitation.role})`,
    `• Geographic Scope    : ${jurisdictionText}`,
    `• Delegating Authority: ${invitedByName}`,
    `• Invitation Token    : ${token}`,
    `• Valid Until         : ${new Date(invitation.expiresAt).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })}`,
    '==========================================================',
    '',
    'HOW TO ACTIVATE YOUR NODAL OFFICER ACCOUNT:',
    `1. Open the JanAI Government Administration Portal: ${portalUrl}`,
    `2. Sign in or present your Official Invitation Token: ${token}`,
    '3. Verify your geographic jurisdiction and begin managing citizen welfare schemes and Direct Benefit Transfer (DBT) verifications.',
    '',
    'Note: This is an official administrative communication dispatched via Google Workspace Gmail from the JanAI National Welfare Command Directorate.',
    '',
    'Warm regards,',
    `${invitedByName}`,
    'JanAI Government Welfare Administration Directorate',
    'National Informatics Centre (NIC) • Government of India',
  ].join('\r\n');

  return {
    toEmail: invitation.email,
    officerName: officerDisplayName,
    role: invitation.role,
    state: invitation.state,
    district: invitation.district,
    taluk: invitation.taluk,
    invitationToken: token,
    invitedByName,
    subject,
    body,
  };
}

/**
 * Dispatches an email through the user's connected Google Workspace Gmail account.
 * Must only be called AFTER explicit user confirmation in the UI.
 */
export async function sendGmailMessageWithToken(params: {
  to: string;
  subject: string;
  body: string;
  autoSignInIfNeeded?: boolean;
}): Promise<{ success: boolean; messageId?: string; senderEmail?: string; error?: string }> {
  let token = getWorkspaceAccessToken();
  let senderEmail: string | undefined;

  if (!token && params.autoSignInIfNeeded) {
    const signInResult = await googleWorkspaceSignIn();
    token = signInResult.accessToken;
    senderEmail = signInResult.user?.email || undefined;
  }

  if (!token) {
    return {
      success: false,
      error: 'Google Workspace Gmail access token is not available. Please sign in with Google first.',
    };
  }

  const rfc2822Message = [
    `To: ${params.to.trim()}`,
    `Subject: ${params.subject.trim()}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    params.body,
  ].join('\r\n');

  const raw = encodeRfc2822Base64Url(rfc2822Message);

  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    return {
      success: false,
      error: errData?.error?.message || `Gmail API returned status ${res.status}`,
    };
  }

  const data = await res.json();
  return {
    success: true,
    messageId: data.id,
    senderEmail,
  };
}
