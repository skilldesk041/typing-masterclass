import LandingManager from '../../components/admin/LandingManager';
import { useSearchParams } from 'react-router-dom';
import {
  FiActivity,
  FiAlertTriangle,
  FiBell,
  FiCode,
  FiCreditCard,
  FiDatabase,
  FiDroplet,
  FiGrid,
  FiHome,
  FiLink,
  FiShield,
  FiSliders,
  FiUser,
} from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import Seo from '../../components/Seo';
import AccountOverview from '../../components/admin/profile/AccountOverview';
import PersonalProfileForm from '../../components/admin/profile/PersonalProfileForm';
import InstituteProfileForm from '../../components/admin/profile/InstituteProfileForm';
import AccountSecurityCenter from '../../components/admin/profile/AccountSecurityCenter';
import BrandingStudio from '../../components/admin/profile/BrandingStudio';
import PaymentSettingsTab from '../../components/admin/profile/PaymentSettingsTab';
import ConnectedAccountsTab from '../../components/admin/profile/ConnectedAccountsTab';
import NotificationPrefsTab from '../../components/admin/profile/NotificationPrefsTab';
import ApplicationPrefsTab from '../../components/admin/profile/ApplicationPrefsTab';
import AccountActivityTab from '../../components/admin/profile/AccountActivityTab';
import DataPrivacyTab from '../../components/admin/profile/DataPrivacyTab';
import DangerZoneTab from '../../components/admin/profile/DangerZoneTab';
import DeveloperProfileSettings from '../../components/admin/profile/DeveloperProfileSettings';
import '../../components/admin/profile/profile.css';

const TABS = [
  { id: 'overview', label: 'Overview', icon: FiGrid },
  { id: 'personal', label: 'Personal Profile', icon: FiUser },
  { id: 'institute', label: 'Institute Profile', icon: FiHome },
  { id: 'security', label: 'Security', icon: FiShield },
  { id: 'branding', label: 'Branding Studio', icon: FiDroplet },
  { id: 'landing', label: 'Landing Page', icon: FiHome },
  { id: 'developer', label: 'Developer Page', icon: FiCode },
  { id: 'payments', label: 'Payment Settings', icon: FiCreditCard },
  { id: 'connected', label: 'Connected Accounts', icon: FiLink },
  { id: 'notifications', label: 'Notifications', icon: FiBell },
  { id: 'preferences', label: 'Preferences', icon: FiSliders },
  { id: 'activity', label: 'Activity & Audit', icon: FiActivity },
  { id: 'privacy', label: 'Data & Privacy', icon: FiDatabase },
  { id: 'danger', label: 'Danger Zone', icon: FiAlertTriangle, danger: true },
];

// Backward-compatible URL aliases (?tab=profile -> overview, ?tab=payment -> payments)
function normalizeTab(raw) {
  if (!raw || raw === 'profile') return 'overview';
  if (raw === 'payment') return 'payments';
  return TABS.some(t => t.id === raw) ? raw : 'overview';
}

export default function AdminProfile() {
  const { user, userData, institute, changePassword, updateInstitute, logout } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = normalizeTab(searchParams.get('tab'));

  const goTab = (id) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', id);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="apc-root fade-in">
      <Seo title="Account & Institute Management — Z Typers Admin" />

      <div className="apc-header">
        <div>
          <h1 className="apc-title">Account &amp; Institute Center</h1>
          <p className="apc-sub">
            {institute?.name || 'My Institute'} &middot; Manage profile, security, branding, payments, and preferences.
          </p>
        </div>
      </div>

      {/* Horizontal Scrollable Tabs */}
      <nav className="apc-tabs-wrap" aria-label="Account management sections">
        {TABS.map(t => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => goTab(t.id)}
              className={`apc-tab ${isActive ? 'active' : ''} ${t.danger ? 'danger' : ''}`}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </nav>

      {/* Active Tab Content */}
      {activeTab === 'overview' && (
        <AccountOverview user={user} userData={userData} institute={institute} onGoTab={goTab} />
      )}
      {activeTab === 'personal' && (
        <PersonalProfileForm user={user} userData={userData} />
      )}
      {activeTab === 'institute' && (
        <InstituteProfileForm user={user} userData={userData} institute={institute} updateInstitute={updateInstitute} />
      )}
      {activeTab === 'security' && (
        <AccountSecurityCenter user={user} userData={userData} changePassword={changePassword} />
      )}
      {activeTab === 'branding' && (
        <BrandingStudio user={user} userData={userData} institute={institute} updateInstitute={updateInstitute} />
      )}
      {activeTab === 'landing' && <LandingManager user={user} userData={userData} />}
      {activeTab === 'developer' && (
        <DeveloperProfileSettings user={user} userData={userData} />
      )}
      {activeTab === 'payments' && (
        <PaymentSettingsTab user={user} userData={userData} updateInstitute={updateInstitute} />
      )}
      {activeTab === 'connected' && (
        <ConnectedAccountsTab user={user} />
      )}
      {activeTab === 'notifications' && (
        <NotificationPrefsTab user={user} userData={userData} />
      )}
      {activeTab === 'preferences' && (
        <ApplicationPrefsTab user={user} userData={userData} />
      )}
      {activeTab === 'activity' && (
        <AccountActivityTab userData={userData} />
      )}
      {activeTab === 'privacy' && (
        <DataPrivacyTab user={user} userData={userData} institute={institute} />
      )}
      {activeTab === 'danger' && (
        <DangerZoneTab user={user} userData={userData} updateInstitute={updateInstitute} logout={logout} />
      )}
    </div>
  );
}
