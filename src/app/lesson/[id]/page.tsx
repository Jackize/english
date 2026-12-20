import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getLessonForLearner } from "@/lib/learning";
import { FLASHCARD_SIZE_COOKIE, parseFlashcardSize } from "@/lib/flashcard-size";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import dynamic from "next/dynamic";

const LessonExperience = dynamic(
  () => import("@/components/lesson/LessonExperience").then((mod) => mod.LessonExperience),
  {
    loading: () => (
      <div className="mx-auto w-full max-w-[1120px] px-5 py-10 md:px-8">
        <div className="card p-6 text-sm text-muted">Đang tải bài học...</div>
      </div>
    ),
  },
);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const lesson = await prisma.lesson.findUnique({ where: { id }, select: { title: true } });
  return { title: lesson?.title ?? "Bài học" };
}

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  const { id } = await params;
  const lesson = await getLessonForLearner(id, session?.user?.id);

  if (!lesson) notFound();

  // Bài từ vựng học dạng flashcard tập trung: ẩn header/footer để tránh xao
  // nhãng, chỉ giữ nút back + nội dung flashcard/bài tập.
  const isVocabulary = lesson.track === "vocabulary";
  const flashcardSize = parseFlashcardSize((await cookies()).get(FLASHCARD_SIZE_COOKIE)?.value);

  return (
    <div
      className="flex min-h-screen flex-col"
      data-flashcard-size={isVocabulary ? flashcardSize : undefined}
    >
      {!isVocabulary ? <SiteHeader active="grammar" /> : null}
      <main className="flex-1">
        <LessonExperience lesson={lesson} canSave={Boolean(session?.user)} />
      </main>
      {!isVocabulary ? <SiteFooter /> : null}
    </div>
  );
}
