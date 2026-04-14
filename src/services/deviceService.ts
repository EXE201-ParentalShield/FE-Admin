import api from "./api";

/* ================================
   TYPES
================================ */

// Device trả về từ backend
export interface Device {
  deviceId: number;
  parentId?: number;
  username?: string;
  childName?: string;
  deviceUniqueId: string;
  deviceName: string;
  deviceType: string;
  status: number;
  isLocked: boolean;
  lockReason?: string | null;
  lockedAt?: string | null;
  lastHeartbeat?: string | null;
  batteryLevel?: number;
  storageUsage?: number;
}

// Response wrapper
export interface DevicesResponse {
  success: boolean;
  message: string;
  data: Device[];
}

export interface DeviceResponse {
  success: boolean;
  message: string;
  data: Device;
}

export interface BasicResponse {
  success: boolean;
  message: string;
}

/* ================================
   REQUEST TYPES
================================ */

// Tạo mới device
export interface CreateDeviceRequest {
  parentId: number;
  username: string;
  password: string;
  childName: string;
  deviceUniqueId: string;
  deviceName: string;
  deviceType: string;
  osVersion: string;
  status: number;
  isLocked: boolean;
}

// Update device
export interface UpdateDeviceRequest {
  parentId: number;
  username: string;
  password: string;
  childName: string;
  deviceUniqueId: string;
  deviceName: string;
  deviceType: string;
  osVersion: string;
  status: number;
  isLocked: boolean;
}

/* ================================
   SERVICE
================================ */

export const deviceService = {
  /* -------------------------------
     GET ALL DEVICES
  -------------------------------- */
  getDevices: async (): Promise<Device[]> => {
    try {
      const response = await api.get<DevicesResponse>("/api/admin/devices");
      return response.data.data;
    } catch (error) {
      console.error("Error fetching devices:", error);
      throw error;
    }
  },

  /* -------------------------------
     GET DEVICE BY ID
  -------------------------------- */
  getDeviceById: async (deviceId: number): Promise<Device> => {
    try {
      const response = await api.get<DeviceResponse>(
        `/api/admin/devices/${deviceId}`
      );
      return response.data.data;
    } catch (error) {
      console.error(`Error fetching device ${deviceId}:`, error);
      throw error;
    }
  },

  /* -------------------------------
     CREATE DEVICE
  -------------------------------- */
  createDevice: async (
    data: CreateDeviceRequest
  ): Promise<Device> => {
    try {
      const response = await api.post<DeviceResponse>(
        "/api/admin/devices",
        data
      );
      return response.data.data;
    } catch (error) {
      console.error("Error creating device:", error);
      throw error;
    }
  },

  /* -------------------------------
     UPDATE DEVICE
  -------------------------------- */
  updateDevice: async (
    deviceId: number,
    data: UpdateDeviceRequest
  ): Promise<Device> => {
    try {
      const response = await api.put<DeviceResponse>(
        `/api/admin/devices/${deviceId}`,
        data
      );
      return response.data.data;
    } catch (error) {
      console.error(`Error updating device ${deviceId}:`, error);
      throw error;
    }
  },

  /* -------------------------------
     LOCK DEVICE
  -------------------------------- */
  lockDevice: async (
    deviceId: number,
    reason?: string
  ): Promise<string> => {
    try {
      const response = await api.post<BasicResponse>(
        `/api/admin/devices/${deviceId}/lock`,
        { reason }
      );
      return response.data.message;
    } catch (error) {
      console.error(`Error locking device ${deviceId}:`, error);
      throw error;
    }
  },

  /* -------------------------------
     UNLOCK DEVICE
  -------------------------------- */
  unlockDevice: async (
    deviceId: number
  ): Promise<string> => {
    try {
      const response = await api.post<BasicResponse>(
        `/api/admin/devices/${deviceId}/unlock`
      );
      return response.data.message;
    } catch (error) {
      console.error(`Error unlocking device ${deviceId}:`, error);
      throw error;
    }
  },

  /* -------------------------------
     DELETE DEVICE
  -------------------------------- */
  deleteDevice: async (
    deviceId: number
  ): Promise<string> => {
    try {
      const response = await api.delete<BasicResponse>(
        `/api/admin/devices/${deviceId}`
      );
      return response.data.message;
    } catch (error) {
      console.error(`Error deleting device ${deviceId}:`, error);
      throw error;
    }
  }
};