import api from "./api";

// API thực tế trả về role là string ("Admin", "Parent", "Child")
export type UserRoleType = "Admin" | "Parent" | "Child";

export const UserRole = {
  Admin: "Admin",
  Parent: "Parent",
  Child: "Child",
} as const;

export const UserRoleMap = {
  "Admin": "Admin",
  "Parent": "Parent", 
  "Child": "Child",
};

// Types
export interface User {
  userId: number;
  username: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  role: string; // API thực tế trả về string
  isDeleted: boolean;
  createdAt?: string;   // optional vì có thể API không trả về
}

export interface CreateUserRequest {
  username: string;
  password: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  role: number; // API expects number (Admin=1, Parent=2, Child=3)
}

export interface UpdateUserRequest {
  username: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  role: number; // API expects number (Admin=1, Parent=2, Child=3)
  password?: string;
}

export interface UsersResponse {
  success: boolean;
  data: User[];
}

export interface UserResponse {
  success: boolean;
  message: string;
  data: User;
}

const pickCreatedAt = (raw: any): string | undefined => {
  if (!raw || typeof raw !== "object") return undefined;

  const direct = raw?.createdAt ?? raw?.CreatedAt ?? raw?.createdDate ?? raw?.CreatedDate ?? raw?.createAt ?? raw?.created_at;
  if (direct) return String(direct);

  const key = Object.keys(raw).find((k) => /created/i.test(k) && /(at|date)/i.test(k));
  const value = key ? raw[key] : undefined;
  return value ? String(value) : undefined;
};

const unwrapUserPayload = (payload: any): any => {
  if (!payload || typeof payload !== "object") return payload;

  // Support wrappers like { data: { ... } } or { user: { ... } }.
  const first = payload.data ?? payload.user ?? payload.User ?? payload;
  if (first && typeof first === "object") {
    return first.data ?? first.user ?? first.User ?? first;
  }
  return first;
};

const normalizeUser = (raw: any): User => {
  const src = unwrapUserPayload(raw);
  const createdAtRaw = pickCreatedAt(src);

  return {
    userId: Number(src?.userId ?? src?.UserId ?? 0),
    username: String(src?.username ?? src?.Username ?? ""),
    email: String(src?.email ?? src?.Email ?? ""),
    fullName: String(src?.fullName ?? src?.FullName ?? ""),
    phoneNumber: src?.phoneNumber ?? src?.PhoneNumber ?? undefined,
    role: String(src?.role ?? src?.Role ?? "Parent"),
    isDeleted: Boolean(src?.isDeleted ?? src?.IsDeleted ?? false),
    createdAt: createdAtRaw ? String(createdAtRaw) : undefined,
  };
};

// API functions
export const userService = {
  // Lấy danh sách users
  getUsers: async (params?: {
    role?: UserRoleType;
    keyword?: string;
    includeDeleted?: boolean;
  }): Promise<User[]> => {
    try {
      const response = await api.get<UsersResponse>("/api/Users", { params });
      return Array.isArray(response.data.data)
        ? response.data.data.map((u: any) => normalizeUser(u))
        : [];
    } catch (error) {
      console.error("Error fetching users:", error);
      throw error;
    }
  },

  // Lấy thông tin user theo ID
  getUserById: async (userId: number): Promise<User> => {
    try {
      const response = await api.get<UserResponse>(`/api/Users/${userId}`);
      return normalizeUser(response.data.data);
    } catch (error) {
      console.error(`Error fetching user ${userId}:`, error);
      throw error;
    }
  },

  // Tạo user mới
  createUser: async (userData: CreateUserRequest): Promise<User> => {
    try {
      console.log("Creating user with data:", userData);
      const response = await api.post<UserResponse>("/api/Users", userData);
      console.log("User created successfully:", response.data);
      return normalizeUser(response.data.data);
    } catch (error: any) {
      console.error("Error creating user:", error);
      if (error.response) {
        console.error("API Response data:", error.response.data);
        console.error("API Response status:", error.response.status);
      }
      throw error;
    }
  },

  // Cập nhật user
  updateUser: async (userId: number, userData: UpdateUserRequest): Promise<User> => {
    try {
      const response = await api.put<UserResponse>(`/api/Users/${userId}`, userData);
      return normalizeUser(response.data.data);
    } catch (error) {
      console.error(`Error updating user ${userId}:`, error);
      throw error;
    }
  },

  // Xóa user (soft delete)
  deleteUser: async (userId: number): Promise<void> => {
    try {
      await api.delete(`/api/Users/${userId}`);
    } catch (error) {
      console.error(`Error deleting user ${userId}:`, error);
      throw error;
    }
  },

  // Khôi phục user đã xóa
  restoreUser: async (userId: number): Promise<User> => {
    try {
      const response = await api.patch<UserResponse>(`/api/Users/${userId}/restore`);
      return normalizeUser(response.data.data);
    } catch (error) {
      console.error(`Error restoring user ${userId}:`, error);
      throw error;
    }
  }
};