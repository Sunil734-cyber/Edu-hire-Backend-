import { onRequest } from "firebase-functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { createApp } from "./app";
import { closeExpiredJobs } from "./modules/jobs/job.service";

export const api = onRequest(
  {
    region: "us-central1",
  },
  createApp()
);

export const closeExpiredJobPostings = onSchedule(
  {
    schedule: "every day 00:05",
    timeZone: "UTC",
    region: "us-central1",
  },
  async () => {
    const closedCount = await closeExpiredJobs();
    console.log(`Closed ${closedCount} expired job postings`);
  }
);
