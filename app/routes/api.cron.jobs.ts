import type { LoaderFunctionArgs } from "react-router";
import { evaluateJobOpportunity } from "~/lib/jobs/ai/chain";
import { prisma } from "~/lib/db.server";
import { fetchAllJobsInParallel } from "~/lib/jobs/fetcher";

export async function loader({ request }: LoaderFunctionArgs) {
  // Verify Cron Secret if configured on Vercel
  const authHeader = request.headers.get("authorization");
  if (
    process.env.CRON_SECRET &&
    authHeader !== `Bearer ${process.env.CRON_SECRET}` &&
    process.env.NODE_ENV === "production"
  ) {
    return Response.json({ error: "Unauthorized cron execution" }, { status: 401 });
  }

  try {
    // Get active user profiles to evaluate matches against
    const usersWithProfiles = await prisma.user.findMany({
      where: { profile: { isNot: null } },
      include: { profile: true },
    });

    if (usersWithProfiles.length === 0) {
      return Response.json({ message: "No active user profiles found to process." });
    }

    // Fetch fresh job listings from remote sources
    const rawJobs = await fetchAllJobsInParallel();

    // 1. Deduplicate rawJobs by URL upfront
    const uniqueRawJobs = Array.from(
      new Map(rawJobs.map((job) => [job.url, job])).values()
    );

   let processedCount = 0;
    let skippedExistingCount = 0;
    const MAX_EVALUATIONS_PER_RUN = 25;
    let evaluationCount = 0;

    for (const user of usersWithProfiles) {
      if (evaluationCount >= MAX_EVALUATIONS_PER_RUN) break;

      const profile = user.profile;
      if (!profile) continue;

      const candidateJobs = uniqueRawJobs.slice(0, 15);

      for (const rawJob of candidateJobs) {
        if (evaluationCount >= MAX_EVALUATIONS_PER_RUN) break;

        const existing = await prisma.job.findUnique({
          where: {
            userId_url: {
              userId: user.id,
              url: rawJob.url,
            },
          },
        });

        if (existing) {
          skippedExistingCount++;
          continue;
        }

        evaluationCount++;

        const evalResult = await evaluateJobOpportunity(
          rawJob.title,
          rawJob.description,
          rawJob.locationRaw,
          {
            skills: profile.skills,
            rawCvText: profile.rawCvText,
            targetRoles: profile.targetRoles,
            targetCities: profile.targetCities,
            targetCountries: profile.targetCountries,
          }
        );

        await prisma.job.upsert({
          where: {
            userId_url: {
              userId: user.id,
              url: rawJob.url,
            },
          },
          update: {},
          create: {
            userId: user.id,
            title: rawJob.title,
            company: rawJob.company,
            locationRaw: rawJob.locationRaw,
            city: evalResult.city || null,
            country: evalResult.country || null,
            locationType: evalResult.locationType || "REMOTE",
            description: rawJob.description,
            url: rawJob.url,
            source: rawJob.source,
            salary: rawJob.salary,
            isRelevant: evalResult.isRelevant,
            matchScore: evalResult.matchScore,
            isInTargetLocation: evalResult.isInTargetLocation,
          },
        });

        processedCount++;
      }
    }

    return Response.json({
      success: true,
      message: `Cron job executed successfully. Processed ${processedCount} new jobs (${skippedExistingCount} already existed).`,
    });
  } catch (error: any) {
    console.error("Cron Job Execution Error:", error);
    return Response.json({ error: error.message || "Failed to run cron job" }, { status: 500 });
  }
}