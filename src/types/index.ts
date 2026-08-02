export type AuthProvider = "local" | "google";

export type User = {
  id: string;
  name: string;
  email: string;
  /** Only for local accounts; Google users have no password */
  password?: string;
  provider: AuthProvider;
  googleId?: string;
  avatarUrl?: string;
  role: "admin" | "user";
  createdAt: string;
};

export type Doctor = {
  id: string;
  userId: string;
  name: string;
  email?: string;
  phone?: string;
  clinic?: string;
  notes?: string;
  active: boolean;
  createdAt: string;
};

export type WorkType = {
  id: string;
  userId: string;
  name: string;
  description?: string;
  basePrice?: number | null;
  estimatedDays?: number | null;
  active: boolean;
  createdAt: string;
};

export type Job = {
  id: string;
  userId: string;
  code: string;
  patientName: string;
  description?: string;
  status: string;
  priority: string;
  receivedAt: string;
  dueDate?: string | null;
  deliveredAt?: string | null;
  price?: number | null;
  toothNumbers?: string;
  shade?: string;
  notes?: string;
  doctorId: string;
  workTypeId: string;
  createdAt: string;
};

export type AppNotification = {
  id: string;
  title: string;
  message: string;
  type: "INFO" | "SUCCESS" | "WARNING" | "DANGER";
  read: boolean;
  link?: string;
  userId?: string;
  createdAt: string;
};

export type StoreData = {
  users: User[];
  doctors: Doctor[];
  workTypes: WorkType[];
  jobs: Job[];
  notifications: AppNotification[];
  sessionUserId: string | null;
};
