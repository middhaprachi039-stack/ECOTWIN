import { AuthModal } from './components/AuthModal';
import { ChallengesView } from './components/ChallengesView';
import { CommunityView } from './components/CommunityView';
import { DashboardShell } from './components/DashboardShell';
import { EcoBuddyWidget } from './components/EcoBuddyWidget';
import { EcoTwinView } from './components/EcoTwinView';
import { FootprintView } from './components/FootprintView';
import { GreenProofView } from './components/GreenProofView';
import { GuidedStoryOverlay } from './components/GuidedStoryOverlay';
import { LandingPage } from './components/LandingPage';
import { LeaderboardView } from './components/LeaderboardView';
import { LocationAccessPrompt } from './components/LocationAccessPrompt';
import { MembershipView } from './components/MembershipView';
import { OverviewView } from './components/OverviewView';
import { ProfileView } from './components/ProfileView';
import { QuizArenaView } from './components/QuizArenaView';
import { RewardsView } from './components/RewardsView';
import { StreaksView } from './components/StreaksView';
import { EcoTwinProvider, useEcoTwin } from './context/EcoTwinContext';

function EcoTwinWorkspace() {
  const { viewMode, activeTab } = useEcoTwin();

  if (viewMode === 'landing') {
    return (
      <>
        <LandingPage />
        <AuthModal />
        <LocationAccessPrompt />
      </>
    );
  }

  return (
    <>
      <DashboardShell>
        {activeTab === 'overview' && <OverviewView />}
        {activeTab === 'footprint' && <FootprintView />}
        {activeTab === 'ecotwin' && <EcoTwinView />}
        {activeTab === 'greenproof' && <GreenProofView />}
        {activeTab === 'rewards' && <RewardsView />}
        {activeTab === 'quiz' && <QuizArenaView />}
        {activeTab === 'membership' && <MembershipView />}
        {activeTab === 'streaks' && <StreaksView />}
        {activeTab === 'community' && <CommunityView />}
        {activeTab === 'challenges' && <ChallengesView />}
        {activeTab === 'leaderboard' && <LeaderboardView />}
        {activeTab === 'profile' && <ProfileView />}
      </DashboardShell>
      <EcoBuddyWidget />
      <GuidedStoryOverlay />
      <AuthModal />
      <LocationAccessPrompt />
    </>
  );
}

export default function App() {
  return (
    <EcoTwinProvider>
      <EcoTwinWorkspace />
    </EcoTwinProvider>
  );
}
