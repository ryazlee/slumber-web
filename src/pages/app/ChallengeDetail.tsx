import { useMemo } from 'react';
import ChallengeDetailSkeleton from '../../components/ChallengeDetailSkeleton';
import { Link, useParams } from 'react-router-dom';
import ChallengeContributionsByDay from '../../components/ChallengeContributionsByDay';
import ChallengeGraceCountdown from '../../components/ChallengeGraceCountdown';
import ChallengeProgressRow from '../../components/ChallengeProgressRow';
import EntityMessageBoard from '../../components/EntityMessageBoard';
import UserLink from '../../components/UserLink';
import { useAuth } from '../../context/AuthContext';
import {
  useChallenge,
  useChallengeContributions,
  useChallengeProgress,
} from '../../hooks/useChallenges';
import { useFriends } from '../../hooks/useSocial';
import { buildSplitBarsByUser } from '../../lib/challengeProgressBar';
import { rankBySleepProgress, sortDrawingRoster } from '../../lib/challengeRank';
import { challengeHasOfficiallyStarted, challengeScheduleChip } from '../../lib/challengeSections';
import {
  formatChallengeStatus,
  goalHours,
  pluralCount,
  PENDING_COMPLETION_BANNER_PREFIX,
  PENDING_COMPLETION_BANNER_PREFIX_GOAL_HIT,
  PENDING_COMPLETION_BANNER_SUFFIX,
} from '../../lib/format';
import ChallengeKindChip from '../../components/ChallengeKindChip';
import CollapsibleSection from '../../components/CollapsibleSection';
import DrawingReferralsSection from '../../components/DrawingReferralsSection';
import {
  drawingEntriesCountLabel,
  drawingEntriesFactsLine,
  drawingPrizeImageUrls,
  drawingHowItWorksLine,
  drawingPeopleFromRoster,
  drawingReferralCountsLine,
  drawingReferralsEnabled,
  drawingSponsorLogoUrl,
  summarizeDrawingStatus,
} from '../../lib/drawing';

const PROGRESS_STATUSES = new Set(['active', 'pending_completion', 'completed']);

export default function ChallengeDetail() {
  const { user } = useAuth();
  const currentUserId = user?.id ?? null;
  const { id } = useParams<{ id: string }>();

  const challengeQuery = useChallenge(id);
  const challenge = challengeQuery.data;
  const showProgress = challenge ? PROGRESS_STATUSES.has(challenge.status) : false;

  const progressQuery = useChallengeProgress(id, showProgress);
  const contributionsQuery = useChallengeContributions(id, showProgress);

  const progress = progressQuery.data ?? [];
  const contributions = contributionsQuery.data ?? [];
  const friendsQuery = useFriends();
  const friendIdSet = useMemo(
    () => new Set((friendsQuery.data ?? []).map((friend) => friend.id)),
    [friendsQuery.data],
  );

  const loading = challengeQuery.isLoading
    || (showProgress && (progressQuery.isLoading || contributionsQuery.isLoading));

  const error = challengeQuery.error
    ?? progressQuery.error
    ?? contributionsQuery.error;

  const errorMessage = error instanceof Error
    ? error.message
    : error
      ? 'Could not load challenge.'
      : null;

  const standings = useMemo(() => {
    if (progress.length > 0 || !showProgress || !challenge) return progress;
    return challenge.participants
      .filter((p) => p.inviteStatus === 'accepted')
      .map((p) => ({
        userId: p.userId,
        username: p.username,
        avatarUrl: p.avatarUrl,
        accruedMinutes: 0,
        goalMinutes: challenge.goalMinutes,
        nightsLogged: 0,
        expiresAt: challenge.expiresAt,
      }));
  }, [progress, showProgress, challenge]);

  const splitBarByUser = useMemo(
    () => buildSplitBarsByUser(contributions, standings),
    [contributions, standings],
  );

  const userRolesById = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const p of challenge?.participants ?? []) {
      if (p.userRoles?.length) map.set(p.userId, p.userRoles);
    }
    return map;
  }, [challenge?.participants]);

  const rankedProgress = useMemo(() => {
    const rows = rankBySleepProgress(standings);

    if (challenge?.isDrawing) return sortDrawingRoster(rows);

    if (!challenge?.isGroup && currentUserId) {
      return rows.sort((a, b) => {
        if (a.userId === currentUserId) return -1;
        if (b.userId === currentUserId) return 1;
        return b.accruedMinutes - a.accruedMinutes;
      });
    }

    return rows;
  }, [standings, challenge?.isDrawing, challenge?.isGroup, currentUserId]);

  const boardMentionUsers = useMemo(
    () => (challenge?.participants ?? [])
      .filter((p) => p.inviteStatus === 'accepted')
      .map((p) => ({ id: p.userId, username: p.username })),
    [challenge?.participants],
  );

  if (loading) {
    return (
      <div className="app-page">
        <ChallengeDetailSkeleton />
      </div>
    );
  }

  if (errorMessage || !challenge) {
    return (
      <div className="app-page">
        <p className="admin-error">{errorMessage ?? 'Challenge not found.'}</p>
        <Link to="/challenges" className="app-back-link">← Back to challenges</Link>
      </div>
    );
  }

  const opponent = challenge.participants.find((p) => p.userId !== currentUserId);
  const title = challenge.title?.trim()
    || (challenge.hostedBy === 'slumber'
      ? 'Slumber challenge'
      : challenge.isGroup
        ? 'Group challenge'
        : opponent
          ? `vs @${opponent.username}`
          : 'Challenge');
  const myProgress = rankedProgress.find((row) => row.userId === currentUserId);
  const accepted = challenge.participants.filter((p) => p.inviteStatus === 'accepted');
  const drawingGoalsVisible = challenge.isDrawing
    && challenge.status !== 'cancelled'
    && challenge.status !== 'declined'
    && challengeHasOfficiallyStarted(challenge);
  const drawingStatus = summarizeDrawingStatus(challenge, {
    currentUserId,
    accruedMinutes: myProgress?.accruedMinutes ?? 0,
    people: drawingPeopleFromRoster(accepted, rankedProgress),
  });
  const drawingBreakdown = drawingStatus?.breakdown ?? null;
  const drawingCopy = drawingStatus?.copy ?? null;
  const drawingPool = drawingStatus?.pool ?? 0;
  const pending = challenge.participants.filter((p) => p.inviteStatus === 'pending');
  const friendsReady = friendsQuery.isSuccess;
  const visibleContributions = friendsReady
    ? contributions.filter((post) => post.userId === currentUserId || friendIdSet.has(post.userId))
    : contributions;
  const hiddenContributorCount = friendsReady
    ? accepted.filter((p) => p.userId !== currentUserId && !friendIdSet.has(p.userId)).length
    : 0;
  const hiddenContributorsNote = hiddenContributorCount === 1
    ? "1 racer isn't a friend — posts hidden, totals still count."
    : `${pluralCount(hiddenContributorCount, 'racer')} aren't friends — posts hidden, totals still count.`;
  const isFinalizing = challenge.status === 'pending_completion';
  const scheduleChip = challengeScheduleChip(challenge);
  const winner = challenge.winnerId
    ? accepted.find((p) => p.userId === challenge.winnerId)
    : null;
  const canUseChallengeBoard = !!currentUserId
    && accepted.some((p) => p.userId === currentUserId);

  const showBoard = canUseChallengeBoard && !!currentUserId;

  return (
    <div className="app-page app-page--challenge-detail">
      <Link to="/challenges" className="app-back-link">← Challenges</Link>

      <header className="challenge-detail-header">
        <ChallengeKindChip challenge={challenge} />
        <div className="challenge-detail-title-row">
          <h1>{title}</h1>
        </div>
        {challenge.hostedBy === 'slumber' ? (
          <p className="challenge-hosted-by">Hosted by Slumber</p>
        ) : null}
        {challenge.description?.trim() ? (
          <p className="challenge-detail-description">{challenge.description.trim()}</p>
        ) : null}
        {challenge.isDrawing ? (
          <div className="drawing-prize drawing-prize--hero">
            {(challenge.prizeUrl || challenge.officialRulesUrl || challenge.officialRules) ? (
              <div className="challenge-overview">
                {challenge.prizeUrl ? (
                  <a
                    className="challenge-overview-chip challenge-overview-chip--action"
                    href={challenge.prizeUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <span className="challenge-overview-value">View prize</span>
                  </a>
                ) : null}
                {challenge.officialRulesUrl ? (
                  <a
                    className="challenge-overview-chip challenge-overview-chip--action"
                    href={challenge.officialRulesUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <span className="challenge-overview-value">Official rules</span>
                  </a>
                ) : challenge.officialRules ? (
                  <a
                    className="challenge-overview-chip challenge-overview-chip--action"
                    href="#official-rules"
                  >
                    <span className="challenge-overview-value">Official rules</span>
                  </a>
                ) : null}
              </div>
            ) : null}
            {drawingPrizeImageUrls(challenge).map((src) => (
              <img
                key={src}
                className="drawing-prize-logo drawing-prize-logo--hero"
                src={src}
                alt=""
              />
            ))}
            <div className="drawing-prize-body">
              {challenge.prizeSponsorName || drawingSponsorLogoUrl(challenge) ? (
                <p className="drawing-prize-kicker drawing-prize-sponsor">
                  {drawingSponsorLogoUrl(challenge) ? (
                    <img
                      className="drawing-prize-sponsor-logo"
                      src={drawingSponsorLogoUrl(challenge) ?? ''}
                      alt=""
                    />
                  ) : null}
                  {challenge.prizeSponsorName ? `Prize by ${challenge.prizeSponsorName}` : null}
                </p>
              ) : null}
              {challenge.prizeName ? <p className="drawing-prize-name">{challenge.prizeName}</p> : null}
              <p className="drawing-how">{drawingHowItWorksLine(challenge.goalMinutes, challenge.drawingEntryConfig)}</p>
              {challenge.officialRules && !challenge.officialRulesUrl ? (
                <div id="official-rules" className="drawing-rules-block">
                  <p className="drawing-prize-name">Official rules</p>
                  <p className="drawing-how">{challenge.officialRules}</p>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
        {drawingCopy && drawingBreakdown ? (
          <div className="drawing-entry">
            <div className="drawing-entry-row">
              <div>
                <span className="drawing-entry-label">Your entries</span>
                <strong>
                  {drawingEntriesCountLabel({
                    earned: drawingBreakdown.earned,
                    max: drawingBreakdown.max,
                  })}
                </strong>
              </div>
              <div>
                <span className="drawing-entry-label">Joined</span>
                <strong>{accepted.length}</strong>
              </div>
              <div>
                <span className="drawing-entry-label">In the drawing</span>
                <strong>{pluralCount(drawingPool, 'entry')}</strong>
              </div>
            </div>
            <p className="drawing-entry-meta">
              {drawingEntriesFactsLine(
                myProgress?.accruedMinutes ?? 0,
                challenge.goalMinutes,
                drawingBreakdown.slices,
              )}
            </p>
            {drawingReferralsEnabled(challenge) && drawingStatus ? (
              <p className="drawing-entry-meta">
                {drawingReferralCountsLine(drawingStatus.referralJoinedCount, drawingStatus.referralQualifiedCount)}
              </p>
            ) : null}
            {drawingCopy.detail === `${pluralCount(drawingPool, 'entry')} in the drawing` ? null : (
              <p className="drawing-entry-meta">{drawingCopy.detail}</p>
            )}
          </div>
        ) : null}
        <div className="challenge-overview">
          <div className="challenge-overview-chip">
            <span className="challenge-overview-label">{challenge.isDrawing ? 'To enter' : 'Goal'}</span>
            <span className="challenge-overview-value">{goalHours(challenge.goalMinutes)}</span>
          </div>
          <div className="challenge-overview-chip">
            <span className="challenge-overview-label">Status</span>
            <span className="challenge-overview-value">{formatChallengeStatus(challenge.status)}</span>
          </div>
          <div className="challenge-overview-chip">
            <span className="challenge-overview-label">{scheduleChip.label}</span>
            <span className="challenge-overview-value">{scheduleChip.value}</span>
          </div>
        </div>
        {winner && !challenge.isDrawing && (
          <p className="challenge-winner">
            Winner:{' '}
            <UserLink
              userId={winner.userId}
              username={winner.username}
              avatarUrl={winner.avatarUrl}
              userRoles={winner.userRoles}
            />
          </p>
        )}
        {isFinalizing && (
          <p className="challenge-grace-banner">
            <ChallengeGraceCountdown
              challenge={challenge}
              prefix={
                challenge.goalReachedBy && challenge.goalReachedBy !== currentUserId
                  ? PENDING_COMPLETION_BANNER_PREFIX_GOAL_HIT
                  : PENDING_COMPLETION_BANNER_PREFIX
              }
              suffix={PENDING_COMPLETION_BANNER_SUFFIX}
            />
          </p>
        )}
      </header>

      <div className={showBoard ? 'challenge-detail-grid' : 'challenge-detail-main'}>
        <div className="challenge-detail-main">
          {challenge.isDrawing && drawingReferralsEnabled(challenge) && canUseChallengeBoard ? (
            <DrawingReferralsSection challengeId={challenge.id} />
          ) : null}
          {rankedProgress.length > 0 && (
            <CollapsibleSection
              title={challenge.isDrawing ? 'Joined' : 'Progress'}
              count={rankedProgress.length}
              defaultOpen={!challenge.isDrawing}
            >
              <div className="challenge-progress-list">
                {rankedProgress.map((row) => {
                  const split = splitBarByUser.find((s) => s.userId === row.userId);
                  const isMe = row.userId === currentUserId;
                  const metGoal = drawingGoalsVisible
                    && row.goalMinutes > 0
                    && row.accruedMinutes >= row.goalMinutes;
                  return (
                    <ChallengeProgressRow
                      key={row.userId}
                      userId={row.userId}
                      username={row.username}
                      avatarUrl={row.avatarUrl}
                      userRoles={userRolesById.get(row.userId)}
                      displayMinutes={split?.accruedMinutes ?? row.accruedMinutes}
                      totalPct={split?.totalPct ?? (
                        row.goalMinutes > 0
                          ? Math.round((Math.min(row.accruedMinutes, row.goalMinutes) / row.goalMinutes) * 100)
                          : 0
                      )}
                      segments={split?.segments ?? []}
                      isMe={isMe}
                      metGoal={metGoal}
                      place={challenge.isGroup && !challenge.isDrawing ? row.place : null}
                      placeTied={challenge.isGroup && !challenge.isDrawing ? row.tied : false}
                      showPlace={challenge.isGroup && !challenge.isDrawing}
                    />
                  );
                })}
              </div>
            </CollapsibleSection>
          )}

          {pending.length > 0 && (
            <section className="app-section">
              <h2>Waiting to join</h2>
              <div className="challenge-participants">
                {pending.map((p) => (
                  <UserLink
                    key={p.userId}
                    userId={p.userId}
                    username={p.username}
                    avatarUrl={p.avatarUrl}
                    userRoles={p.userRoles}
                    showAvatar
                    avatarSize="sm"
                    className="challenge-participant challenge-participant--pending"
                  />
                ))}
              </div>
            </section>
          )}

          {rankedProgress.length === 0 && pending.length === 0 && challenge.status === 'pending' && (
            <p className="app-muted">Waiting for people to accept.</p>
          )}

          {accepted.length > 0 && rankedProgress.length === 0 && (
            <section className="app-section">
              <h2>{challenge.isDrawing ? 'Joined' : 'Participants'}</h2>
              <div className="challenge-participants">
                {accepted.map((p) => (
                  <UserLink
                    key={p.userId}
                    userId={p.userId}
                    username={p.username}
                    avatarUrl={p.avatarUrl}
                    userRoles={p.userRoles}
                    showAvatar
                    avatarSize="sm"
                    className="challenge-participant"
                  />
                ))}
              </div>
            </section>
          )}

          {(visibleContributions.length > 0 || hiddenContributorCount > 0) && (
            <section className="app-section">
              {hiddenContributorCount > 0 ? (
                <p className="app-muted challenge-hidden-racers">{hiddenContributorsNote}</p>
              ) : null}
              {visibleContributions.length > 0 ? (
                <ChallengeContributionsByDay
                  contributions={visibleContributions}
                  currentUserId={currentUserId}
                  userRolesById={userRolesById}
                />
              ) : null}
            </section>
          )}
        </div>

        {showBoard && currentUserId ? (
          <aside className="challenge-detail-side">
            <EntityMessageBoard
              entityType="challenge"
              entityId={challenge.id}
              currentUserId={currentUserId}
              mentionUsers={boardMentionUsers}
              canCompose={canUseChallengeBoard}
            />
          </aside>
        ) : null}
      </div>
    </div>
  );
}
