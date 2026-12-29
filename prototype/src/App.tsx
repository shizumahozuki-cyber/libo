import { Suspense, lazy, useMemo } from "react";
import { Navigate, Outlet, Route, Routes, useLocation, useParams } from "react-router-dom";
import { Providers } from "@/lib/providers";
import type { Dict, Lang } from "@/i18n";
import { AppChrome } from "@/components/AppChrome";
import { BusinessShell } from "@/features/business/BusinessShell";
import { PlaceScreen } from "@/features/businesses/PlaceScreen";
import { MapScreen } from "@/features/map/MapScreen";
import { Welcome } from "@/features/auth/Welcome";
import { Onboarding } from "@/features/auth/Onboarding";
import { Logo } from "@/components/Logo";
import LoginPage from "@/app/(auth)/login/page";
import SignupPage from "@/app/(auth)/signup/page";
import ForgotPage from "@/app/(auth)/forgot-password/page";
import ExplorePage from "@/app/(app)/explore/page";
import QuestsPage from "@/app/(app)/quests/page";
import RewardsPage from "@/app/(app)/rewards/page";
import ProfilePage from "@/app/(app)/profile/page";
import KinsPage from "@/app/(app)/kins/page";
import KinDetailPage from "@/app/(app)/kins/[id]/page";
import PassportPage from "@/app/(app)/passport/page";
import LeaderboardPage from "@/app/(app)/leaderboard/page";
import NotificationsPage from "@/app/(app)/notifications/page";
import SettingsPage from "@/app/(app)/settings/page";
import { ScanScreen } from "@/features/scan/ScanScreen";
import { SeasonScreen } from "@/features/season/SeasonScreen";
import { FriendsScreen } from "@/features/friends/FriendsScreen";
import { ForBusiness } from "@/features/business/ForBusiness";
import { currentExplorer, getWorld, save } from "./mock/state";
import { PrototypeBadge } from "./PrototypeBadge";

const Business = {
  Dashboard: lazy(() => import("@/app/business/page")),
  Redeem: lazy(() => import("@/app/business/redeem/page")),
  Code: lazy(() => import("@/app/business/checkin-code/page")),
  Profile: lazy(() => import("@/app/business/profile/page")),
  Kin: lazy(() => import("@/app/business/kin/page")),
  Rewards: lazy(() => import("@/app/business/rewards/page")),
  Quests: lazy(() => import("@/app/business/quests/page")),
  Events: lazy(() => import("@/app/business/events/page")),
  Analytics: lazy(() => import("@/app/business/analytics/page")),
  Report: lazy(() => import("@/app/business/report/page")),
  Poster: lazy(() => import("@/app/business/poster/page")),
  More: lazy(() => import("@/app/business/more/page")),
  Help: lazy(() => import("@/app/business/help/page")),
  SetUp: lazy(() => import("@/app/business/register/page")),
};
const AdminPage = lazy(() => import("@/app/admin/page"));

function Home() {
  const s = getWorld().session;
  if (!s) return <Navigate to="/welcome" replace />;
  if (s === "business") return <Navigate to="/business" replace />;
  if (s === "admin") return <Navigate to="/admin" replace />;
  return <Navigate to={currentExplorer()?.profile.onboarded ? "/map" : "/onboarding"} replace />;
}

/** Mirrors src/app/(auth)/layout.tsx. */
function AuthLayout() {
  const x = currentExplorer();
  if (x?.profile.onboarded) return <Navigate to="/map" replace />;
  return (
    <div className="relative min-h-dvh overflow-hidden bg-[radial-gradient(circle_at_20%_0%,#FFE3C2_0%,var(--color-cream)_55%)]">
      <main className="relative mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-8 pt-safe">
        <Outlet />
      </main>
    </div>
  );
}

/** Mirrors src/app/(app)/layout.tsx: signed-in, onboarded explorers only. */
function ExplorerLayout() {
  // "See it as a customer": in the demo the owner simply becomes Jade.
  if (getWorld().session === "business") {
    getWorld().session = "jade";
    save();
  }
  const x = currentExplorer();
  if (!x) return <Navigate to="/welcome" replace />;
  if (!x.profile.onboarded) return <Navigate to="/onboarding" replace />;
  return (
    <AppChrome>
      <Outlet />
    </AppChrome>
  );
}

function BusinessLayout() {
  const s = getWorld().session;
  // "Put your place on the map" works from anywhere in the demo: whoever taps it becomes the demo owner.
  if (useLocation().pathname === "/business/register" && s !== "business") {
    getWorld().session = "business";
    save();
    return <Navigate to="/business/register" replace />;
  }
  if (s !== "business" && s !== "admin") return <Navigate to="/welcome" replace />;
  return (
    <BusinessShell>
      <Suspense fallback={null}>
        <Outlet />
      </Suspense>
    </BusinessShell>
  );
}

function AdminLayout() {
  if (getWorld().session !== "admin") return <Navigate to="/welcome" replace />;
  return (
    <div className="min-h-dvh bg-cream">
      <header className="border-b border-line bg-white pt-safe">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Logo size={28} />
          <span className="t-badge rounded-chip bg-dark px-2.5 py-1 text-cream">Admin</span>
          <SignOut />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Suspense fallback={null}>
          <AdminPage />
        </Suspense>
      </main>
    </div>
  );
}

function SignOut() {
  return (
    <button
      className="ml-auto text-sm font-semibold text-ink-soft"
      onClick={() => {
        getWorld().session = null;
        try {
          localStorage.removeItem("libo-cache-v1");
          localStorage.setItem("libo-prototype-world", JSON.stringify(getWorld()));
        } catch {}
        window.location.assign("/welcome");
      }}
    >
      Sign out
    </button>
  );
}

function OnboardingRoute() {
  const x = currentExplorer();
  if (!x) return <Navigate to="/welcome" replace />;
  if (x.profile.onboarded) return <Navigate to="/map" replace />;
  return <Onboarding initial={{ displayName: x.profile.displayName, username: x.profile.username, avatarUrl: x.profile.avatarUrl, isBusiness: false }} />;
}

function KinDetailRoute() {
  const { id = "" } = useParams();
  const params = useMemo(() => Promise.resolve({ id }), [id]);
  return (
    <Suspense fallback={null}>
      <KinDetailPage params={params} />
    </Suspense>
  );
}

function PlaceRoute() {
  const { slug = "" } = useParams();
  return <PlaceScreen key={slug} slug={slug} />;
}

export function App({ lang, dict }: { lang: Lang; dict: Dict | null }) {
  return (
    <Providers lang={lang} dict={dict}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route element={<AuthLayout />}>
          <Route path="/welcome" element={<Welcome />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/forgot-password" element={<ForgotPage />} />
        </Route>
        <Route path="/onboarding" element={<OnboardingRoute />} />
        <Route element={<ExplorerLayout />}>
          <Route path="/map" element={<MapScreen />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/quests" element={<QuestsPage />} />
          <Route path="/rewards" element={<RewardsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/place/:slug" element={<PlaceRoute />} />
          <Route path="/kins" element={<KinsPage />} />
          <Route path="/kins/:id" element={<KinDetailRoute />} />
          <Route path="/passport" element={<PassportPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/scan" element={<ScanScreen />} />
          <Route path="/friends" element={<FriendsScreen />} />
          <Route path="/season" element={<SeasonScreen />} />
        </Route>
        <Route path="/business" element={<BusinessLayout />}>
          <Route index element={<Business.Dashboard />} />
          <Route path="redeem" element={<Business.Redeem />} />
          <Route path="checkin-code" element={<Business.Code />} />
          <Route path="profile" element={<Business.Profile />} />
          <Route path="kin" element={<Business.Kin />} />
          <Route path="rewards" element={<Business.Rewards />} />
          <Route path="quests" element={<Business.Quests />} />
          <Route path="events" element={<Business.Events />} />
          <Route path="analytics" element={<Business.Analytics />} />
          <Route path="report" element={<Business.Report />} />
          <Route path="poster" element={<Business.Poster />} />
          <Route path="more" element={<Business.More />} />
          <Route path="help" element={<Business.Help />} />
          <Route path="register" element={<Business.SetUp />} />
        </Route>
        <Route path="/for-business" element={<ForBusiness start="/business/register" />} />
        <Route path="/admin" element={<AdminLayout />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <PrototypeBadge />
    </Providers>
  );
}
