import React, { useState, useEffect, useCallback } from 'react';
import {
  Mail,
  Send,
  Inbox,
  Star,
  Trash2,
  RefreshCw,
  Search,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  LogOut,
  Plus,
  X,
  Clock,
  Tag,
  ChevronRight,
  User as UserIcon,
  Paperclip,
  BookmarkCheck,
  ExternalLink
} from 'lucide-react';
import { UserProfile, EvaluatedSchemeResult } from '../types';
import {
  initGoogleWorkspaceAuth,
  googleWorkspaceSignIn,
  getWorkspaceAccessToken,
  googleWorkspaceLogout,
  GMAIL_SCOPES
} from '../firebase';
import { useToast } from '../context/ToastContext';
import { User } from 'firebase/auth';

interface GmailIntegrationViewProps {
  userProfile: UserProfile;
  evaluatedResults: EvaluatedSchemeResult[];
  selectedLang: string;
}

interface GmailMessageSummary {
  id: string;
  threadId: string;
  snippet: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  body: string;
  labelIds: string[];
}

interface GmailProfileInfo {
  emailAddress: string;
  messagesTotal: number;
  threadsTotal: number;
}

interface PendingConfirmationAction {
  type: 'send_email' | 'create_draft' | 'trash_message' | 'toggle_star';
  title: string;
  description: string;
  details: { label: string; value: string }[];
  confirmLabel: string;
  isDestructive?: boolean;
  onConfirm: () => Promise<void>;
}

/**
 * Helper to encode RFC 2822 message in base64url format for Gmail API
 */
function encodeBase64Url(rawString: string): string {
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
 * Helper to decode base64url encoded Gmail body payload
 */
function decodeBase64Url(data: string): string {
  try {
    const base64 = data.replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4;
    const padded = pad ? base64 + '='.repeat(4 - pad) : base64;
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8').decode(bytes);
  } catch {
    return '';
  }
}

/**
 * Extract plain text or readable text from Gmail message payload recursively
 */
function extractMessageBody(payload: any): string {
  if (!payload) return '';

  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }

  if (payload.parts && Array.isArray(payload.parts)) {
    // Prefer text/plain part first
    for (const part of payload.parts) {
      if (part.mimeType === 'text/plain' && part.body?.data) {
        return decodeBase64Url(part.body.data);
      }
    }
    // Check nested multipart
    for (const part of payload.parts) {
      const nested = extractMessageBody(part);
      if (nested) return nested;
    }
    // Fallback to text/html stripped of tags
    for (const part of payload.parts) {
      if (part.mimeType === 'text/html' && part.body?.data) {
        const html = decodeBase64Url(part.body.data);
        const doc = new DOMParser().parseFromString(html, 'text/html');
        return doc.body.textContent || html;
      }
    }
  }

  if (payload.body?.data) {
    const raw = decodeBase64Url(payload.body.data);
    if (payload.mimeType === 'text/html') {
      const doc = new DOMParser().parseFromString(raw, 'text/html');
      return doc.body.textContent || raw;
    }
    return raw;
  }

  return '';
}

export const GmailIntegrationView: React.FC<GmailIntegrationViewProps> = ({
  userProfile,
  evaluatedResults,
}) => {
  const { showToast } = useToast();

  // Google Workspace Auth State
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [hasValidToken, setHasValidToken] = useState<boolean>(!!getWorkspaceAccessToken());
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);

  // Gmail Profile & Messages State
  const [gmailProfile, setGmailProfile] = useState<GmailProfileInfo | null>(null);
  const [messages, setMessages] = useState<GmailMessageSummary[]>([]);
  const [selectedMessage, setSelectedMessage] = useState<GmailMessageSummary | null>(null);
  const [isLoadingMessages, setIsLoadingMessages] = useState<boolean>(false);
  const [activeFilter, setActiveFilter] = useState<'inbox' | 'schemes' | 'starred' | 'sent'>('inbox');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Compose Email State
  const [showComposeModal, setShowComposeModal] = useState<boolean>(false);
  const [recipientEmail, setRecipientEmail] = useState<string>(userProfile.email || '');
  const [emailSubject, setEmailSubject] = useState<string>('');
  const [emailBody, setEmailBody] = useState<string>('');
  const [isExecutingAction, setIsExecutingAction] = useState<boolean>(false);

  // Mandatory Confirmation Dialog State for mutating/destructive operations
  const [pendingAction, setPendingAction] = useState<PendingConfirmationAction | null>(null);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = initGoogleWorkspaceAuth(({ user, isAuthenticated, needsTokenRefresh }) => {
      setGoogleUser(user);
      const token = getWorkspaceAccessToken();
      setHasValidToken(isAuthenticated && !needsTokenRefresh && !!token);
    });
    return () => unsubscribe();
  }, []);

  // Build Gmail search query from active filter and custom search input
  const buildEffectiveQuery = useCallback(() => {
    const parts: string[] = [];
    if (activeFilter === 'inbox') {
      parts.push('in:inbox');
    } else if (activeFilter === 'schemes') {
      parts.push('(scheme OR government OR scholarship OR kisan OR aadhaar OR subsidy OR pension OR JanAI OR welfare)');
    } else if (activeFilter === 'starred') {
      parts.push('is:starred');
    } else if (activeFilter === 'sent') {
      parts.push('in:sent');
    }
    if (searchQuery.trim()) {
      parts.push(searchQuery.trim());
    }
    return parts.join(' ');
  }, [activeFilter, searchQuery]);

  // Fetch user's Gmail profile and message list
  const fetchGmailData = useCallback(async () => {
    const token = getWorkspaceAccessToken();
    if (!token) {
      setHasValidToken(false);
      return;
    }

    setIsLoadingMessages(true);
    try {
      // 1. Fetch Gmail Profile
      const profileRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (profileRes.status === 401 || profileRes.status === 403) {
        setHasValidToken(false);
        showToast({
          title: 'Gmail Authorization Required',
          description: 'Please sign in with Google to authorize or refresh your Gmail session.',
          type: 'warning',
        });
        return;
      }

      if (profileRes.ok) {
        const profileData = await profileRes.json();
        setGmailProfile({
          emailAddress: profileData.emailAddress,
          messagesTotal: profileData.messagesTotal || 0,
          threadsTotal: profileData.threadsTotal || 0,
        });
        if (!recipientEmail && profileData.emailAddress) {
          setRecipientEmail(profileData.emailAddress);
        }
      }

      // 2. Fetch Messages matching query
      const q = encodeURIComponent(buildEffectiveQuery());
      const listRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=12&q=${q}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!listRes.ok) {
        throw new Error(`Gmail API returned status ${listRes.status}`);
      }

      const listData = await listRes.json();
      const rawMessages: { id: string; threadId: string }[] = listData.messages || [];

      if (rawMessages.length === 0) {
        setMessages([]);
        setSelectedMessage(null);
        return;
      }

      // 3. Fetch full message details in parallel
      const detailedMessages = await Promise.all(
        rawMessages.map(async (item) => {
          const msgRes = await fetch(
            `https://gmail.googleapis.com/gmail/v1/users/me/messages/${item.id}?format=full`,
            {
              headers: { Authorization: `Bearer ${token}` },
            }
          );
          if (!msgRes.ok) return null;
          const msgData = await msgRes.json();
          const headers: { name: string; value: string }[] = msgData.payload?.headers || [];
          const getHeader = (name: string) =>
            headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || '';

          return {
            id: msgData.id,
            threadId: msgData.threadId,
            snippet: msgData.snippet || '',
            subject: getHeader('Subject') || '(No Subject)',
            from: getHeader('From') || 'Unknown Sender',
            to: getHeader('To') || '',
            date: getHeader('Date') || '',
            body: extractMessageBody(msgData.payload) || msgData.snippet || '',
            labelIds: msgData.labelIds || [],
          } as GmailMessageSummary;
        })
      );

      const validMessages = detailedMessages.filter((m): m is GmailMessageSummary => m !== null);
      setMessages(validMessages);
      if (validMessages.length > 0 && !selectedMessage) {
        setSelectedMessage(validMessages[0]);
      }
    } catch (error: any) {
      console.error('Error fetching Gmail messages:', error);
      showToast({
        title: 'Failed to Load Gmail Inbox',
        description: error?.message || 'Unable to fetch emails from Google Workspace.',
        type: 'error',
      });
    } finally {
      setIsLoadingMessages(false);
    }
  }, [buildEffectiveQuery, recipientEmail, selectedMessage, showToast]);

  useEffect(() => {
    if (hasValidToken) {
      fetchGmailData();
    }
  }, [hasValidToken, activeFilter, fetchGmailData]);

  // Handle Google OAuth Sign-In with Gmail scopes
  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    try {
      const { user, accessToken } = await googleWorkspaceSignIn();
      setGoogleUser(user);
      if (accessToken) {
        setHasValidToken(true);
        if (user.email) {
          setRecipientEmail(user.email);
        }
        showToast({
          title: 'Connected to Google Workspace Gmail',
          description: `Authenticated as ${user.email || user.displayName}.`,
          type: 'success',
        });
      } else {
        showToast({
          title: 'Access Token Missing',
          description: 'Google sign-in completed, but no Gmail access token was returned.',
          type: 'warning',
        });
      }
    } catch (error: any) {
      console.error('Google Workspace Sign-In Error:', error);
      showToast({
        title: 'Google Sign-In Cancelled or Failed',
        description: error?.message || 'Could not complete Google OAuth popup flow.',
        type: 'error',
      });
    } finally {
      setIsSigningIn(false);
    }
  };

  // Handle Google Workspace Disconnect
  const handleDisconnectGmail = async () => {
    await googleWorkspaceLogout();
    setGoogleUser(null);
    setHasValidToken(false);
    setGmailProfile(null);
    setMessages([]);
    setSelectedMessage(null);
    showToast({
      title: 'Gmail Disconnected',
      description: 'Cleared in-memory OAuth access token and signed out of Google Workspace.',
      type: 'info',
    });
  };

  // Prefill Compose Form with Citizen Scheme Eligibility Report
  const handlePrefillSchemeReport = (templateType: 'eligible_summary' | 'document_checklist' | 'helpdesk_inquiry') => {
    const eligibleSchemes = evaluatedResults.filter(
      (r) => r.status === 'highly_eligible' || r.status === 'eligible'
    );
    const conditionalSchemes = evaluatedResults.filter((r) => r.status === 'needs_docs');

    if (templateType === 'eligible_summary') {
      const targetTo = gmailProfile?.emailAddress || googleUser?.email || userProfile.email || '';
      setRecipientEmail(targetTo);
      setEmailSubject(`JanAI Eligible Welfare Schemes Report for ${userProfile.fullName}`);

      const schemeLines = eligibleSchemes
        .slice(0, 8)
        .map(
          (item, idx) =>
            `${idx + 1}. ${item.scheme.title} (${item.scheme.ministry})\n   • Financial Benefit: ${item.scheme.benefitValue}\n   • Required Documents: ${item.scheme.requiredDocs.join(', ')}\n   • Official Portal: ${item.scheme.officialWebsiteUrl}`
        )
        .join('\n\n');

      setEmailBody(
        `Namaste ${userProfile.fullName},\n\nHere is your verified Government Scheme Eligibility Report generated by JanAI Citizen Welfare Portal:\n\n` +
          `Citizen Profile Summary:\n` +
          `• Name: ${userProfile.fullName}\n` +
          `• State / District: ${userProfile.district}, ${userProfile.state}\n` +
          `• Category: ${userProfile.socialCategory} | Annual Family Income: ₹${userProfile.annualFamilyIncome.toLocaleString('en-IN')}\n` +
          `• Eligible Schemes Unlocked: ${eligibleSchemes.length} Direct Eligible (${conditionalSchemes.length} Conditionally Eligible)\n\n` +
          `Top Eligible Government Schemes:\n` +
          `${schemeLines || 'Run the eligibility checker to populate your matched schemes.'}\n\n` +
          `Keep your Aadhaar-seeded bank account active for Direct Benefit Transfer (DBT).\n\n` +
          `Regards,\nJanAI Citizen Welfare Assistant`
      );
    } else if (templateType === 'document_checklist') {
      const targetTo = gmailProfile?.emailAddress || googleUser?.email || userProfile.email || '';
      setRecipientEmail(targetTo);
      setEmailSubject(`Action Required: Government Scheme Document Checklist — ${userProfile.fullName}`);

      const allDocs = Array.from(
        new Set(
          eligibleSchemes.flatMap((r) => r.scheme.requiredDocs).slice(0, 12)
        )
      );

      setEmailBody(
        `Dear ${userProfile.fullName},\n\nTo complete your pending government scheme applications in ${userProfile.state}, please keep the following verified certificates ready in your DigiLocker / JanAI Smart Wallet:\n\n` +
          allDocs.map((doc, idx) => `[ ] ${idx + 1}. ${doc}`).join('\n') +
          `\n\nCitizen Reference:\n• Aadhaar e-KYC: XXXX-XXXX-${(userProfile.aadhaarNumber || '4921').slice(-4)}\n• District Helpdesk: CSC ${userProfile.district}, ${userProfile.state}\n\nGenerated via JanAI Portal.`
      );
    } else {
      setRecipientEmail(gmailProfile?.emailAddress || 'support-welfare@gov.in');
      setEmailSubject(
        `Citizen Scheme Application Inquiry — ${userProfile.fullName} (${userProfile.district}, ${userProfile.state})`
      );
      setEmailBody(
        `Respected Officer,\n\nI am writing to inquire about my scheme eligibility and DBT status under the following citizen profile:\n\n` +
          `• Citizen Name: ${userProfile.fullName}\n` +
          `• Aadhaar Reference: XXXX-XXXX-${(userProfile.aadhaarNumber || '4921').slice(-4)}\n` +
          `• Location: ${userProfile.district}, ${userProfile.state}\n` +
          `• Occupation: ${userProfile.occupation} | Category: ${userProfile.socialCategory}\n\n` +
          `Kindly provide an update on the verification status of my application.\n\nThank you,\n${userProfile.fullName}`
      );
    }

    setShowComposeModal(true);
  };

  // Request confirmation before sending an email (mutating operation)
  const handleRequestSendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientEmail.trim() || !emailSubject.trim() || !emailBody.trim()) {
      showToast({
        title: 'Missing Email Fields',
        description: 'Please provide a recipient email address, subject, and message body.',
        type: 'warning',
      });
      return;
    }

    setPendingAction({
      type: 'send_email',
      title: 'Confirm Sending Email via Gmail',
      description:
        'You are about to send a real email from your connected Google Workspace Gmail account. Please verify the recipient and subject below.',
      details: [
        { label: 'From Account', value: gmailProfile?.emailAddress || googleUser?.email || 'Connected Gmail' },
        { label: 'To Recipient', value: recipientEmail.trim() },
        { label: 'Subject', value: emailSubject.trim() },
      ],
      confirmLabel: 'Confirm & Send Email',
      onConfirm: executeSendEmail,
    });
  };

  // Execute actual Gmail send API call after user confirms
  const executeSendEmail = async () => {
    const token = getWorkspaceAccessToken();
    if (!token) {
      setHasValidToken(false);
      return;
    }

    setIsExecutingAction(true);
    try {
      const rfc2822Message = [
        `To: ${recipientEmail.trim()}`,
        `Subject: ${emailSubject.trim()}`,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset="UTF-8"',
        '',
        emailBody,
      ].join('\r\n');

      const raw = encodeBase64Url(rfc2822Message);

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
        throw new Error(errData?.error?.message || `Failed with status ${res.status}`);
      }

      showToast({
        title: 'Email Sent via Gmail',
        description: `Successfully sent "${emailSubject.trim()}" to ${recipientEmail.trim()}.`,
        type: 'success',
      });

      setShowComposeModal(false);
      setPendingAction(null);
      fetchGmailData();
    } catch (error: any) {
      showToast({
        title: 'Failed to Send Email',
        description: error?.message || 'An error occurred while sending the email.',
        type: 'error',
      });
    } finally {
      setIsExecutingAction(false);
    }
  };

  // Request confirmation before saving a draft (mutating operation)
  const handleRequestSaveDraft = () => {
    if (!emailSubject.trim() && !emailBody.trim()) {
      showToast({
        title: 'Empty Draft',
        description: 'Please enter a subject or message body before saving a draft.',
        type: 'warning',
      });
      return;
    }

    setPendingAction({
      type: 'create_draft',
      title: 'Confirm Creating Gmail Draft',
      description: 'This will create and save a new draft in your Gmail account.',
      details: [
        { label: 'To Recipient', value: recipientEmail.trim() || '(No recipient)' },
        { label: 'Subject', value: emailSubject.trim() || '(No Subject)' },
      ],
      confirmLabel: 'Confirm & Save Draft',
      onConfirm: executeSaveDraft,
    });
  };

  const executeSaveDraft = async () => {
    const token = getWorkspaceAccessToken();
    if (!token) return;

    setIsExecutingAction(true);
    try {
      const rfc2822Message = [
        `To: ${recipientEmail.trim()}`,
        `Subject: ${emailSubject.trim()}`,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset="UTF-8"',
        '',
        emailBody,
      ].join('\r\n');

      const raw = encodeBase64Url(rfc2822Message);

      const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/drafts', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: { raw },
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error?.message || `Status ${res.status}`);
      }

      showToast({
        title: 'Draft Saved to Gmail',
        description: `Saved draft "${emailSubject.trim() || '(No Subject)'}" in your Gmail Drafts folder.`,
        type: 'success',
      });

      setShowComposeModal(false);
      setPendingAction(null);
    } catch (error: any) {
      showToast({
        title: 'Failed to Save Draft',
        description: error?.message || 'Unable to create draft in Gmail.',
        type: 'error',
      });
    } finally {
      setIsExecutingAction(false);
    }
  };

  // Request confirmation before toggling star label (mutating operation)
  const handleRequestToggleStar = (msg: GmailMessageSummary) => {
    const isCurrentlyStarred = msg.labelIds.includes('STARRED');
    setPendingAction({
      type: 'toggle_star',
      title: isCurrentlyStarred ? 'Confirm Removing Star Label' : 'Confirm Adding Star Label',
      description: isCurrentlyStarred
        ? 'This will remove the STARRED label from this message in your Gmail account.'
        : 'This will mark this message as STARRED in your Gmail account.',
      details: [
        { label: 'Subject', value: msg.subject },
        { label: 'From', value: msg.from },
        { label: 'Label Operation', value: isCurrentlyStarred ? 'Remove STARRED' : 'Add STARRED' },
      ],
      confirmLabel: isCurrentlyStarred ? 'Remove Star' : 'Add Star',
      onConfirm: async () => {
        const token = getWorkspaceAccessToken();
        if (!token) return;
        setIsExecutingAction(true);
        try {
          const res = await fetch(
            `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}/modify`,
            {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                addLabelIds: isCurrentlyStarred ? [] : ['STARRED'],
                removeLabelIds: isCurrentlyStarred ? ['STARRED'] : [],
              }),
            }
          );
          if (!res.ok) throw new Error(`Status ${res.status}`);
          const updatedLabels = isCurrentlyStarred
            ? msg.labelIds.filter((l) => l !== 'STARRED')
            : [...msg.labelIds, 'STARRED'];

          setMessages((prev) =>
            prev.map((m) => (m.id === msg.id ? { ...m, labelIds: updatedLabels } : m))
          );
          if (selectedMessage?.id === msg.id) {
            setSelectedMessage({ ...msg, labelIds: updatedLabels });
          }
          showToast({
            title: isCurrentlyStarred ? 'Star Removed' : 'Message Starred',
            description: `Updated Gmail labels for "${msg.subject}".`,
            type: 'success',
          });
          setPendingAction(null);
        } catch (err: any) {
          showToast({
            title: 'Label Update Failed',
            description: err?.message || 'Could not modify message labels.',
            type: 'error',
          });
        } finally {
          setIsExecutingAction(false);
        }
      },
    });
  };

  // Request confirmation before moving a message to Trash (destructive operation)
  const handleRequestTrashMessage = (msg: GmailMessageSummary) => {
    setPendingAction({
      type: 'trash_message',
      title: 'Confirm Moving Message to Gmail Trash',
      description:
        'Are you sure you want to move this email to your Gmail Trash folder? You can restore it from Gmail Trash within 30 days.',
      details: [
        { label: 'Subject', value: msg.subject },
        { label: 'From', value: msg.from },
        { label: 'Date', value: msg.date },
      ],
      confirmLabel: 'Move to Trash',
      isDestructive: true,
      onConfirm: async () => {
        const token = getWorkspaceAccessToken();
        if (!token) return;
        setIsExecutingAction(true);
        try {
          const res = await fetch(
            `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}/trash`,
            {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );
          if (!res.ok) throw new Error(`Status ${res.status}`);

          setMessages((prev) => prev.filter((m) => m.id !== msg.id));
          if (selectedMessage?.id === msg.id) {
            setSelectedMessage(null);
          }
          showToast({
            title: 'Moved to Gmail Trash',
            description: `"${msg.subject}" has been moved to Trash.`,
            type: 'info',
          });
          setPendingAction(null);
        } catch (err: any) {
          showToast({
            title: 'Failed to Trash Message',
            description: err?.message || 'Could not move email to Trash.',
            type: 'error',
          });
        } finally {
          setIsExecutingAction(false);
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Header Banner */}
      <div className="bg-gradient-to-r from-[#00003c] via-[#00005a] to-indigo-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-indigo-500/30 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-amber-300 text-xs font-bold">
              <Mail className="w-3.5 h-3.5" />
              <span>Google Workspace Gmail Integration • Real-Time Citizen Inbox</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Gmail Scheme Alerts & Citizen Communication Hub
            </h1>
            <p className="text-xs sm:text-sm text-indigo-100/90 leading-relaxed">
              Connect your Google Workspace Gmail account to track official scheme notifications, send personalized eligibility reports, dispatch document checklists, and communicate directly with welfare helpdesks.
            </p>
          </div>

          {/* Connection Status / Action */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 shrink-0">
            {hasValidToken && (gmailProfile || googleUser) ? (
              <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 font-black">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-emerald-300 font-bold">
                    Gmail Connected
                  </div>
                  <div className="text-sm font-bold text-white truncate max-w-[210px]">
                    {gmailProfile?.emailAddress || googleUser?.email}
                  </div>
                  {gmailProfile && (
                    <div className="text-[11px] text-indigo-200">
                      {gmailProfile.messagesTotal.toLocaleString()} messages • {gmailProfile.threadsTotal.toLocaleString()} threads
                    </div>
                  )}
                </div>
                <button
                  onClick={handleDisconnectGmail}
                  className="p-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/30 transition-colors cursor-pointer"
                  title="Disconnect Gmail & Clear Access Token"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              /* Official Google Sign-In Button adhering to Google Identity Branding Guidelines */
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isSigningIn}
                className="flex items-center gap-3 bg-white hover:bg-slate-50 text-[#1f1f1f] font-semibold text-sm px-5 py-3 rounded-full border border-[#747775] shadow-md hover:shadow-lg transition-all cursor-pointer disabled:opacity-60"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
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
                <span>{isSigningIn ? 'Connecting to Google...' : 'Sign in with Google'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* When Not Authenticated or Token Expired after Reload */}
      {!hasValidToken ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-12 shadow-sm text-center max-w-3xl mx-auto space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center mx-auto text-[#00003c]">
            <Mail className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h2 className="text-xl sm:text-2xl font-bold text-[#00003c]">
              {googleUser
                ? 'Refresh Your In-Memory Gmail Access Token'
                : 'Connect Your Google Workspace Gmail Account'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
              {googleUser
                ? `Welcome back, ${googleUser.email}. For your security, OAuth access tokens are stored strictly in memory and never saved to browser storage. Click below to re-authorize Gmail access for this session.`
                : 'Sign in with your Google account to read scheme notifications, compose and send eligibility summaries, and manage your citizen welfare correspondence directly inside JanAI.'}
            </p>
          </div>

          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isSigningIn}
              className="flex items-center gap-3 bg-white hover:bg-slate-50 text-[#1f1f1f] font-semibold text-sm px-6 py-3 rounded-full border border-[#747775] shadow-md hover:shadow-lg transition-all cursor-pointer disabled:opacity-60"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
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
              <span>{isSigningIn ? 'Authorizing Gmail...' : 'Sign in with Google'}</span>
            </button>
          </div>

          {/* Feature Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 text-left">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#00003c]">
                <Inbox className="w-4 h-4 text-indigo-600" />
                <span>Filter Government Alerts</span>
              </div>
              <p className="text-[11px] text-slate-600">
                Automatically filters your Gmail inbox for scheme updates, DBT notifications, and Aadhaar alerts.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#00003c]">
                <Send className="w-4 h-4 text-emerald-600" />
                <span>1-Click Eligibility Report</span>
              </div>
              <p className="text-[11px] text-slate-600">
                Email your personalized eligible scheme list and required document checklist directly to yourself or family.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#00003c]">
                <ShieldCheck className="w-4 h-4 text-amber-600" />
                <span>In-Memory Security</span>
              </div>
              <p className="text-[11px] text-slate-600">
                Tokens are held strictly in memory ({GMAIL_SCOPES.length} scopes configured) with mandatory confirmation before any send or delete action.
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* Connected Gmail Workspace Interface */
        <div className="space-y-6">
          {/* Quick Scheme Email Templates Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span className="text-xs font-bold text-slate-800">
                Quick Scheme Email Templates:
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => handlePrefillSchemeReport('eligible_summary')}
                className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <BookmarkCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Email My Eligible Schemes Report</span>
              </button>

              <button
                onClick={() => handlePrefillSchemeReport('document_checklist')}
                className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-amber-600" />
                <span>Email Document Checklist</span>
              </button>

              <button
                onClick={() => handlePrefillSchemeReport('helpdesk_inquiry')}
                className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5 text-indigo-600" />
                <span>Draft Helpdesk Inquiry</span>
              </button>

              <button
                onClick={() => {
                  setRecipientEmail(gmailProfile?.emailAddress || userProfile.email || '');
                  setEmailSubject('');
                  setEmailBody('');
                  setShowComposeModal(true);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#00003c] hover:bg-[#000060] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Compose Email</span>
              </button>
            </div>
          </div>

          {/* Main Gmail Inbox & Message Viewer Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Filters, Search & Message List */}
            <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
              {/* Filter Tabs */}
              <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-1">
                <div className="flex items-center gap-1 overflow-x-auto">
                  <button
                    onClick={() => setActiveFilter('inbox')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      activeFilter === 'inbox'
                        ? 'bg-[#00003c] text-white'
                        : 'text-slate-600 hover:bg-slate-200/70'
                    }`}
                  >
                    <Inbox className="w-3.5 h-3.5" />
                    <span>Inbox</span>
                  </button>

                  <button
                    onClick={() => setActiveFilter('schemes')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      activeFilter === 'schemes'
                        ? 'bg-[#00003c] text-white'
                        : 'text-slate-600 hover:bg-slate-200/70'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Scheme Alerts</span>
                  </button>

                  <button
                    onClick={() => setActiveFilter('starred')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      activeFilter === 'starred'
                        ? 'bg-[#00003c] text-white'
                        : 'text-slate-600 hover:bg-slate-200/70'
                    }`}
                  >
                    <Star className="w-3.5 h-3.5 text-amber-500" />
                    <span>Starred</span>
                  </button>

                  <button
                    onClick={() => setActiveFilter('sent')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      activeFilter === 'sent'
                        ? 'bg-[#00003c] text-white'
                        : 'text-slate-600 hover:bg-slate-200/70'
                    }`}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Sent</span>
                  </button>
                </div>

                <button
                  onClick={fetchGmailData}
                  disabled={isLoadingMessages}
                  className="p-1.5 rounded-xl text-slate-600 hover:bg-slate-200/70 transition-colors cursor-pointer"
                  title="Refresh Gmail Messages"
                >
                  <RefreshCw className={`w-4 h-4 ${isLoadingMessages ? 'animate-spin text-[#00003c]' : ''}`} />
                </button>
              </div>

              {/* Search Bar */}
              <div className="p-3 border-b border-slate-100">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    fetchGmailData();
                  }}
                  className="relative flex items-center"
                >
                  <Search className="w-4 h-4 text-slate-400 absolute left-3" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Gmail (e.g. PM Kisan, scholarship, DBT)..."
                    className="w-full pl-9 pr-20 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00003c]"
                  />
                  <button
                    type="submit"
                    className="absolute right-1.5 px-2.5 py-1 bg-[#00003c] text-white rounded-lg text-[11px] font-bold cursor-pointer"
                  >
                    Search
                  </button>
                </form>
              </div>

              {/* Message List */}
              <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
                {isLoadingMessages ? (
                  <div className="p-10 text-center space-y-2">
                    <RefreshCw className="w-6 h-6 text-[#00003c] animate-spin mx-auto" />
                    <p className="text-xs font-semibold text-slate-600">
                      Fetching messages from Google Workspace Gmail...
                    </p>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="p-10 text-center space-y-2">
                    <Mail className="w-8 h-8 text-slate-300 mx-auto" />
                    <p className="text-xs font-bold text-slate-700">No messages found</p>
                    <p className="text-[11px] text-slate-500">
                      Try switching filters or send yourself an Eligible Schemes Report using the template button above.
                    </p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isSelected = selectedMessage?.id === msg.id;
                    const isStarred = msg.labelIds.includes('STARRED');
                    const isUnread = msg.labelIds.includes('UNREAD');

                    return (
                      <div
                        key={msg.id}
                        onClick={() => setSelectedMessage(msg)}
                        className={`p-3.5 transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                          isSelected
                            ? 'bg-indigo-50/90 border-l-4 border-l-[#00003c]'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-xs truncate ${
                                isUnread ? 'font-black text-slate-950' : 'font-semibold text-slate-700'
                              }`}
                            >
                              {msg.from.replace(/<.*>/, '').trim() || msg.from}
                            </span>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {msg.date ? new Date(msg.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''}
                            </span>
                          </div>

                          <div
                            className={`text-xs truncate ${
                              isUnread ? 'font-bold text-[#00003c]' : 'font-medium text-slate-800'
                            }`}
                          >
                            {msg.subject}
                          </div>

                          <p className="text-[11px] text-slate-500 line-clamp-2 leading-snug">
                            {msg.snippet}
                          </p>
                        </div>

                        <div className="flex flex-col items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRequestToggleStar(msg);
                            }}
                            className="p-1 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
                            title={isStarred ? 'Remove Star (requires confirmation)' : 'Star Message (requires confirmation)'}
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${
                                isStarred ? 'fill-amber-400 text-amber-500' : 'text-slate-400'
                              }`}
                            />
                          </button>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right Column: Selected Message Details */}
            <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden flex flex-col min-h-[460px]">
              {selectedMessage ? (
                <div className="flex flex-col h-full">
                  {/* Message Header */}
                  <div className="p-5 border-b border-slate-200 bg-slate-50/60 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-base sm:text-lg font-extrabold text-[#00003c] leading-snug">
                        {selectedMessage.subject}
                      </h2>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleRequestToggleStar(selectedMessage)}
                          className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1 cursor-pointer"
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              selectedMessage.labelIds.includes('STARRED')
                                ? 'fill-amber-400 text-amber-500'
                                : 'text-slate-400'
                            }`}
                          />
                          <span>{selectedMessage.labelIds.includes('STARRED') ? 'Starred' : 'Star'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const replyAddress = selectedMessage.from.match(/<([^>]+)>/)?.[1] || selectedMessage.from;
                            setRecipientEmail(replyAddress);
                            setEmailSubject(
                              selectedMessage.subject.startsWith('Re:')
                                ? selectedMessage.subject
                                : `Re: ${selectedMessage.subject}`
                            );
                            setEmailBody(
                              `\n\n--- On ${selectedMessage.date}, ${selectedMessage.from} wrote: ---\n${selectedMessage.snippet}`
                            );
                            setShowComposeModal(true);
                          }}
                          className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Reply</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRequestTrashMessage(selectedMessage)}
                          className="px-2.5 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                          <span>Trash</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                          <span className="font-bold text-slate-800">From:</span>
                          <span>{selectedMessage.from}</span>
                        </div>
                        {selectedMessage.to && (
                          <div className="text-[11px] text-slate-500 pl-5">
                            <span className="font-semibold">To:</span> {selectedMessage.to}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{selectedMessage.date}</span>
                      </div>
                    </div>

                    {/* Label Badges */}
                    {selectedMessage.labelIds.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <Tag className="w-3 h-3 text-slate-400" />
                        {selectedMessage.labelIds.map((lbl) => (
                          <span
                            key={lbl}
                            className="px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-700 font-mono text-[10px] font-semibold"
                          >
                            {lbl}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Message Body Content */}
                  <div className="p-6 flex-1 overflow-y-auto">
                    <div className="prose prose-sm max-w-none whitespace-pre-wrap text-xs sm:text-sm text-slate-800 leading-relaxed font-sans">
                      {selectedMessage.body || selectedMessage.snippet}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-12 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                    <Mail className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-700">Select an Email to Read</h3>
                  <p className="text-xs text-slate-500 max-w-sm">
                    Choose a message from your Gmail inbox on the left, or compose a new scheme eligibility report to send.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Compose Email Modal */}
      {showComposeModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 sm:p-5 bg-gradient-to-r from-[#00003c] to-indigo-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Mail className="w-5 h-5 text-amber-300" />
                <div>
                  <h3 className="text-sm sm:text-base font-bold">Compose Gmail Message</h3>
                  <p className="text-[11px] text-indigo-200">
                    Sending via {gmailProfile?.emailAddress || googleUser?.email || 'Google Workspace'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowComposeModal(false)}
                className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRequestSendEmail} className="p-5 sm:p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  To (Recipient Email)
                </label>
                <input
                  type="email"
                  required
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="citizen@example.com"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00003c]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  required
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  placeholder="JanAI Eligible Welfare Schemes Report"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00003c]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Message Body
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handlePrefillSchemeReport('eligible_summary')}
                      className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                    >
                      + Insert Scheme Report
                    </button>
                    <span>•</span>
                    <button
                      type="button"
                      onClick={() => handlePrefillSchemeReport('document_checklist')}
                      className="text-[11px] font-bold text-amber-700 hover:underline cursor-pointer"
                    >
                      + Insert Document Checklist
                    </button>
                  </div>
                </div>
                <textarea
                  rows={9}
                  required
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  placeholder="Write your message or insert a scheme report template..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00003c] font-sans leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleRequestSaveDraft}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                >
                  Save as Draft
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowComposeModal(false)}
                    className="px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-bold transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#00003c] hover:bg-[#000060] text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Review & Send</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MANDATORY Explicit Confirmation Modal for Mutating or Destructive Gmail Operations */}
      {pendingAction && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                  pendingAction.isDestructive
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {pendingAction.title}
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {pendingAction.description}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              {pendingAction.details.map((item, idx) => (
                <div key={idx} className="flex flex-col">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {item.label}
                  </span>
                  <span className="font-semibold text-slate-800 break-all">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isExecutingAction}
                onClick={() => setPendingAction(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isExecutingAction}
                onClick={pendingAction.onConfirm}
                className={`px-4 py-2 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer disabled:opacity-50 ${
                  pendingAction.isDestructive
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-[#00003c] hover:bg-[#000060]'
                }`}
              >
                {isExecutingAction ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{pendingAction.confirmLabel}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
