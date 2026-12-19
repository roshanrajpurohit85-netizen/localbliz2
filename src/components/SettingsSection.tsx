import React, { Suspense, lazy, useState } from 'react';
import { Download, LogOut, Shield, Trash2 } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { useAuth } from '../contexts/AuthContext';
import { SettingsTab } from '../routing/routes';
import type { AppPage, BusinessProfile } from '../types/business';
import { downloadTextFile } from '../utils/csv';
import {
  Badge,
  Button,
  Card,
  Modal,
  SectionHeader,
  Skeleton,
  Tabs,
} from './ds';
import { TabPanel } from './motion';

const BusinessFormPage = lazy(() =>
  import('./BusinessFormPage').then((m) => ({ default: m.BusinessFormPage }))
);
const DataConnectionsPage = lazy(() =>
  import('./DataConnectionsPage').then((m) => ({ default: m.DataConnectionsPage }))
);
const AccountSettingsPage = lazy(() =>
  import('./AccountSettingsPage').then((m) => ({ default: m.AccountSettingsPage }))
);

interface SettingsSectionProps {
  activeTab: SettingsTab;
  onChangeTab: (tab: SettingsTab) => void;
  activeProfile: BusinessProfile | null;
  savedProfiles: BusinessProfile[];
  onSubmitProfile: (profile: BusinessProfile) => void;
  onRemoveSampleData: () => void;
  onResetAllData: () => void;
  onNavigate: (page: AppPage) => void;
  onNavigatePath: (path: string) => void;
}

interface NotificationPrefs {
  marginDrop: boolean;
  worseningReviews: boolean;
  staleData: boolean;
  weeklyCheckIn: boolean;
}

const NOTIF_KEY = 'localbiz_notif_prefs_v1';

function loadNotifPrefs(): NotificationPrefs {
  try {
    const raw = localStorage.getItem(NOTIF_KEY);
    if (raw) return { marginDrop: true, worseningReviews: true, staleData: true, weeklyCheckIn: false, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return { marginDrop: true, worseningReviews: true, staleData: true, weeklyCheckIn: false };
}

export const SettingsSection: React.FC<SettingsSectionProps> = ({
  activeTab,
  onChangeTab,
  activeProfile,
  savedProfiles,
  onSubmitProfile,
  onRemoveSampleData,
  onResetAllData,
  onNavigate,
  onNavigatePath,
}) => {
  const { user, signOut, isAdmin } = useAuth();
  const [prefs, setPrefs] = useState<NotificationPrefs>(() => loadNotifPrefs());
  const [deleteAllOpen, setDeleteAllOpen] = useState(false);

  const togglePref = (key: keyof NotificationPrefs) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    try {
      localStorage.setItem(NOTIF_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const hasDemo = savedProfiles.some((p) => p.isDemo);

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      businesses: savedProfiles.map((p) => {
        // Never export session-only Google Maps reviews
        const copy = { ...p };
        if (copy.discoveredResearch) {
          copy.discoveredResearch = {
            ...copy.discoveredResearch,
            competitors: copy.discoveredResearch.competitors.map(
              ({ sessionGoogleReviews: _r, sessionReviewSummary: _s, ...rest }) => rest
            ),
          };
        }
        return copy;
      }),
    };
    downloadTextFile(
      `localbiz-export-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8'
    );
  };

  return (
    <div className="space-y-6 ds-enter">
      <SectionHeader
        eyebrow="Settings"
        title="Settings"
        description="Profile, connections, and data controls."
      />

      <Tabs
        idPrefix="settings"
        ariaLabel="Settings tabs"
        activeId={activeTab}
        onChange={onChangeTab}
        items={[
          { id: 'profile', label: 'Business profile' },
          { id: 'connections', label: 'Data connections' },
          { id: 'notifications', label: 'Notifications' },
          { id: 'security', label: 'Security' },
          { id: 'account', label: 'Account' },
        ]}
      />

      <AnimatePresence mode="wait" initial={false}>
      {activeTab === 'profile' && (
        <TabPanel key="profile" id="settings-panel-profile" labelledBy="settings-tab-profile">
        <Suspense fallback={<Skeleton className="h-96 w-full" />}>
          {activeProfile ? (
            <BusinessFormPage
              initialProfile={activeProfile}
              isEditingExisting
              onSubmitProfile={onSubmitProfile}
              onCancel={() => onNavigatePath('/home')}
            />
          ) : (
            <Card padding="md">
              <p className="text-[14px] text-[#4E5A6B]">
                No business profile yet. Start setup to add your shop.
              </p>
              <div className="pt-3">
                <Button variant="primary" onClick={() => onNavigatePath('/onboarding')}>
                  Add my business
                </Button>
              </div>
            </Card>
          )}
        </Suspense>
        </TabPanel>
      )}

      {activeTab === 'connections' && (
        <TabPanel key="connections" id="settings-panel-connections" labelledBy="settings-tab-connections">
        <Suspense fallback={<Skeleton className="h-64 w-full" />}>
          <DataConnectionsPage embedded />
        </Suspense>
        </TabPanel>
      )}

      {activeTab === 'notifications' && (
        <TabPanel key="notifications" id="settings-panel-notifications" labelledBy="settings-tab-notifications">
        <Card padding="md" className="space-y-4 max-w-2xl">
          <div className="space-y-1">
            <h2 className="text-[16px] font-semibold text-[#0C1420]">In-app alert preferences</h2>
            <p className="text-[14px] text-[#566374]">
              Saved in this browser. Email and WhatsApp push delivery are not yet enabled.
            </p>
          </div>
          <div className="divide-y divide-[#E3E8E3]">
            {[
              {
                key: 'marginDrop' as const,
                title: 'Profit margin drop',
                note: 'Highlight when a newly logged month shows lower profit than the prior month.',
              },
              {
                key: 'worseningReviews' as const,
                title: 'Worsening customer feedback',
                note: 'Flag any of the 9 customer themes when recent negative notes increase.',
              },
              {
                key: 'staleData' as const,
                title: 'Outdated numbers or competitor scans',
                note: 'Remind you when no monthly update has been logged for over 30 days.',
              },
              {
                key: 'weeklyCheckIn' as const,
                title: 'Weekly check-in reminder',
                note: 'Show a gentle reminder to review open tasks at the start of the week.',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="py-3.5 flex items-start justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-0.5 text-left">
                  <div className="text-[14px] font-medium text-[#0C1420]">{item.title}</div>
                  <div className="text-[12px] text-[#566374]">{item.note}</div>
                </div>
                <input
                  type="checkbox"
                  checked={prefs[item.key]}
                  onChange={() => togglePref(item.key)}
                  className="mt-1 h-4 w-4 accent-[#0C1420] cursor-pointer"
                />
              </label>
            ))}
          </div>
        </Card>
        </TabPanel>
      )}

      {activeTab === 'security' && (
        <TabPanel key="security" id="settings-panel-security" labelledBy="settings-tab-security">
        <div className="space-y-4 max-w-2xl">
          <Card padding="md" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[16px] font-semibold text-[#0C1420]">Sign-in status</h2>
              <Badge variant={user ? 'success' : 'neutral'}>
                {user ? 'Signed in with Google' : 'Guest mode (this browser)'}
              </Badge>
            </div>
            <p className="text-[14px] text-[#566374]">
              {user
                ? `Signed in as ${user.email}. Your saved business records are stored privately under your account ID.`
                : 'You are not signed in. Your numbers are saved only in this browser until you sign in with Google.'}
            </p>
            <div className="pt-1">
              {user ? (
                <Button
                  variant="secondary"
                  onClick={() => void signOut().then(() => onNavigatePath('/'))}
                >
                  <LogOut className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Sign out</span>
                </Button>
              ) : (
                <Button variant="primary" onClick={() => onNavigatePath('/signin')}>
                  Sign in with Google
                </Button>
              )}
            </div>
          </Card>

          <Card padding="md" className="space-y-2">
            <div className="inline-flex items-center gap-2 text-[16px] font-semibold text-[#0C1420]">
              <Shield className="w-4 h-4 text-[#0C7A6E]" strokeWidth={1.75} aria-hidden="true" />
              <span>Data isolation &amp; review privacy</span>
            </div>
            <ul className="space-y-1.5 text-[14px] text-[#566374]">
              <li>· Per-owner database rules prevent any other user from reading your business records.</li>
              <li>· Verbatim Google Maps review snippets stay strictly in browser memory for the current session and are never saved or sent to the AI assistant.</li>
              <li>· Private API keys stay on the server and are never exposed to the browser.</li>
            </ul>
          </Card>
        </div>
        </TabPanel>
      )}

      {activeTab === 'account' && (
        <TabPanel key="account" id="settings-panel-account" labelledBy="settings-tab-account">
        <div className="space-y-6">
          <Card padding="md" className="space-y-4">
            <h2 className="text-[16px] font-semibold text-[#0C1420]">Your data controls</h2>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" onClick={handleExportJson}>
                <Download className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Export JSON backup</span>
              </Button>
              {hasDemo && (
                <Button variant="secondary" onClick={onRemoveSampleData}>
                  Remove sample data
                </Button>
              )}
              <Button variant="destructive" onClick={() => setDeleteAllOpen(true)}>
                <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Delete local data</span>
              </Button>
              {isAdmin && (
                <Button variant="ghost" onClick={() => onNavigatePath('/admin')}>
                  Open admin console
                </Button>
              )}
            </div>
          </Card>

          <Suspense fallback={<Skeleton className="h-64 w-full" />}>
            <AccountSettingsPage
              savedProfiles={savedProfiles}
              onNavigate={onNavigate}
              onResetAllData={onResetAllData}
            />
          </Suspense>
        </div>
        </TabPanel>
      )}
      </AnimatePresence>

      <Modal
        open={deleteAllOpen}
        onClose={() => setDeleteAllOpen(false)}
        title="Delete all local workspace data?"
        description="This clears saved profiles, tasks, and notes stored in this browser."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteAllOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setDeleteAllOpen(false);
                onResetAllData();
              }}
            >
              Delete everything
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-[#566374]">
          Download a JSON backup first if you want a copy of your records.
        </p>
      </Modal>
    </div>
  );
};
