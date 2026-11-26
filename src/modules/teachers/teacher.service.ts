import { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";

export interface TeacherPayload {
  fullName: string;
  designation?: string;
  email: string;
  phoneNumber: string;
  highestQualification?: string;
  yearsOfExperience?: string;
  primarySubject: string;
  preferredEmploymentType:
    | "Full-time"
    | "Part-time"
    | "Contract"
    | "Visiting / Adjunct"
    | "Internship";
  preferredWorkMode: "On-site" | "Hybrid" | "Remote";
  city: string;
  state?: string;
  country: string;
  availability?: string;
  portfolioUrl?: string;
  linkedinUrl?: string;
  bio?: string;
  subjects: string[];
  verifiedConfirmed: boolean;
}

interface TeacherRow extends RowDataPacket {
  id: number;
  user_id: number;
  full_name: string;
  designation: string | null;
  email: string;
  phone_number: string;
  highest_qualification: string | null;
  years_of_experience: string | null;
  primary_subject: string;
  preferred_employment_type: TeacherPayload["preferredEmploymentType"];
  preferred_work_mode: TeacherPayload["preferredWorkMode"];
  city: string;
  state: string | null;
  country: string;
  availability: string | null;
  portfolio_url: string | null;
  linkedin_url: string | null;
  bio: string | null;
  verified_confirmed: number;
  updated_at: Date;
}

interface SubjectRow extends RowDataPacket {
  subject_name: string;
}

interface SubjectWithTeacherRow extends RowDataPacket {
  teacher_id: number;
  subject_name: string;
}

function mapTeacherRow(row: TeacherRow, subjects: string[]) {
  return {
    id: row.id,
    userId: row.user_id,
    fullName: row.full_name,
    designation: row.designation ?? "",
    email: row.email,
    phoneNumber: row.phone_number,
    highestQualification: row.highest_qualification ?? "",
    yearsOfExperience: row.years_of_experience ?? "",
    primarySubject: row.primary_subject,
    subjects,
    preferredEmploymentType: row.preferred_employment_type,
    preferredWorkMode: row.preferred_work_mode,
    city: row.city,
    state: row.state ?? "",
    country: row.country,
    availability: row.availability ?? "",
    portfolioUrl: row.portfolio_url ?? "",
    linkedinUrl: row.linkedin_url ?? "",
    bio: row.bio ?? "",
    verifiedConfirmed: Boolean(row.verified_confirmed),
    updatedAt: row.updated_at,
  };
}

export async function getTeacherIdForUser(userId: number): Promise<number> {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT id FROM teachers WHERE user_id = ? LIMIT 1",
    [userId]
  );
  if (rows.length === 0) {
    throw new AppError("Please complete your Teacher Profile first", 404);
  }
  return rows[0].id as number;
}

export async function getTeacherByUserId(userId: number) {
  const [rows] = await pool.query<TeacherRow[]>(
    "SELECT * FROM teachers WHERE user_id = ? LIMIT 1",
    [userId]
  );
  if (rows.length === 0) {
    return null;
  }

  const teacher = rows[0];
  const [subjectRows] = await pool.query<SubjectRow[]>(
    "SELECT subject_name FROM teacher_subjects WHERE teacher_id = ? ORDER BY subject_name ASC",
    [teacher.id]
  );

  return mapTeacherRow(
    teacher,
    subjectRows.map((s) => s.subject_name)
  );
}

/**
 * Public teacher directory. Returns every teacher profile but omits private
 * contact details (email, phone number) since this endpoint is unauthenticated.
 */
export async function listTeachers() {
  const [rows] = await pool.query<TeacherRow[]>(
    "SELECT * FROM teachers ORDER BY updated_at DESC, id DESC"
  );
  if (rows.length === 0) return [];

  const teacherIds = rows.map((r) => r.id);
  const [subjectRows] = await pool.query<SubjectWithTeacherRow[]>(
    "SELECT teacher_id, subject_name FROM teacher_subjects WHERE teacher_id IN (?) ORDER BY subject_name ASC",
    [teacherIds]
  );

  const subjectMap = new Map<number, string[]>();
  for (const s of subjectRows) {
    const arr = subjectMap.get(s.teacher_id) ?? [];
    arr.push(s.subject_name);
    subjectMap.set(s.teacher_id, arr);
  }

  return rows.map((row) => {
    const mapped = mapTeacherRow(row, subjectMap.get(row.id) ?? []);
    return {
      id: mapped.id,
      fullName: mapped.fullName,
      designation: mapped.designation,
      highestQualification: mapped.highestQualification,
      yearsOfExperience: mapped.yearsOfExperience,
      primarySubject: mapped.primarySubject,
      subjects: mapped.subjects,
      preferredEmploymentType: mapped.preferredEmploymentType,
      preferredWorkMode: mapped.preferredWorkMode,
      city: mapped.city,
      state: mapped.state,
      country: mapped.country,
      availability: mapped.availability,
      portfolioUrl: mapped.portfolioUrl,
      linkedinUrl: mapped.linkedinUrl,
      bio: mapped.bio,
      verifiedConfirmed: mapped.verifiedConfirmed,
      updatedAt: mapped.updatedAt,
    };
  });
}

export async function upsertTeacher(userId: number, payload: TeacherPayload) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [existing] = await conn.query<RowDataPacket[]>(
      "SELECT id FROM teachers WHERE user_id = ? LIMIT 1",
      [userId]
    );

    let teacherId: number;

    if (existing.length === 0) {
      const [result] = await conn.query<ResultSetHeader>(
        `INSERT INTO teachers (
          user_id, full_name, designation, email, phone_number,
          highest_qualification, years_of_experience, primary_subject,
          preferred_employment_type, preferred_work_mode, city, state,
          country, availability, portfolio_url, linkedin_url, bio,
          verified_confirmed
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          payload.fullName,
          payload.designation || null,
          payload.email,
          payload.phoneNumber,
          payload.highestQualification || null,
          payload.yearsOfExperience || null,
          payload.primarySubject,
          payload.preferredEmploymentType,
          payload.preferredWorkMode,
          payload.city,
          payload.state || null,
          payload.country,
          payload.availability || null,
          payload.portfolioUrl || null,
          payload.linkedinUrl || null,
          payload.bio || null,
          payload.verifiedConfirmed ? 1 : 0,
        ]
      );
      teacherId = result.insertId;
    } else {
      teacherId = existing[0].id as number;
      await conn.query(
        `UPDATE teachers SET
          full_name = ?, designation = ?, email = ?, phone_number = ?,
          highest_qualification = ?, years_of_experience = ?,
          primary_subject = ?, preferred_employment_type = ?,
          preferred_work_mode = ?, city = ?, state = ?, country = ?,
          availability = ?, portfolio_url = ?, linkedin_url = ?, bio = ?,
          verified_confirmed = ?
        WHERE id = ?`,
        [
          payload.fullName,
          payload.designation || null,
          payload.email,
          payload.phoneNumber,
          payload.highestQualification || null,
          payload.yearsOfExperience || null,
          payload.primarySubject,
          payload.preferredEmploymentType,
          payload.preferredWorkMode,
          payload.city,
          payload.state || null,
          payload.country,
          payload.availability || null,
          payload.portfolioUrl || null,
          payload.linkedinUrl || null,
          payload.bio || null,
          payload.verifiedConfirmed ? 1 : 0,
          teacherId,
        ]
      );
    }

    await conn.query("DELETE FROM teacher_subjects WHERE teacher_id = ?", [
      teacherId,
    ]);

    const uniqueSubjects = Array.from(
      new Set(payload.subjects.map((s) => s.trim()).filter(Boolean))
    );
    if (uniqueSubjects.length > 0) {
      const values = uniqueSubjects.map((name) => [teacherId, name]);
      await conn.query(
        "INSERT INTO teacher_subjects (teacher_id, subject_name) VALUES ?",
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

  return getTeacherByUserId(userId);
}
