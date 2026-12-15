import { NextResponse } from "next/server";
import { z } from "zod";
import { LEVEL_CODES } from "@/lib/curriculum";
import { dayKey } from "@/lib/dates";
import { BAND_OPTIONS, checkExamDate, dayKeyToUtc } from "@/lib/exam";
import { readJson, requireUser, toErrorResponse } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { dailyGoalSchema } from "@/lib/settings";

const levelSchema = z.enum(LEVEL_CODES);

const schema = dailyGoalSchema.extend({
  startLevel: levelSchema,
  /** Chỉ gửi khi người học vừa làm bài kiểm tra; không gửi thì giữ kết quả cũ. */
  placementLevel: levelSchema.optional(),
  targetBand: z
    .number()
    .refine((value) => (BAND_OPTIONS as readonly number[]).includes(value))
    .nullable(),
  examDate: z
    .string()
    .refine((value) => checkExamDate(value, dayKey(new Date())) === null)
    .nullable(),
});

export async function POST(request: Request) {
  const guard = await requireUser();
  if (!guard.ok) return guard.response;

  try {
    const data = await readJson(request, schema);

    await prisma.user.update({
      where: { id: guard.value.id },
      data: {
        dailyGoalLessons: data.dailyGoalLessons,
        dailyGoalMinutes: data.dailyGoalMinutes,
        startLevel: data.startLevel,
        placementLevel: data.placementLevel,
        targetBand: data.targetBand,
        examDate: data.examDate ? dayKeyToUtc(data.examDate) : null,
        onboardedAt: new Date(),
      },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return toErrorResponse(error, "Cannot save onboarding");
  }
}
