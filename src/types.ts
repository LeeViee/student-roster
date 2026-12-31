export type Student = {
  id: string;
  fullName: string;
  schoolClass: string;
  phone: string;
  feePerSession: number;
  attendanceDates: string[];
  paidDates: string[];
  prepaidSessions: number;
};

export type TuitionPaymentKind = "month" | "session";

export type TuitionPayment = {
  id: string;
  studentId: string;
  collectedOn: string;
  kind: TuitionPaymentKind;
  amount: number;
  yearMonth?: string;
  sessionCount?: number;
};

export type Tab = {
  id: string;
  name: string;
  students: Student[];
  feePerSession: number | null;
  payments: TuitionPayment[];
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
