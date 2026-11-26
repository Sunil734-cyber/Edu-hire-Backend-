import { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";

export interface InstitutionPayload {
  institutionName: string;
  institutionType: string;
  registrationId?: string;
  yearEstablished?: string;
  institutionSize?: string;
  officialEmail: string;
  phoneNumber: string;
  website?: string;
  linkedinUrl?: string;
  contactPersonName?: string;
  contactPersonRole?: string;
  address?: string;
  city: string;
  state?: string;
  postalCode?: string;
  country: string;
  about?: string;
  departments: string[];
  defaultWorkMode: "On-site" | "Hybrid" | "Remote";
  verifiedConfirmed: boolean;
}

interface InstitutionRow extends RowDataPacket {
  id: number;
  user_id: number;
  institution_name: string;
  institution_type: string;
  registration_id: string | null;
  year_established: string | null;
  institution_size: string | null;
  official_email: string;
  phone_number: string;
  website: string | null;
  linkedin_url: string | null;
  contact_person_name: string | null;
  contact_person_role: string | null;
  address: string | null;
  city: string;
  state: string | null;
  postal_code: string | null;
  country: string;
  about: string | null;
  default_work_mode: "On-site" | "Hybrid" | "Remote";
  verified_confirmed: number;
  updated_at: Date;
}

interface DeptRow extends RowDataPacket {
  name: string;
}

function mapInstitutionRow(row: InstitutionRow, departments: string[]) {
  return {
    id: row.id,
    userId: row.user_id,
    institutionName: row.institution_name,
    institutionType: row.institution_type,
    registrationId: row.registration_id ?? "",
    yearEstablished: row.year_established ?? "",
    institutionSize: row.institution_size ?? "",
    officialEmail: row.official_email,
    phoneNumber: row.phone_number,
    website: row.website ?? "",
    linkedinUrl: row.linkedin_url ?? "",
    contactPersonName: row.contact_person_name ?? "",
    contactPersonRole: row.contact_person_role ?? "",
    address: row.address ?? "",
    city: row.city,
    state: row.state ?? "",
    postalCode: row.postal_code ?? "",
    country: row.country,
    about: row.about ?? "",
    departments,
    defaultWorkMode: row.default_work_mode,
    verifiedConfirmed: Boolean(row.verified_confirmed),
    updatedAt: row.updated_at,
  };
}

export async function getInstitutionIdForUser(userId: number): Promise<number> {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT id FROM institutions WHERE user_id = ? LIMIT 1",
    [userId]
  );
  if (rows.length === 0) {
    throw new AppError(
      "Please complete your Institution Details profile first",
      404
    );
  }
  return rows[0].id as number;
}

export async function getInstitutionByUserId(userId: number) {
  const [rows] = await pool.query<InstitutionRow[]>(
    "SELECT * FROM institutions WHERE user_id = ? LIMIT 1",
    [userId]
  );
  if (rows.length === 0) {
    return null;
  }

  const inst = rows[0];
  const [deptRows] = await pool.query<DeptRow[]>(
    "SELECT name FROM institution_departments WHERE institution_id = ? ORDER BY name ASC",
    [inst.id]
  );

  return mapInstitutionRow(
    inst,
    deptRows.map((d) => d.name)
  );
}

export async function upsertInstitution(
  userId: number,
  payload: InstitutionPayload
) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [existing] = await conn.query<RowDataPacket[]>(
      "SELECT id FROM institutions WHERE user_id = ? LIMIT 1",
      [userId]
    );

    let institutionId: number;

    if (existing.length === 0) {
      const [result] = await conn.query<ResultSetHeader>(
        `INSERT INTO institutions (
          user_id, institution_name, institution_type, registration_id,
          year_established, institution_size, official_email, phone_number,
          website, linkedin_url, contact_person_name, contact_person_role,
          address, city, state, postal_code, country, about,
          default_work_mode, verified_confirmed
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          payload.institutionName,
          payload.institutionType,
          payload.registrationId || null,
          payload.yearEstablished || null,
          payload.institutionSize || null,
          payload.officialEmail,
          payload.phoneNumber,
          payload.website || null,
          payload.linkedinUrl || null,
          payload.contactPersonName || null,
          payload.contactPersonRole || null,
          payload.address || null,
          payload.city,
          payload.state || null,
          payload.postalCode || null,
          payload.country,
          payload.about || null,
          payload.defaultWorkMode,
          payload.verifiedConfirmed ? 1 : 0,
        ]
      );
      institutionId = result.insertId;
    } else {
      institutionId = existing[0].id as number;
      await conn.query(
        `UPDATE institutions SET
          institution_name = ?, institution_type = ?, registration_id = ?,
          year_established = ?, institution_size = ?, official_email = ?,
          phone_number = ?, website = ?, linkedin_url = ?,
          contact_person_name = ?, contact_person_role = ?, address = ?,
          city = ?, state = ?, postal_code = ?, country = ?, about = ?,
          default_work_mode = ?, verified_confirmed = ?
        WHERE id = ?`,
        [
          payload.institutionName,
          payload.institutionType,
          payload.registrationId || null,
          payload.yearEstablished || null,
          payload.institutionSize || null,
          payload.officialEmail,
          payload.phoneNumber,
          payload.website || null,
          payload.linkedinUrl || null,
          payload.contactPersonName || null,
          payload.contactPersonRole || null,
          payload.address || null,
          payload.city,
          payload.state || null,
          payload.postalCode || null,
          payload.country,
          payload.about || null,
          payload.defaultWorkMode,
          payload.verifiedConfirmed ? 1 : 0,
          institutionId,
        ]
      );
    }

    await conn.query(
      "DELETE FROM institution_departments WHERE institution_id = ?",
      [institutionId]
    );

    const uniqueDepts = Array.from(
      new Set(payload.departments.map((d) => d.trim()).filter(Boolean))
    );
    if (uniqueDepts.length > 0) {
      const values = uniqueDepts.map((name) => [institutionId, name]);
      await conn.query(
        "INSERT INTO institution_departments (institution_id, name) VALUES ?",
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

  return getInstitutionByUserId(userId);
}
