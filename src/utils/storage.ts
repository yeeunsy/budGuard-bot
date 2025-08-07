// 공통 저장 스크립트
import * as fs from 'fs';
import * as path from 'path';

const filePath = path.join(__dirname, '..', '..', 'attendance.json');

export type AttendanceData = Record<string, { present: string[]; absent: string[] }>;

export function loadAttendance(): AttendanceData {
  if (!fs.existsSync(filePath)) return {};
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function saveAttendance(data: AttendanceData): void {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}