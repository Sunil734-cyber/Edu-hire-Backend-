CREATE DATABASE IF NOT EXISTS eduhire_portal;
USE eduhire_portal;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('institution', 'teacher') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS institutions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL UNIQUE,
  institution_name VARCHAR(255) NOT NULL,
  institution_type VARCHAR(100) NOT NULL DEFAULT 'University',
  registration_id VARCHAR(120) DEFAULT NULL,
  year_established VARCHAR(10) DEFAULT NULL,
  institution_size VARCHAR(60) DEFAULT NULL,
  official_email VARCHAR(255) NOT NULL,
  phone_number VARCHAR(50) NOT NULL,
  website VARCHAR(255) DEFAULT NULL,
  linkedin_url VARCHAR(255) DEFAULT NULL,
  contact_person_name VARCHAR(150) DEFAULT NULL,
  contact_person_role VARCHAR(150) DEFAULT NULL,
  address VARCHAR(255) DEFAULT NULL,
  city VARCHAR(120) NOT NULL,
  state VARCHAR(120) DEFAULT NULL,
  postal_code VARCHAR(30) DEFAULT NULL,
  country VARCHAR(120) NOT NULL,
  about TEXT DEFAULT NULL,
  default_work_mode ENUM('On-site', 'Hybrid', 'Remote') NOT NULL DEFAULT 'On-site',
  verified_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_inst_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS institution_departments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  institution_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  UNIQUE KEY uq_inst_dept (institution_id, name),
  CONSTRAINT fk_dept_inst FOREIGN KEY (institution_id) REFERENCES institutions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS teachers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL UNIQUE,
  full_name VARCHAR(200) NOT NULL,
  designation VARCHAR(150) DEFAULT NULL,
  email VARCHAR(255) NOT NULL,
  phone_number VARCHAR(50) NOT NULL,
  highest_qualification VARCHAR(150) DEFAULT NULL,
  years_of_experience VARCHAR(60) DEFAULT NULL,
  primary_subject VARCHAR(150) NOT NULL,
  preferred_employment_type ENUM('Full-time', 'Part-time', 'Contract', 'Visiting / Adjunct', 'Internship') NOT NULL DEFAULT 'Full-time',
  preferred_work_mode ENUM('On-site', 'Hybrid', 'Remote') NOT NULL DEFAULT 'On-site',
  city VARCHAR(120) NOT NULL,
  state VARCHAR(120) DEFAULT NULL,
  country VARCHAR(120) NOT NULL,
  availability VARCHAR(120) DEFAULT NULL,
  portfolio_url VARCHAR(255) DEFAULT NULL,
  linkedin_url VARCHAR(255) DEFAULT NULL,
  bio TEXT DEFAULT NULL,
  verified_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_teacher_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS teacher_subjects (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  teacher_id BIGINT UNSIGNED NOT NULL,
  subject_name VARCHAR(120) NOT NULL,
  UNIQUE KEY uq_teacher_subj (teacher_id, subject_name),
  CONSTRAINT fk_subj_teacher FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS jobs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  institution_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(255) NOT NULL,
  department VARCHAR(150) NOT NULL,
  employment_type ENUM('Full-time', 'Part-time', 'Contract', 'Visiting / Adjunct', 'Internship') NOT NULL DEFAULT 'Full-time',
  work_mode ENUM('On-site', 'Hybrid', 'Remote') NOT NULL DEFAULT 'On-site',
  location VARCHAR(150) NOT NULL,
  salary_range VARCHAR(120) DEFAULT NULL,
  experience_level VARCHAR(80) DEFAULT NULL,
  deadline DATE NOT NULL,
  status ENUM('Open', 'Paused', 'Closed', 'Draft') NOT NULL DEFAULT 'Open',
  description TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_jobs_status (status),
  INDEX idx_jobs_department (department),
  INDEX idx_jobs_work_mode (work_mode),
  FULLTEXT INDEX ft_jobs_search (title, department, location, description),
  CONSTRAINT fk_job_inst FOREIGN KEY (institution_id) REFERENCES institutions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS job_skills (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  job_id BIGINT UNSIGNED NOT NULL,
  skill_name VARCHAR(100) NOT NULL,
  UNIQUE KEY uq_job_skill (job_id, skill_name),
  CONSTRAINT fk_skill_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS applications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  job_id BIGINT UNSIGNED NOT NULL,
  teacher_id BIGINT UNSIGNED NOT NULL,
  status ENUM('Submitted', 'Under Review', 'Shortlisted', 'Interviewing', 'Rejected', 'Accepted') NOT NULL DEFAULT 'Submitted',
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_job_teacher (job_id, teacher_id),
  INDEX idx_app_teacher (teacher_id),
  INDEX idx_app_job_status (job_id, status),
  CONSTRAINT fk_app_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
  CONSTRAINT fk_app_teacher FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE
);
