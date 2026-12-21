export type Student = {
  id: string;
  fullName: string;
  schoolClass: string;
  phone: string;
  feePerSession: number;
  attendanceDates: string[];
};

export type Tab = {
  id: string;
  name: string;
  students: Student[];
  feePerSession: number | null;
};

export type AppData = {
  tabs: Tab[];
  history: Tab[];
};

export type StudentInput = {
  fullName: string;
  schoolClass: string;
  phone: string;
  feeInput: string;
};

export type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };
