import { Link } from 'react-router-dom';
import { formatMins, formatSleepDate, timeAgo } from '../lib/format';
import { hasVisiblePrBadges } from '../lib/pr';
import { hasVisibleSleepBuddies, sleepBuddiesForViewer } from '../lib/sleepBuddiesDisplay';
import { useAuth } from '../context/AuthContext';
import { useMentionProfilePress } from '../hooks/useMentionProfilePress';
import { usePostSocialPatch, useSleepPostDisplay } from '../hooks/useSleepPostDisplay';
import type { SleepPost } from '../lib/types';
import ManualLogSleepBlock from './ManualLogSleepBlock';
import PersonalRecordBadges from './PersonalRecordBadges';
import PostPhotoGallery from './PostPhotoGallery';
import MentionText from './MentionText';
import PostDreamBlock from './post/PostDreamBlock';
import PostVibe from './post/PostVibe';
import PostStageMetrics from './post/PostStageMetrics';
import SleepLatencyNote from './post/SleepLatencyNote';
import PostSocial, { type PostSocialPatch } from './PostSocial';
import SessionKindChip from './SessionKindChip';
import SessionTimelines from './SessionTimelines';
import PostTagList from './PostTagList';
import SleepBuddiesRow from './SleepBuddiesRow';
import UserLink from './UserLink';

type SleepPostCardProps = {
  post: SleepPost;
  showAuthor?: boolean;
  clickable?: boolean;
  isLatestPost?: boolean;
  stacked?: boolean;
  defaultCommentsOpen?: boolean;
  onSocialPatch?: (postId: string, patch: PostSocialPatch) => void;
};

export default function SleepPostCard({
  post,
  showAuthor = true,
  clickable = true,
  isLatestPost = false,
  stacked = false,
  defaultCommentsOpen = false,
  onSocialPatch,
}: SleepPostCardProps) {
  const { user } = useAuth();
  const handleMentionPress = useMentionProfilePress();
  const {
    isManual,
    canReadDream,
    isSplitSessions,
    showWearableSleep,
    displayTitle,
    footerDeviceLabel,
  } = useSleepPostDisplay(post);

  const handleSocialPatch = usePostSocialPatch(post.id, onSocialPatch);
  const visibleBuddies = sleepBuddiesForViewer(post, user?.id);

  const metaParts = [
    formatSleepDate(post.sleepDate),
    timeAgo(post.createdAt),
    post.locationLabel ? `📍 ${post.locationLabel}` : null,
  ].filter(Boolean);

  const scheduleParts = [
    !isSplitSessions && post.bedtime !== '—' ? `${post.bedtime} → ${post.wakeTime}` : null,
    post.inBedMinutes > 0 ? `${formatMins(post.inBedMinutes)} in bed` : null,
  ].filter(Boolean);

  const postDetailLabel = `View post: ${displayTitle}`;

  return (
    <article className={`post-card${clickable ? ' post-card--clickable' : ''}${isLatestPost ? ' post-card--latest' : ''}`}>
      <header className="post-card-header">
        {showAuthor && (
          <div className="post-card-author" data-post-interactive>
            <UserLink
              userId={post.userId}
              username={post.username}
              avatarUrl={post.avatarUrl}
              userRoles={post.userRoles}
              isPremium={post.isPremium}
              showAvatar
              avatarSize="md"
              className="post-author-link"
            />
            {post.isPrivate ? <span className="post-badge">Private</span> : null}
          </div>
        )}
        {!showAuthor && post.isPrivate ? (
          <div className="post-card-meta">
            <span className="post-badge">Private</span>
          </div>
        ) : null}
      </header>

      <p className="post-meta-strip">{metaParts.join(' · ')}</p>

      <h2 className="post-title">{displayTitle}</h2>

      {hasVisiblePrBadges(post) && !isManual ? (
        <PersonalRecordBadges post={post} />
      ) : null}

      {isManual ? (
        <ManualLogSleepBlock post={post} />
      ) : showWearableSleep ? (
        <div className="post-hypno-wrap">
          <div className="post-sleep-hero">
            <div className="post-sleep-hero-lead">
              <div className="post-sleep-hero-main">
                <span className="post-sleep-duration">{formatMins(post.asleepMinutes)}</span>
                <SessionKindChip kind={post.sessionKind} stacked={stacked} />
              </div>
              {post.sleepLatencySeconds != null ? (
                <SleepLatencyNote seconds={post.sleepLatencySeconds} variant="card" />
              ) : null}
            </div>
            {post.vibe ? <PostVibe vibe={post.vibe} /> : null}
          </div>

          {scheduleParts.length > 0 ? (
            <p className="post-schedule-meta">{scheduleParts.join(' · ')}</p>
          ) : null}

          <SessionTimelines post={post} variant="card" />

          <PostStageMetrics data={post} scrollable />
        </div>
      ) : null}

      <PostTagList tags={post.tags} isOwnPost={user?.id === post.userId} />

      {post.notes ? (
        <p className="post-notes">
          <MentionText onMentionPress={handleMentionPress}>{post.notes}</MentionText>
        </p>
      ) : null}

      <PostDreamBlock
        dreamLog={post.dreamLog ?? ''}
        dreamMood={post.dreamMood}
        canReadDream={canReadDream}
        blurDream={post.blurDream}
        variant="feed"
        onMentionPress={handleMentionPress}
      />

      {(post.photoUrls?.length ?? 0) > 0 ? (
        <div data-post-interactive>
          <PostPhotoGallery post={post} variant="feed" />
        </div>
      ) : null}

      {hasVisibleSleepBuddies(post, user?.id) ? (
        <SleepBuddiesRow buddies={visibleBuddies} variant="card" />
      ) : null}

      <div data-post-interactive>
        <PostSocial
          postId={post.id}
          kudosCount={post.kudosCount}
          hasKudoed={post.hasKudoed}
          commentCount={post.commentCount}
          sourceDevice={footerDeviceLabel}
          defaultCommentsOpen={defaultCommentsOpen}
          onPatch={handleSocialPatch}
        />
      </div>

      {clickable ? (
        <Link
          to={`/post/${post.id}`}
          className="post-card-stretch-link"
          aria-label={postDetailLabel}
          tabIndex={-1}
        />
      ) : null}
    </article>
  );
}
