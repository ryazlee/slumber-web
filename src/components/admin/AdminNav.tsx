import { NavLink } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { useAdminTagSuggestions } from '../../hooks/useAdmin';
import { useAdminDevThreads } from '../../hooks/useAdminDevMessages';
import { countWaitingDevThreads } from '../../lib/devMessages';

export type AdminNavItem = {
  to: string;
  label: string;
  end?: boolean;
  badge?: number;
  /** Reports stay red. Other queues use the accent badge. */
  badgeTone?: 'alert' | 'accent';
};

export type AdminNavGroup = {
  label: string;
  items: AdminNavItem[];
};

export const ADMIN_PAGE_TITLES: Record<string, string> = {
  '/admin': 'Engagement',
  '/admin/summary': 'Summary',
  '/admin/tag-usage': 'Tag usage',
  '/admin/dreams': 'Dreams',
  '/admin/posts': 'Posts',
  '/admin/sleep-sources': 'Sleep sources',
  '/admin/reports': 'Reports',
  '/admin/users': 'Users',
  '/admin/community': 'Clubs',
  '/admin/communities': 'Communities',
  '/admin/challenges': 'Challenges',
  '/admin/races': 'Slumber challenges',
  '/admin/premium': 'Premium',
  '/admin/notify': 'Notify',
  '/admin/messages': 'Messages',
  '/admin/campaigns': 'Campaigns',
  '/admin/app-update': 'App update',
  '/admin/configure/tags': 'Tag catalog',
  '/admin/configure/roles': 'Roles',
};

function buildAdminNavGroups(
  pendingReports = 0,
  pendingTags = 0,
  waitingMessages = 0,
): AdminNavGroup[] {
  return [
    {
      label: 'Engagement',
      items: [
        { to: '/admin', label: 'Overview', end: true },
        { to: '/admin/summary', label: 'Summary' },
      ],
    },
    {
      label: 'People',
      items: [
        { to: '/admin/users', label: 'Users' },
        { to: '/admin/posts', label: 'Posts' },
        { to: '/admin/sleep-sources', label: 'Sleep sources' },
        { to: '/admin/tag-usage', label: 'Tag usage' },
        { to: '/admin/dreams', label: 'Dreams' },
        { to: '/admin/community', label: 'Clubs' },
        { to: '/admin/communities', label: 'Communities' },
        { to: '/admin/challenges', label: 'Challenges' },
      ],
    },
    {
      label: 'Tools',
      items: [
        { to: '/admin/notify', label: 'Notify' },
        {
          to: '/admin/messages',
          label: 'Messages',
          badge: waitingMessages > 0 ? waitingMessages : undefined,
          badgeTone: 'accent',
        },
        { to: '/admin/campaigns', label: 'Campaigns' },
        { to: '/admin/app-update', label: 'App update' },
        {
          to: '/admin/reports',
          label: 'Reports',
          badge: pendingReports > 0 ? pendingReports : undefined,
        },
          { to: '/admin/races', label: 'Slumber challenges' },
        { to: '/admin/premium', label: 'Premium' },
        {
          to: '/admin/configure/tags',
          label: 'Tag catalog',
          badge: pendingTags > 0 ? pendingTags : undefined,
          badgeTone: 'accent',
        },
        { to: '/admin/configure/roles', label: 'Roles' },
      ],
    },
  ];
}

function navLinkClass({ isActive }: { isActive: boolean }) {
  return `admin-nav-link${isActive ? ' admin-nav-link--active' : ''}`;
}

type Props = {
  onNavigate?: () => void;
};

export default function AdminNav({ onNavigate }: Props) {
  const { metrics } = useAdmin();
  const suggestionsQuery = useAdminTagSuggestions();
  const threadsQuery = useAdminDevThreads();
  const pendingReports = (metrics?.pending_post_reports ?? 0) + (metrics?.pending_comment_reports ?? 0);
  const pendingTags = suggestionsQuery.data?.length ?? 0;
  const waitingMessages = countWaitingDevThreads(threadsQuery.data ?? []);
  const groups = buildAdminNavGroups(pendingReports, pendingTags, waitingMessages);

  return (
    <nav className="admin-nav" aria-label="Admin sections">
      {groups.map((group) => (
        <div key={group.label} className="admin-nav-group">
          <p className="admin-nav-label">{group.label}</p>
          <ul className="admin-nav-list">
            {group.items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={navLinkClass}
                  onClick={onNavigate}
                >
                  <span>{item.label}</span>
                  {item.badge != null ? (
                    <span className={item.badgeTone === 'accent' ? 'admin-nav-badge admin-nav-badge--accent' : 'admin-nav-badge'}>
                      {item.badge}
                    </span>
                  ) : null}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
