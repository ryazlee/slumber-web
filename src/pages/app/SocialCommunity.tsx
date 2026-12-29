import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../../components/Avatar';
import EntityMessageBoard from '../../components/EntityMessageBoard';
import PlaceConfirmPopup from '../../components/PlaceConfirmPopup';
import PostList from '../../components/PostList';
import UserListRowsSkeleton from '../../components/UserListRowsSkeleton';
import { useAuth } from '../../context/AuthContext';
import {
  useCommunityFeed,
  useCommunityMembers,
  useCommunityMutations,
  useCommunityState,
} from '../../hooks/useCommunity';
import {
  useAcceptFriendRequest,
  useCancelFriendRequest,
  useDeclineFriendRequest,
  useSendFriendRequest,
} from '../../hooks/useSocial';
import type { CommunityMember } from '../../lib/community';
import { getQueryErrorMessage } from '../../lib/queryError';

type InnerTab = 'people' | 'feed' | 'board';

function memberMeta(member: CommunityMember, currentUserId: string | undefined): string | null {
  const parts: string[] = [];
  if (member.userId === currentUserId) parts.push('You');
  else if (member.friendStatus !== 'friends') parts.push('Not friends yet');
  if (!member.sharePosts) parts.push('posts private');
  return parts.length > 0 ? parts.join(' · ') : null;
}

function MemberRow({
  member,
  currentUserId,
}: {
  member: CommunityMember;
  currentUserId: string | undefined;
}) {
  const sendMutation = useSendFriendRequest();
  const cancelMutation = useCancelFriendRequest();
  const acceptMutation = useAcceptFriendRequest();
  const declineMutation = useDeclineFriendRequest();
  const busy = sendMutation.isPending || cancelMutation.isPending
    || acceptMutation.isPending || declineMutation.isPending;
  const isSelf = member.userId === currentUserId;
  const meta = memberMeta(member, currentUserId);

  return (
    <div className="social-row social-row--request">
      <Link to={`/profile/${member.userId}`} className="social-row-link">
        <Avatar
          userId={member.userId}
          username={member.username}
          avatarUrl={member.avatarUrl}
          userRoles={member.userRoles}
        />
        <span className="social-row-main">
          <span className="social-row-title">@{member.username}</span>
          {meta ? <span className="social-row-meta">{meta}</span> : null}
        </span>
      </Link>
      {!isSelf ? (
        <div className="social-row-actions">
          {member.friendStatus === 'none' ? (
            <button
              type="button"
              className="social-btn"
              disabled={busy}
              onClick={() => sendMutation.mutate(member.userId)}
            >
              {sendMutation.isPending ? 'Sending…' : 'Add'}
            </button>
          ) : null}
          {member.friendStatus === 'request_sent' ? (
            <button
              type="button"
              className="social-btn social-btn--ghost"
              disabled={busy}
              onClick={() => cancelMutation.mutate(member.userId)}
            >
              {cancelMutation.isPending ? 'Canceling…' : 'Pending'}
            </button>
          ) : null}
          {member.friendStatus === 'request_received' ? (
            <>
              <button
                type="button"
                className="social-btn social-btn--ghost"
                disabled={busy}
                onClick={() => declineMutation.mutate(member.userId)}
              >
                Decline
              </button>
              <button
                type="button"
                className="social-btn"
                disabled={busy}
                onClick={() => acceptMutation.mutate(member.userId)}
              >
                {acceptMutation.isPending ? 'Accepting…' : 'Accept'}
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default function SocialCommunity() {
  const { user } = useAuth();
  const stateQuery = useCommunityState(Boolean(user?.id));
  const { setSharePosts, clearPlace } = useCommunityMutations();
  const state = stateQuery.data;
  const inCommunity = Boolean(state?.communityId) && !state?.needsReconfirm;
  const [inner, setInner] = useState<InnerTab>('people');
  const [placeOpen, setPlaceOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const membersQuery = useCommunityMembers(inCommunity);
  const feed = useCommunityFeed(inCommunity && inner === 'feed');

  const members = membersQuery.data ?? [];
  const filteredMembers = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    if (!needle) return members;
    return members.filter((member) => member.username.toLowerCase().includes(needle));
  }, [members, searchQuery]);

  const mentionUsers = useMemo(
    () => members.map((member) => ({ id: member.userId, username: member.username })),
    [members],
  );

  const handleShare = (share: boolean) => {
    setActionError(null);
    void setSharePosts.mutateAsync(share).catch((err: unknown) => {
      setActionError(getQueryErrorMessage(err, 'Could not update sharing.'));
    });
  };

  const handleLeave = () => {
    const place = state?.communityLabel ?? 'this community';
    if (!window.confirm(`Leave community?\n\nYou will leave ${place}. People there will no longer see you on the member list.`)) {
      return;
    }
    setActionError(null);
    void clearPlace.mutateAsync().catch((err: unknown) => {
      setActionError(getQueryErrorMessage(err, 'Could not leave.'));
    });
  };

  if (stateQuery.isLoading && !state) return <UserListRowsSkeleton rows={4} />;

  if (stateQuery.isError && !state) {
    return (
      <p className="admin-error">
        {getQueryErrorMessage(stateQuery.error, 'Couldn’t load your community.')}
      </p>
    );
  }

  if (!inCommunity) {
    return (
      <>
        <section className="community-join">
          <h2>{state?.needsReconfirm ? 'Confirm your place again' : 'Find your community'}</h2>
          <p className="app-muted">
            {state?.needsReconfirm
              ? 'Communities changed. Confirm a country or US state to rejoin.'
              : 'Confirm a country, or a US state, to join that community. This is not an address. You can skip and stay out.'}
          </p>
          <button type="button" className="social-btn" onClick={() => setPlaceOpen(true)}>
            Confirm your place
          </button>
        </section>
        <PlaceConfirmPopup
          open={placeOpen}
          onClose={() => setPlaceOpen(false)}
          currentPlaceId={state?.confirmedPlaceId}
        />
      </>
    );
  }

  return (
    <>
      <div className="community-identity">
        <div>
          <h2>{state?.communityLabel}</h2>
          {membersQuery.isLoading && members.length === 0 ? null : (
            <p className="app-muted">
              {members.length === 1 ? '1 member' : `${members.length} members`}
            </p>
          )}
        </div>
        <div className="community-identity-actions">
          <button type="button" className="social-btn social-btn--ghost" onClick={() => setPlaceOpen(true)}>
            Change place
          </button>
          <button type="button" className="social-btn social-btn--ghost" onClick={handleLeave}>
            Leave
          </button>
        </div>
      </div>

      <div className="community-inner-tabs" role="tablist" aria-label="Community sections">
        {([
          ['people', 'People'],
          ['feed', 'Feed'],
          ['board', 'Board'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={inner === key}
            className={`community-inner-tab${inner === key ? ' is-active' : ''}`}
            onClick={() => setInner(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {actionError ? <p className="admin-error">{actionError}</p> : null}

      {inner === 'people' ? (
        <section className="community-people">
          <div className="community-share-card">
            <div className="community-share-copy">
              <p className="community-share-title">Share posts</p>
              <p className="app-muted">
                Members can see your nights on the community feed. Off until you turn it on.
              </p>
              <p className="community-share-hint">
                Private nights stay hidden. Friends still see your posts the way they do today.
              </p>
            </div>
            <label className="community-share-toggle">
              <input
                type="checkbox"
                checked={Boolean(state?.sharePosts)}
                disabled={setSharePosts.isPending}
                onChange={(event) => handleShare(event.target.checked)}
                aria-label="Share my posts with this community"
              />
            </label>
          </div>

          <label className="community-people-search">
            <input
              className="community-search-input"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search people"
              aria-label="Search people"
            />
          </label>

          <div className="community-people-head">
            <h3>People</h3>
            {members.length > 0 ? (
              <span className="app-muted">
                {members.length === 1 ? '1 member' : `${members.length} members`}
              </span>
            ) : null}
          </div>

          {membersQuery.isLoading && members.length === 0 ? (
            <UserListRowsSkeleton rows={4} />
          ) : membersQuery.isError ? (
            <p className="admin-error">Could not load people.</p>
          ) : filteredMembers.length === 0 ? (
            <p className="app-muted">
              {searchQuery.trim()
                ? `No people matching "${searchQuery.trim()}"`
                : 'No one else is here yet. When other people confirm this place, they will show up here.'}
            </p>
          ) : (
            <div className="social-list">
              {filteredMembers.map((member) => (
                <MemberRow key={member.userId} member={member} currentUserId={user?.id} />
              ))}
            </div>
          )}
        </section>
      ) : null}

      {inner === 'feed' ? (
        <section className="community-feed">
          <p className="app-muted community-feed-hint">
            Only posts members chose to share with this community.
          </p>
          <PostList
            posts={feed.posts}
            loading={feed.loading}
            loadingMore={feed.loadingMore}
            error={feed.error}
            hasMore={feed.hasMore}
            onLoadMore={feed.loadMore}
            onPatchPost={feed.patchPost}
            emptyMessage="No shared posts yet. Nights appear here when members share posts with this community."
          />
        </section>
      ) : null}

      {inner === 'board' && state?.communityId && user?.id ? (
        <div className="social-club-board">
          <EntityMessageBoard
            entityType="community"
            entityId={state.communityId}
            currentUserId={user.id}
            mentionUsers={mentionUsers}
            canCompose
            defaultOpen
            title="Board"
          />
        </div>
      ) : null}

      <PlaceConfirmPopup
        open={placeOpen}
        onClose={() => setPlaceOpen(false)}
        currentPlaceId={state?.confirmedPlaceId}
      />
    </>
  );
}
