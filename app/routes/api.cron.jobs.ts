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

    for (const user of usersWithProfiles) {
      const profile = user.profile;
      if (!profile) continue;

      // Limit evaluations per user run to avoid serverless rate-limit timeouts
      const candidateJobs = uniqueRawJobs.slice(0, 15);

      for (const rawJob of candidateJobs) {
        // Skip early if job URL already exists for this specific user
        const existing = await prisma.job.findUnique({
          where: {
            userId_url: {
              userId: user.id,
              url: rawJob.url,
            },
          },
        });

        if (existing) continue;

        // Run AI evaluation chain (Gemini Flash with Groq fallback)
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

        // 2. Use upsert instead of create to safely ignore concurrent duplicates
        await prisma.job.upsert({
          where: {
            userId_url: {
              userId: user.id,
              url: rawJob.url,
            },
          },
          update: {}, // No updates if it already exists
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
      message: `Cron job executed successfully. Processed ${processedCount} job opportunities.`,
    });
  } catch (error: any) {
    console.error("Cron Job Execution Error:", error);
    return Response.json({ error: error.message || "Failed to run cron job" }, { status: 500 });
  }
}