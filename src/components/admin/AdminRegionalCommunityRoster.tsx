import type { PostgrestError } from '@supabase/supabase-js';
import { Link } from 'react-router-dom';
import type { AdminRegionalCommunityRosterMember } from '../../lib/admin';
import { isMissingAdminRpc } from '../../lib/adminRpc';
import { pluralCount } from '../../lib/format';
import { getOptionalQueryErrorMessage } from '../../lib/queryError';
import { useAdminRegionalCommunityRoster } from '../../hooks/useAdmin';
import AdminFormDialog from './AdminFormDialog';
import { adminUserPath } from './adminPaths';

type Props = {
  communityId: string;
  onClose: () => void;
};

function formatDay(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { dateStyle: 'medium' });
}

function grainLabel(grain: string): string {
  if (grain === 'us_state') return 'US state';
  if (grain === 'country') return 'Country';
  return grain.replace(/_/g, ' ');
}

function memberMeta(member: AdminRegionalCommunityRosterMember): string {
  const parts = [member.share_posts ? 'Sharing posts' : 'Posts private'];
  if (member.posts_7d > 0) parts.push(`${member.posts_7d} posts in 7d`);
  else parts.push('No posts in 7d');
  const when = formatDay(member.joined_at);
  if (when) parts.push(when);
  return parts.join(' · ');
}

export default function AdminRegionalCommunityRoster({ communityId, onClose }: Props) {
  const query = useAdminRegionalCommunityRoster(communityId);
  const roster = query.data ?? null;
  const missing = Boolean(
    query.error
    && typeof query.error === 'object'
    && isMissingAdminRpc(query.error as PostgrestError, 'admin_get_regional_community_roster'),
  );
  const error = missing
    ? null
    : getOptionalQueryErrorMessage(query.error, 'Could not load this community.');

  const sharing = roster?.members.filter((member) => member.share_posts).length ?? 0;

  return (
    <AdminFormDialog open onClose={onClose} title={roster?.label ?? 'Community'} wide>
      {query.isLoading && !roster ? <p className="admin-muted">Loading members…</p> : null}
      {missing ? (
        <p className="admin-muted">Apply migration 254 to open a community’s members.</p>
      ) : null}
      {error ? <p className="admin-error">{error}</p> : null}

      {roster ? (
        <>
          <p className="admin-muted admin-club-roster-meta">
            {grainLabel(roster.grain)}
            {' · '}
            {pluralCount(roster.members.length, 'member')}
            {' · '}
            {pluralCount(sharing, 'sharing posts', 'sharing posts')}
          </p>
          {roster.members.length === 0 ? (
            <p className="admin-muted">No members.</p>
          ) : (
            <ul className="admin-user-rel-list admin-live-list">
              {roster.members.map((member) => {
                const to = adminUserPath({ id: member.id, username: member.username });
                if (!to) return null;
                return (
                  <li key={member.id}>
                    <Link to={to} className="admin-user-rel-row">
                      <span className="admin-user-rel-main">
                        <span className="admin-user-rel-title">@{member.username}</span>
                        <span className="admin-user-rel-meta">{memberMeta(member)}</span>
                      </span>
                      <span className="admin-user-rel-go">User</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      ) : null}
    </AdminFormDialog>
  );
}
