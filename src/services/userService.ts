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
      return response.data.data;
    } catch (error) {
      console.error("Error fetching users:", error);
      throw error;
    }
  },

  // Lấy thông tin user theo ID
  getUserById: async (userId: number): Promise<User> => {
    try {
      const response = await api.get<UserResponse>(`/api/Users/${userId}`);
      return response.data.data;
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
      return response.data.data;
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
      return response.data.data;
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
      return response.data.data;
    } catch (error) {
      console.error(`Error restoring user ${userId}:`, error);
      throw error;
    }
  }
};