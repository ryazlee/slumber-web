import { useMemo } from 'react';
import { Outlet } from 'react-router-dom';
import AppHubLayout from '../../components/AppHubLayout';
import { useAuth } from '../../context/AuthContext';
import { useBoardUnreadBadges } from '../../hooks/useBoardUnreadBadges';
import { useCommunityBoardUnread } from '../../hooks/useCommunity';
import { SOCIAL_SUBNAV } from '../../lib/appNav';

export default function SocialLayout() {
  const { session } = useAuth();
  const { clubBoardUnread } = useBoardUnreadBadges(Boolean(session));
  const communityBoardUnread = useCommunityBoardUnread(Boolean(session));
  const subnav = useMemo(
    () => SOCIAL_SUBNAV.map((item) => {
      if (item.to === '/social/clubs') return { ...item, badgeCount: clubBoardUnread };
      if (item.to === '/social/community') return { ...item, badgeCount: communityBoardUnread };
      return item;
    }),
    [clubBoardUnread, communityBoardUnread],
  );

  return (
    <AppHubLayout
      title="Social"
      hubClassName="social-hub"
      navClassName="social-hub-nav"
      navLabel="Social sections"
      subnav={subnav}
    >
      <Outlet />
    </AppHubLayout>
  );
}
