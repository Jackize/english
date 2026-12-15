import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDailyPlan } from "@/lib/daily-plan";
import { dayKey } from "@/lib/dates";
import { getStartLevelOptions } from "@/lib/first-day";
import { getOverview } from "@/lib/learning";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { OnboardingFlow } from "@/components/onboarding/OnboardingFlow";

export const metadata = {
  title: "Thiết lập lộ trình",
};

export default async function OnboardingPage() {
  const session = await getSession();
  if (!session?.user?.id) redirect("/login?callbackUrl=/onboarding");

  const overview = await getOverview(session.user.id);
  const levels = await getStartLevelOptions(overview);
  const { onboarding } = overview;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader hideContinue />
      <main className="mx-auto w-full max-w-[1040px] flex-1 px-5 pb-10 pt-6 md:px-8 md:pb-20 md:pt-12">
        <OnboardingFlow
          levels={levels}
          todayKey={dayKey(new Date())}
          initial={{
            pace: overview.dailyGoal.targetLessons,
            startLevel: onboarding.startLevel ?? getDailyPlan(overview)?.levelCode ?? "A1",
            placementLevel: onboarding.placementLevel,
            targetBand: onboarding.targetBand,
            examDate: onboarding.examDate,
            returning: onboarding.completed,
          }}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
