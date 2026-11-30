import { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { getInstitutionIdForUser } from "../institutions/institution.service";

export type JobStatus = "Open" | "Paused" | "Closed" | "Draft";
export type EmploymentType =
  | "Full-time"
  | "Part-time"
  | "Contract"
  | "Visiting / Adjunct"
  | "Internship";
export type WorkMode = "On-site" | "Hybrid" | "Remote";

export interface JobPayload {
  title: string;
  department: string;
  employmentType: EmploymentType;
  workMode: WorkMode;
  location: string;
  salaryRange?: string;
  experienceLevel?: string;
  deadline: string;
  status: JobStatus;
  skills: string[];
  description: string;
}

interface JobRow extends RowDataPacket {
  id: number;
  institution_id: number;
  institution_name?: string;
  institution_type?: string;
  institution_city?: string;
  institution_state?: string | null;
  institution_country?: string;
  institution_website?: string | null;
  institution_about?: string | null;
  institution_year_established?: string | null;
  title: string;
  department: string;
  employment_type: EmploymentType;
  work_mode: WorkMode;
  location: string;
  salary_range: string | null;
  experience_level: string | null;
  deadline: Date | string;
  status: JobStatus;
  description: string;
  created_at: Date;
  applicants_count: number;
  shortlisted_count: number;
  interviews_count: number;
  has_applied?: number;
}

interface SkillRow extends RowDataPacket {
  job_id: number;
  skill_name: string;
}

export async function closeExpiredJobs(): Promise<number> {
  const [result] = await pool.query<ResultSetHeader>(
    "UPDATE jobs SET status = 'Closed' WHERE status = 'Open' AND deadline <= CURDATE()"
  );
  return result.affectedRows;
}

async function assertFutureDeadline(deadline: string): Promise<void> {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT ? > CURDATE() AS is_future",
    [deadline]
  );
  if (Number(rows[0]?.is_future) !== 1) {
    throw new AppError("Application deadline must be after today", 400);
  }
}

async function attachSkills(rows: JobRow[]) {
  if (rows.length === 0) return [];
  const jobIds = rows.map((r) => r.id);
  const [skillRows] = await pool.query<SkillRow[]>(
    "SELECT job_id, skill_name FROM job_skills WHERE job_id IN (?) ORDER BY skill_name ASC",
    [jobIds]
  );

  const skillMap = new Map<number, string[]>();
  for (const s of skillRows) {
    const arr = skillMap.get(s.job_id) ?? [];
    arr.push(s.skill_name);
    skillMap.set(s.job_id, arr);
  }

  return rows.map((row) => ({
    id: String(row.id),
    institutionId: row.institution_id,
    institutionName: row.institution_name,
    institution: row.institution_name
      ? {
          institutionName: row.institution_name,
          institutionType: row.institution_type ?? "University",
          yearEstablished: row.institution_year_established ?? "",
          city: row.institution_city ?? "",
          state: row.institution_state ?? "",
          country: row.institution_country ?? "",
          website: row.institution_website ?? "",
          about: row.institution_about ?? "",
        }
      : undefined,
    title: row.title,
    department: row.department,
    employmentType: row.employment_type,
    workMode: row.work_mode,
    location: row.location,
    salaryRange: row.salary_range ?? "Competitive",
    experienceLevel: row.experience_level ?? "1+ years",
    deadline:
      row.deadline instanceof Date
        ? row.deadline.toISOString().split("T")[0]
        : String(row.deadline).slice(0, 10),
    status: row.status,
    applicantsCount: Number(row.applicants_count ?? 0),
    shortlistedCount: Number(row.shortlisted_count ?? 0),
    interviewsCount: Number(row.interviews_count ?? 0),
    hasApplied: Boolean(row.has_applied),
    skills: skillMap.get(row.id) ?? [],
    description: row.description,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString().split("T")[0]
        : String(row.created_at).slice(0, 10),
  }));
}

export async function listPublicJobs(filters: {
  q?: string;
  subject?: string;
  workMode?: string;
  teacherUserId?: number;
}) {
  await closeExpiredJobs();
  const conditions: string[] = ["j.status = 'Open'"];
  const params: unknown[] = [];

  if (filters.subject && filters.subject !== "All") {
    conditions.push("j.department = ?");
    params.push(filters.subject);
  }

  if (filters.workMode && filters.workMode !== "All") {
    conditions.push("j.work_mode = ?");
    params.push(filters.workMode);
  }

  if (filters.q && filters.q.trim()) {
    const like = `%${filters.q.trim()}%`;
    conditions.push(
      `(j.title LIKE ? OR j.department LIKE ? OR j.location LIKE ? OR EXISTS (
        SELECT 1 FROM job_skills js WHERE js.job_id = j.id AND js.skill_name LIKE ?
      ))`
    );
    params.push(like, like, like, like);
  }

  let appliedSelect = "0 AS has_applied";
  if (filters.teacherUserId) {
    appliedSelect = `EXISTS (
      SELECT 1 FROM applications a
      JOIN teachers t ON t.id = a.teacher_id
      WHERE a.job_id = j.id AND t.user_id = ?
    ) AS has_applied`;
    params.unshift(filters.teacherUserId);
  }

  const sql = `
    SELECT
      j.*,
      i.institution_name,
      (
        SELECT COUNT(*)
        FROM applications a_all
        WHERE a_all.job_id = j.id
      ) AS applicants_count,
      0 AS shortlisted_count,
      0 AS interviews_count,
      ${appliedSelect}
    FROM jobs j
    JOIN institutions i ON i.id = j.institution_id
    WHERE ${conditions.join(" AND ")}
    ORDER BY j.created_at DESC, j.id DESC
  `;

  const [rows] = await pool.query<JobRow[]>(sql, params);
  return attachSkills(rows);
}

export async function getPublicJobById(
  jobId: number,
  teacherUserId?: number
) {
  await closeExpiredJobs();
  const params: unknown[] = [];

  let appliedSelect = "0 AS has_applied";

  if (teacherUserId) {
    appliedSelect = `
      EXISTS (
        SELECT 1
        FROM applications a
        JOIN teachers t ON t.id = a.teacher_id
        WHERE a.job_id = j.id AND t.user_id = ?
      ) AS has_applied
    `;
    params.push(teacherUserId);
  }

  params.push(jobId);

  const [rows] = await pool.query<JobRow[]>(
    `
    SELECT
      j.*,
      i.institution_name,
      i.institution_type,
      i.year_established AS institution_year_established,
      i.city AS institution_city,
      i.state AS institution_state,
      i.country AS institution_country,
      i.website AS institution_website,
      i.about AS institution_about,

      (
        SELECT COUNT(*)
        FROM applications a
        WHERE a.job_id = j.id
      ) AS applicants_count,

      0 AS shortlisted_count,
      0 AS interviews_count,

      ${appliedSelect}

    FROM jobs j
    JOIN institutions i ON i.id = j.institution_id
    WHERE j.id = ?
    LIMIT 1
    `,
    params
  );

  if (rows.length === 0) {
    throw new AppError("Job posting not found", 404);
  }

  const [job] = await attachSkills(rows);
  return job;
}

export async function listInstitutionJobs(
  userId: number,
  filters: { status?: string; department?: string; q?: string }
) {
  const institutionId = await getInstitutionIdForUser(userId);
  await closeExpiredJobs();
  const conditions: string[] = ["j.institution_id = ?"];
  const params: unknown[] = [institutionId];

  if (filters.status && filters.status !== "All") {
    conditions.push("j.status = ?");
    params.push(filters.status);
  }

  if (filters.department && filters.department !== "All") {
    conditions.push("j.department = ?");
    params.push(filters.department);
  }

  if (filters.q && filters.q.trim()) {
    const like = `%${filters.q.trim()}%`;
    conditions.push(
      `(j.title LIKE ? OR j.department LIKE ? OR j.location LIKE ? OR EXISTS (
        SELECT 1 FROM job_skills js WHERE js.job_id = j.id AND js.skill_name LIKE ?
      ))`
    );
    params.push(like, like, like, like);
  }

  const [rows] = await pool.query<JobRow[]>(
    `SELECT
      j.*,
      COUNT(a.id) AS applicants_count,
      SUM(CASE WHEN a.status = 'Shortlisted' THEN 1 ELSE 0 END) AS shortlisted_count,
      SUM(CASE WHEN a.status = 'Interviewing' THEN 1 ELSE 0 END) AS interviews_count
    FROM jobs j
    LEFT JOIN applications a ON a.job_id = j.id
    WHERE ${conditions.join(" AND ")}
    GROUP BY j.id
    ORDER BY j.created_at DESC, j.id DESC`,
    params
  );

  return attachSkills(rows);
}

export async function getInstitutionMetrics(userId: number) {
  const institutionId = await getInstitutionIdForUser(userId);
  await closeExpiredJobs();
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT
      COUNT(DISTINCT CASE WHEN j.status = 'Open' THEN j.id END) AS openJobs,
      COUNT(DISTINCT CASE WHEN j.status = 'Paused' THEN j.id END) AS pausedJobs,
      COUNT(DISTINCT CASE WHEN j.status = 'Draft' THEN j.id END) AS draftJobs,
      COUNT(DISTINCT CASE WHEN j.status = 'Closed' THEN j.id END) AS closedJobs,
      COUNT(a.id) AS totalApplicants,
      SUM(CASE WHEN a.status = 'Shortlisted' THEN 1 ELSE 0 END) AS totalShortlisted,
      SUM(CASE WHEN a.status = 'Interviewing' THEN 1 ELSE 0 END) AS totalInterviews
    FROM jobs j
    LEFT JOIN applications a ON a.job_id = j.id
    WHERE j.institution_id = ?`,
    [institutionId]
  );

  const r = rows[0] ?? {};
  return {
    openJobs: Number(r.openJobs ?? 0),
    pausedJobs: Number(r.pausedJobs ?? 0),
    draftJobs: Number(r.draftJobs ?? 0),
    closedJobs: Number(r.closedJobs ?? 0),
    totalApplicants: Number(r.totalApplicants ?? 0),
    totalShortlisted: Number(r.totalShortlisted ?? 0),
    totalInterviews: Number(r.totalInterviews ?? 0),
  };
}

export async function createInstitutionJob(
  userId: number,
  payload: JobPayload
) {
  await assertFutureDeadline(payload.deadline);
  const institutionId = await getInstitutionIdForUser(userId);
  const conn = await pool.getConnection();
  let jobId: number;

  try {
    await conn.beginTransaction();
    const [result] = await conn.query<ResultSetHeader>(
      `INSERT INTO jobs (
        institution_id, title, department, employment_type, work_mode,
        location, salary_range, experience_level, deadline, status, description
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        institutionId,
        payload.title,
        payload.department,
        payload.employmentType,
        payload.workMode,
        payload.location,
        payload.salaryRange || null,
        payload.experienceLevel || null,
        payload.deadline,
        payload.status,
        payload.description,
      ]
    );
    jobId = result.insertId;

    const uniqueSkills = Array.from(
      new Set(payload.skills.map((s) => s.trim()).filter(Boolean))
    );
    if (uniqueSkills.length > 0) {
      const values = uniqueSkills.map((skill) => [jobId, skill]);
      await conn.query(
        "INSERT INTO job_skills (job_id, skill_name) VALUES ?",
        [values]
      );
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  return getPublicJobById(jobId);
}

export async function updateInstitutionJob(
  userId: number,
  jobId: number,
  payload: JobPayload
) {
  await assertFutureDeadline(payload.deadline);
  const institutionId = await getInstitutionIdForUser(userId);
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();
    const [result] = await conn.query<ResultSetHeader>(
      `UPDATE jobs SET
        title = ?, department = ?, employment_type = ?, work_mode = ?,
        location = ?, salary_range = ?, experience_level = ?, deadline = ?,
        status = ?, description = ?
      WHERE id = ? AND institution_id = ?`,
      [
        payload.title,
        payload.department,
        payload.employmentType,
        payload.workMode,
        payload.location,
        payload.salaryRange || null,
        payload.experienceLevel || null,
        payload.deadline,
        payload.status,
        payload.description,
        jobId,
        institutionId,
      ]
    );

    if (result.affectedRows === 0) {
      throw new AppError("Job posting not found for this institution", 404);
    }

    await conn.query("DELETE FROM job_skills WHERE job_id = ?", [jobId]);
    const uniqueSkills = Array.from(
      new Set(payload.skills.map((s) => s.trim()).filter(Boolean))
    );
    if (uniqueSkills.length > 0) {
      const values = uniqueSkills.map((skill) => [jobId, skill]);
      await conn.query(
        "INSERT INTO job_skills (job_id, skill_name) VALUES ?",
        [values]
      );
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  return getPublicJobById(jobId);
}

export async function updateInstitutionJobStatus(
  userId: number,
  jobId: number,
  status: JobStatus
) {
  const institutionId = await getInstitutionIdForUser(userId);
  const [result] = await pool.query<ResultSetHeader>(
    "UPDATE jobs SET status = ? WHERE id = ? AND institution_id = ?",
    [status, jobId, institutionId]
  );

  if (result.affectedRows === 0) {
    throw new AppError("Job posting not found for this institution", 404);
  }

  return getPublicJobById(jobId);
}

export async function duplicateInstitutionJob(userId: number, jobId: number) {
  const institutionId = await getInstitutionIdForUser(userId);
  const [rows] = await pool.query<JobRow[]>(
    "SELECT * FROM jobs WHERE id = ? AND institution_id = ? LIMIT 1",
    [jobId, institutionId]
  );
  if (rows.length === 0) {
    throw new AppError("Job posting not found for this institution", 404);
  }

  const original = rows[0];
  const [skills] = await pool.query<SkillRow[]>(
    "SELECT skill_name FROM job_skills WHERE job_id = ?",
    [jobId]
  );
  const originalDeadline =
    original.deadline instanceof Date
      ? original.deadline.toISOString().split("T")[0]
      : String(original.deadline).slice(0, 10);
  const [deadlineRows] = await pool.query<RowDataPacket[]>(
    `SELECT DATE_FORMAT(
      CASE
        WHEN ? > CURDATE() THEN ?
        ELSE DATE_ADD(CURDATE(), INTERVAL 1 DAY)
      END,
      '%Y-%m-%d'
    ) AS deadline`,
    [originalDeadline, originalDeadline]
  );

  return createInstitutionJob(userId, {
    title: `${original.title} (Copy)`,
    department: original.department,
    employmentType: original.employment_type,
    workMode: original.work_mode,
    location: original.location,
    salaryRange: original.salary_range ?? undefined,
    experienceLevel: original.experience_level ?? undefined,
    deadline: String(deadlineRows[0]?.deadline ?? ""),
    status: "Draft",
    skills: skills.map((s) => s.skill_name),
    description: original.description,
  });
}

export async function deleteInstitutionJob(userId: number, jobId: number) {
  const institutionId = await getInstitutionIdForUser(userId);
  const [result] = await pool.query<ResultSetHeader>(
    "DELETE FROM jobs WHERE id = ? AND institution_id = ?",
    [jobId, institutionId]
  );
  if (result.affectedRows === 0) {
    throw new AppError("Job posting not found for this institution", 404);
  }
}
