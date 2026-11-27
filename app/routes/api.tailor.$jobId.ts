import { data } from "react-router";
import type { ActionFunctionArgs } from "react-router";
import { generateTailoredApplicationMaterial } from "~/lib/jobs/ai/chain";
import { requireUserId } from "~/lib/auth/session.server";
import { prisma } from "~/lib/db.server";

export async function action({ request, params }: ActionFunctionArgs) {
  const userId = await requireUserId(request);
  const { jobId } = params;

  if (request.method !== "POST") {
    return data({ error: "Method not allowed" }, { status: 405 });
  }

  if (!jobId) {
    return data({ error: "Job ID parameter missing" }, { status: 400 });
  }

  try {
    const job = await prisma.job.findFirst({
      where: { id: jobId, userId },
    });

    if (!job) {
      return data({ error: "Job listing not found" }, { status: 404 });
    }

    const profile = await prisma.userProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      return data({ error: "User profile missing" }, { status: 400 });
    }

    // Trigger AI Tailoring Generation
    const tailoredOutput = await generateTailoredApplicationMaterial(
      job.title,
      job.company,
      job.description,
      {
        fullName: profile.fullName,
        rawCvText: profile.rawCvText,
        skills: profile.skills,
      }
    );

    // Save outputs directly to DB record
    const updatedJob = await prisma.job.update({
      where: { id: jobId },
      data: {
        tailoredCv: tailoredOutput.tailoredCvBulletPoints,
        coverLetter: tailoredOutput.coverLetter,
      },
    });

    return data({
      success: true,
      tailoredCv: updatedJob.tailoredCv,
      coverLetter: updatedJob.coverLetter,
    });
  } catch (error: any) {
    console.error("Tailor Action Error:", error);
    return data({ error: error.message || "Failed to generate tailored application materials." }, { status: 500 });
  }
}