import { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { closeExpiredJobs } from "../jobs/job.service";
import { getInstitutionIdForUser } from "../institutions/institution.service";
import { getTeacherIdForUser } from "../teachers/teacher.service";

export type ApplicationStatus =
  | "Submitted"
  | "Under Review"
  | "Shortlisted"
  | "Interviewing"
  | "Rejected"
  | "Accepted";

interface TeacherApplicationRow extends RowDataPacket {
  id: number;
  job_id: number;
  status: ApplicationStatus;
  applied_at: Date;
  job_title: string;
  department: string;
  location: string;
  work_mode: string;
  employment_type: string;
  salary_range: string | null;
  deadline: Date | string;
  institution_name: string;
}

interface JobApplicantRow extends RowDataPacket {
  application_id: number;
  status: ApplicationStatus;
  applied_at: Date;
  teacher_id: number;
  full_name: string;
  designation: string | null;
  email: string;
  phone_number: string;
  highest_qualification: string | null;
  years_of_experience: string | null;
  primary_subject: string;
  city: string;
  country: string;
}

export async function applyToJob(teacherUserId: number, jobId: number) {
  const teacherId = await getTeacherIdForUser(teacherUserId);
  await closeExpiredJobs();

  const [jobRows] = await pool.query<RowDataPacket[]>(
    "SELECT id, status, deadline > CURDATE() AS deadline_is_future FROM jobs WHERE id = ? LIMIT 1",
    [jobId]
  );
  if (jobRows.length === 0) {
    throw new AppError("Job posting not found", 404);
  }
  if (
    jobRows[0].status !== "Open" ||
    Number(jobRows[0].deadline_is_future) !== 1
  ) {
    await closeExpiredJobs();
    throw new AppError("This job posting is not currently accepting applications", 400);
  }

  const [existing] = await pool.query<RowDataPacket[]>(
    "SELECT id FROM applications WHERE job_id = ? AND teacher_id = ? LIMIT 1",
    [jobId, teacherId]
  );
  if (existing.length > 0) {
    throw new AppError("You have already applied to this job", 409);
  }

  const [result] = await pool.query<ResultSetHeader>(
    `INSERT INTO applications (job_id, teacher_id, status)
     SELECT id, ?, 'Submitted'
     FROM jobs
     WHERE id = ? AND status = 'Open' AND deadline > CURDATE()`,
    [teacherId, jobId]
  );
  if (result.affectedRows === 0) {
    await closeExpiredJobs();
    throw new AppError(
      "This job posting is not currently accepting applications",
      400
    );
  }

  return {
    id: String(result.insertId),
    jobId: String(jobId),
    status: "Submitted" as ApplicationStatus,
    appliedAt: new Date().toISOString().split("T")[0],
  };
}

export async function listTeacherApplications(teacherUserId: number) {
  const teacherId = await getTeacherIdForUser(teacherUserId);

  const [rows] = await pool.query<TeacherApplicationRow[]>(
    `SELECT
      a.id,
      a.job_id,
      a.status,
      a.applied_at,
      j.title AS job_title,
      j.department,
      j.location,
      j.work_mode,
      j.employment_type,
      j.salary_range,
      j.deadline,
      i.institution_name
    FROM applications a
    JOIN jobs j ON j.id = a.job_id
    JOIN institutions i ON i.id = j.institution_id
    WHERE a.teacher_id = ?
    ORDER BY a.applied_at DESC, a.id DESC`,
    [teacherId]
  );

  return rows.map((r) => ({
    id: String(r.id),
    jobId: String(r.job_id),
    status: r.status,
    appliedAt:
      r.applied_at instanceof Date
        ? r.applied_at.toISOString().split("T")[0]
        : String(r.applied_at).slice(0, 10),
    job: {
      id: String(r.job_id),
      title: r.job_title,
      department: r.department,
      location: r.location,
      workMode: r.work_mode,
      employmentType: r.employment_type,
      salaryRange: r.salary_range ?? "Competitive",
      deadline:
        r.deadline instanceof Date
          ? r.deadline.toISOString().split("T")[0]
          : String(r.deadline).slice(0, 10),
      institutionName: r.institution_name,
    },
  }));
}

export async function listJobApplicantsForInstitution(
  institutionUserId: number,
  jobId: number
) {
  const institutionId = await getInstitutionIdForUser(institutionUserId);

  const [jobRows] = await pool.query<RowDataPacket[]>(
    "SELECT id FROM jobs WHERE id = ? AND institution_id = ? LIMIT 1",
    [jobId, institutionId]
  );
  if (jobRows.length === 0) {
    throw new AppError("Job posting not found for this institution", 404);
  }

  const [rows] = await pool.query<JobApplicantRow[]>(
    `SELECT
      a.id AS application_id,
      a.status,
      a.applied_at,
      t.id AS teacher_id,
      t.full_name,
      t.designation,
      t.email,
      t.phone_number,
      t.highest_qualification,
      t.years_of_experience,
      t.primary_subject,
      t.city,
      t.country
    FROM applications a
    JOIN teachers t ON t.id = a.teacher_id
    WHERE a.job_id = ?
    ORDER BY a.applied_at DESC`,
    [jobId]
  );

  return rows.map((r) => ({
    applicationId: String(r.application_id),
    status: r.status,
    appliedAt:
      r.applied_at instanceof Date
        ? r.applied_at.toISOString().split("T")[0]
        : String(r.applied_at).slice(0, 10),
    teacher: {
      id: String(r.teacher_id),
      fullName: r.full_name,
      designation: r.designation ?? "",
      email: r.email,
      phoneNumber: r.phone_number,
      highestQualification: r.highest_qualification ?? "",
      yearsOfExperience: r.years_of_experience ?? "",
      primarySubject: r.primary_subject,
      city: r.city,
      country: r.country,
    },
  }));
}

export async function updateApplicationStatus(
  institutionUserId: number,
  applicationId: number,
  status: ApplicationStatus
) {
  const institutionId = await getInstitutionIdForUser(institutionUserId);

  const [result] = await pool.query<ResultSetHeader>(
    `UPDATE applications a
     JOIN jobs j ON j.id = a.job_id
     SET a.status = ?
     WHERE a.id = ? AND j.institution_id = ?`,
    [status, applicationId, institutionId]
  );

  if (result.affectedRows === 0) {
    throw new AppError("Application not found for this institution", 404);
  }

  return {
    applicationId: String(applicationId),
    status,
  };
}
