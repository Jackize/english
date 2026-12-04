import Link from "next/link";
import type { DailyPlan, DailyTask } from "@/lib/daily-plan";
import type { DailySkill } from "@/lib/daily-skill";
import { VOCAB_DAILY_REVIEW_MINUTES, type VocabReviewToday } from "@/lib/vocab-review";
import { ProgressBar } from "@/components/ui/Progress";

export const SKILL_LABEL = { reading: "Reading", writing: "Writing" } as const;

function reviewState(review: VocabReviewToday | null) {
  if (!review) return null;
  const remaining = Math.min(review.due, Math.max(0, review.target - review.reviewed));
  return {
    ...review,
    remaining,
    done: review.learned > 0 && remaining === 0,
    percent: Math.min(100, Math.round((review.reviewed / review.target) * 100)),
  };
}

/**
 * Kế hoạch hôm nay: bài ngữ pháp và từ vựng theo mục tiêu ngày, ôn từ đến hạn
 * và một bài kỹ năng IELTS. `heading` khác nhau giữa trang chủ và trang kế hoạch.
 */
export function TodayPlan({
  plan,
  review,
  skill,
  heading,
  showPlanLink = false,
}: {
  plan: DailyPlan;
  review: VocabReviewToday | null;
  skill: DailySkill | null;
  heading: React.ReactNode;
  showPlanLink?: boolean;
}) {
  const day = plan.currentDay;
  const tasks = day?.tasks ?? [];
  const grammar = tasks.filter((task) => task.kind === "grammar");
  const vocabulary = tasks.filter((task) => task.kind === "vocabulary");
  const lessonsDone = tasks.filter((task) => task.lesson.completed).length;
  const words = reviewState(review);

  const minutes =
    (day?.estimatedMinutes ?? 0) +
    (words && words.learned > 0 ? VOCAB_DAILY_REVIEW_MINUTES : 0) +
    (skill?.estimatedMinutes ?? 0);

  const summary = [
    grammar.length > 0 ? `${grammar.length} ngữ pháp` : null,
    vocabulary.length > 0 ? `${vocabulary.length} từ vựng` : null,
    words ? `ôn ${words.target} từ` : null,
    skill ? `1 bài ${SKILL_LABEL[skill.kind]}` : null,
  ].filter(Boolean);

  const next = plan.nextTask
    ? { href: `/lesson/${plan.nextTask.lesson.id}`, label: "Học bài tiếp theo" }
    : words && words.remaining > 0
      ? { href: "/review/vocab", label: `Ôn ${words.remaining} từ` }
      : skill
        ? { href: skill.href, label: `Làm bài ${SKILL_LABEL[skill.kind]}` }
        : plan.extraTask
          ? { href: `/lesson/${plan.extraTask.lesson.id}`, label: "Học thêm một bài" }
          : null;

  return (
    <article className="card-elevated overflow-hidden">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:justify-between md:p-7">
        <div className="min-w-0">
          <div className="eyebrow">
            Hôm nay · {plan.levelCode}
            {day ? ` · Ngày ${day.day}/${plan.totalDays}` : ""}
          </div>
          <h2 className="display mt-2 text-[28px] text-ink md:text-[34px]">{heading}</h2>
          <p className="mt-2 text-sm text-muted">
            {summary.join(" · ")}
            {minutes > 0 ? ` · khoảng ${minutes} phút` : ""}
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:items-end">
          {next ? (
            <Link
              href={next.href}
              className="btn-primary inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold text-white sm:w-auto"
            >
              {next.label}
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
            </Link>
          ) : null}
          {showPlanLink ? (
            <Link
              href={`/daily?level=${plan.levelCode}`}
              className="link-underline inline-flex min-h-11 items-center justify-center text-sm font-semibold text-brand"
            >
              Xem cả kế hoạch
            </Link>
          ) : null}
        </div>
      </div>

      <div className="border-t border-line">
        {tasks.length > 0 ? (
          <PlanSection
            title="Bài học"
            meta={`${lessonsDone}/${tasks.length} bài · mục tiêu ${plan.target} bài/ngày`}
          >
            {tasks.map((task) => (
              <TaskRow key={task.lesson.id} task={task} />
            ))}
          </PlanSection>
        ) : null}

        {words ? (
          <PlanSection title="Ôn từ vựng" meta={`${Math.min(words.reviewed, words.target)}/${words.target} từ`}>
            <ReviewRow words={words} />
          </PlanSection>
        ) : null}

        {skill ? (
          <PlanSection title="Kỹ năng IELTS" meta="Đổi kỹ năng mỗi ngày">
            <SkillRow skill={skill} />
          </PlanSection>
        ) : null}
      </div>
    </article>
  );
}

function PlanSection({
  title,
  meta,
  children,
}: {
  title: string;
  meta: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-b border-line px-4 py-4 last:border-b-0 md:px-7">
      <div className="mb-2.5 flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-bold text-ink">{title}</h3>
        <span className="text-xs text-muted">{meta}</span>
      </div>
      <ul className="grid min-w-0 gap-2">{children}</ul>
    </section>
  );
}

function PlanRow({
  href,
  icon,
  done,
  label,
  status,
  title,
  detail,
  children,
}: {
  href: string | null;
  icon: string;
  done: boolean;
  label: string;
  status?: React.ReactNode;
  title: string;
  detail: string;
  children?: React.ReactNode;
}) {
  const body = (
    <>
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
          done ? "bg-brand text-white" : "bg-brand-soft text-brand"
        }`}
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          {done ? "check" : icon}
        </span>
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
          <span className="font-semibold text-brand">{label}</span>
          {status}
        </div>
        <div className="truncate text-sm font-semibold text-ink group-hover:text-brand">{title}</div>
        <div className="mt-0.5 line-clamp-2 text-xs text-muted">{detail}</div>
        {children}
      </div>
      {href ? (
        <span
          className="material-symbols-outlined ml-auto shrink-0 pl-1 text-[18px] text-muted transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-brand"
          aria-hidden="true"
        >
          arrow_forward
        </span>
      ) : null}
    </>
  );

  const className =
    "group flex min-h-14 min-w-0 items-center gap-3.5 rounded-xl border border-line bg-surface px-3.5 py-3";

  return (
    <li className="min-w-0">
      {href ? (
        <Link href={href} className={`${className} transition-colors hover:border-brand/40 hover:bg-brand-soft/50`}>
          {body}
        </Link>
      ) : (
        <div className={className}>{body}</div>
      )}
    </li>
  );
}

function TaskRow({ task }: { task: DailyTask }) {
  const { lesson } = task;
  const started = !lesson.completed && lesson.bestScore > 0;
  return (
    <PlanRow
      href={`/lesson/${lesson.id}`}
      icon={task.kind === "grammar" ? "rule" : "auto_stories"}
      done={lesson.completed}
      label={task.kind === "grammar" ? "Ngữ pháp" : "Từ vựng"}
      status={
        lesson.completed ? (
          <span className="font-semibold text-brand">· Hoàn thành</span>
        ) : started ? (
          <span className="font-semibold text-[#8a5a14]">· Đang học</span>
        ) : null
      }
      title={lesson.title}
      detail={[
        task.topicName,
        task.kind === "vocabulary" ? `${lesson.wordCount} từ` : null,
        `${lesson.questionCount} câu`,
        `${lesson.estimatedMinutes} phút`,
      ]
        .filter(Boolean)
        .join(" · ")}
    />
  );
}

function ReviewRow({ words }: { words: NonNullable<ReturnType<typeof reviewState>> }) {
  if (words.learned === 0) {
    return (
      <PlanRow
        href={null}
        icon="style"
        done={false}
        label="Ôn tập"
        title="Chưa có từ để ôn"
        detail="Học xong bài từ vựng đầu tiên, các từ sẽ vào lịch ôn từ ngày mai."
      />
    );
  }

  const detail = words.done
    ? words.reviewed >= words.target
      ? `Đã ôn ${words.reviewed} từ hôm nay.`
      : words.reviewed === 0
        ? "Hôm nay chưa có từ nào đến hạn ôn."
        : `Đã ôn ${words.reviewed} từ. Hôm nay không còn từ nào đến hạn.`
    : words.due < words.target - words.reviewed
      ? `Đã ôn ${words.reviewed} từ · còn ${words.remaining} từ đến hạn hôm nay`
      : `Đã ôn ${words.reviewed} từ · còn ${words.remaining} từ để đủ ${words.target}`;

  return (
    <PlanRow
      href={words.done ? null : "/review/vocab"}
      icon="style"
      done={words.done}
      label="Ôn tập"
      title={`Ôn ${words.target} từ theo lịch giãn cách`}
      detail={detail}
    >
      <div className="mt-2 max-w-xs">
        <ProgressBar value={words.percent} />
      </div>
    </PlanRow>
  );
}

function SkillRow({ skill }: { skill: DailySkill }) {
  return (
    <PlanRow
      href={skill.href}
      icon={skill.kind === "reading" ? "menu_book" : "edit_note"}
      done={false}
      label={SKILL_LABEL[skill.kind]}
      title={skill.title}
      detail={[skill.description, skill.estimatedMinutes ? `${skill.estimatedMinutes} phút` : null]
        .filter(Boolean)
        .join(" · ")}
    />
  );
}
