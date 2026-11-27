/**
 * @generated
 * AUTO-GENERATED FILE. DO NOT EDIT DIRECTLY.
 * Base types and client for Bycme.
 * Source: typespec/main.tsp -> generated/schema/openapi.json
 */

export type PersonRole = "Admin" | "Manager" | "Rider";
export type BuildingType = "Private" | "Public";

export interface HealthStatus {
  status: string;
  timestamp: string;
  environment: string;
}

export type Gender = "Male" | "Female" | "Other" | "PreferNotToSay";

export interface EmergencyContact {
  name?: string;
  phone1?: string;
  phone2?: string;
}

export interface Person {
  id: string;
  email: string;
  name: string;
  parkingId?: string;
  parkingName?: string;
  dob?: string;
  gender?: Gender;
  mobile?: string;
  comments?: string;
  address?: string;
  emergencyContact?: EmergencyContact;
  roles: PersonRole[];
  createdAt: string;
}

export interface UpdateMyProfileRequest {
  name?: string;
  dob?: string;
  gender?: Gender;
  mobile?: string;
  address?: string;
  emergencyContact?: EmergencyContact;
}

export interface UpdatePersonAdminRequest {
  name?: string;
  dob?: string;
  gender?: Gender;
  mobile?: string;
  comments?: string;
  address?: string;
  emergencyContact?: EmergencyContact;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: Person;
}

export interface PasswordResetResponse {
  id: string;
  token: string;
  resetUrl: string;
  whatsappUrl: string;
  whatsappMessage: string;
  expiresAt: string;
  personName: string;
  personEmail: string;
  personMobile?: string;
}

export interface PasswordResetTokenInfo {
  valid: boolean;
  personName: string;
  personEmail: string;
  expiresAt: string;
}

export interface ExecutePasswordResetRequest {
  token: string;
  password: string;
}

export interface ExecutePasswordResetResponse {
  success: boolean;
  message: string;
}

export interface City {
  id: string;
  name: string;
  state: string;
  createdAt: string;
}

export interface CreateCityRequest {
  name: string;
  state: string;
}

export interface UpdateCityRequest {
  name?: string;
  state?: string;
}

export interface Building {
  id: string;
  cityId: string;
  name: string;
  buildingType: BuildingType;
  createdAt: string;
  cityName?: string;
}

export interface CreateBuildingRequest {
  cityId: string;
  name: string;
  buildingType: BuildingType;
}

export interface UpdateBuildingRequest {
  cityId?: string;
  name?: string;
  buildingType?: BuildingType;
}

export interface Parking {
  id: string;
  buildingId: string;
  name: string;
  capacity: number;
  createdAt: string;
  buildingName?: string;
  cityName?: string;
  buildingType?: BuildingType;
}

export interface CreateParkingRequest {
  buildingId: string;
  name: string;
  capacity: number;
}

export interface UpdateParkingRequest {
  buildingId?: string;
  name?: string;
  capacity?: number;
}

export type InvitationStatus = "active" | "used" | "revoked";

export interface CreateManagerInvitationRequest {
  durationHours?: number;
  isPreapproved?: boolean;
}

export interface ManagerInvitation {
  id: string;
  token: string;
  parkingId: string;
  role: PersonRole;
  createdBy: string;
  status: InvitationStatus;
  isPreapproved: boolean;
  expiresAt: string;
  inviteUrl: string;
  whatsappMessage: string;
  parkingName?: string;
  cityName?: string;
  createdByName?: string;
  createdAt: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface InvitationDetails {
  token: string;
  role: PersonRole;
  isPreapproved: boolean;
  parkingId: string;
  parkingName: string;
  buildingName?: string;
  cityName?: string;
  createdByName?: string;
  expiresAt: string;
  currentParkingId?: string;
  currentParkingName?: string;
  currentCityName?: string;
}

export type ManagerRequestStatus = "pending" | "approved" | "rejected";

export interface ManagerRequest {
  id: string;
  parkingId: string;
  personId: string;
  invitationId?: string;
  status: ManagerRequestStatus;
  createdAt: string;
  updatedAt: string;
  parkingName?: string;
  cityName?: string;
  personName?: string;
  personEmail?: string;
}

export interface RiderRequest {
  id: string;
  parkingId: string;
  personId: string;
  invitationId?: string;
  previousParkingId?: string;
  isSwitch: boolean;
  status: ManagerRequestStatus;
  createdAt: string;
  updatedAt: string;
  parkingName?: string;
  cityName?: string;
  personName?: string;
  personEmail?: string;
  previousParkingName?: string;
  previousCityName?: string;
}

export interface ParkingManager {
  id: string;
  parkingId: string;
  personId: string;
  assignedBy?: string;
  createdAt: string;
  parkingName?: string;
  cityName?: string;
  personName?: string;
  personEmail?: string;
}

export interface ParkingRider {
  id: string;
  parkingId: string;
  personId: string;
  assignedBy?: string;
  createdAt: string;
  parkingName?: string;
  cityName?: string;
  personName?: string;
  personEmail?: string;
  personMobile?: string;
  emergencyName?: string;
  emergencyPhone1?: string;
}

export interface RespondInvitationRequest {
  confirmSwitch?: boolean;
}

export interface RespondInvitationResponse {
  action: string;
  status: string;
  message: string;
  currentParkingName?: string;
  currentCityName?: string;
  targetParkingName?: string;
  request?: ManagerRequest;
  riderRequest?: RiderRequest;
  parkingManager?: ParkingManager;
  parkingRider?: ParkingRider;
}

export type CycleStatus = "Working" | "Puncture" | "Broken";
export type FrameType = "Step-Through" | "Step-Over";
export type FrameSize = "S" | "M" | "L" | "Kids";
export type GearType = "Single-Speed" | "Geared";

export interface CycleNote {
  id: string;
  cycleId: string;
  authorId?: string;
  authorName?: string;
  category: string;
  note: string;
  createdAt: string;
}

export interface CreateCycleNoteRequest {
  note: string;
  category?: string;
}

export interface Cycle {
  id: string;
  publicCycleId: string;
  parkingId: string;
  brand: string;
  cycleModel: string;
  colour: string;
  status: CycleStatus;
  lockCode?: string;
  qrCode: string;
  qrUrl: string;
  createdAt: string;
  updatedAt: string;
  parkingName?: string;
  cityName?: string;
  isAvailable?: boolean;
  isCheckedOutByMe?: boolean;
  frameType?: FrameType;
  frameSize?: FrameSize;
  frameSerial?: string;
  gearType?: GearType;
  donorName?: string;
  donorPhone?: string;
  donorDate?: string;
  donorNotes?: string;
}

export type CheckoutStatus = "active" | "returned";

export interface CycleCheckout {
  id: string;
  cycleId: string;
  personId: string;
  parkingId: string;
  checkedOutAt: string;
  returnedAt?: string;
  status: CheckoutStatus;
  publicCycleId?: string;
  brand?: string;
  cycleModel?: string;
  colour?: string;
  lockCode?: string;
  parkingName?: string;
  cityName?: string;
  returnCondition?: CycleStatus;
  returnNotes?: string;
}

export interface ReturnCycleRequest {
  condition?: CycleStatus;
  notes?: string;
}

export interface ActiveCheckoutResponse {
  activeCheckout?: CycleCheckout;
}

export interface HomeParkingResponse {
  parking: Parking;
  cycles: Cycle[];
  activeCheckout?: CycleCheckout;
}

export interface CreateCycleRequest {
  publicCycleId?: string;
  brand: string;
  cycleModel: string;
  colour: string;
  status?: CycleStatus;
  lockCode: string;
  qrCode?: string;
  frameType?: FrameType;
  frameSize?: FrameSize;
  frameSerial?: string;
  gearType?: GearType;
  donorName?: string;
  donorPhone?: string;
  donorDate?: string;
  donorNotes?: string;
}

export interface UpdateCycleRequest {
  brand?: string;
  cycleModel?: string;
  colour?: string;
  status?: CycleStatus;
  lockCode?: string;
  qrCode?: string;
  parkingId?: string;
  frameType?: FrameType;
  frameSize?: FrameSize;
  frameSerial?: string;
  gearType?: GearType;
  donorName?: string;
  donorPhone?: string;
  donorDate?: string;
  donorNotes?: string;
}

export interface SystemMessage {
  id: string;
  recipientId: string;
  senderId?: string;
  senderName?: string;
  title: string;
  body: string;
  category: string;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
}

export interface CreateAdminMessageRequest {
  recipientId?: string;
  title: string;
  body: string;
  category?: string;
}

export interface MarkAllMessagesReadResponse {
  markedCount: number;
  success: boolean;
}

export class BycmeClient {
  private baseUrl: string;

  constructor(baseUrl: string = "") {
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  private async request<T>(path: string, options?: RequestInit): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
    });
    if (!res.ok) {
      const err = await res.text();
      let errorMsg = err;
      try {
        const parsed = JSON.parse(err);
        if (parsed.error) errorMsg = parsed.error;
      } catch {
        // fallback to raw text
      }
      throw new Error(`API Error ${res.status}: ${errorMsg}`);
    }
    return res.json() as Promise<T>;
  }

  getHealth(): Promise<HealthStatus> {
    return this.request<HealthStatus>("/api/health");
  }

  login(body: LoginRequest): Promise<LoginResponse> {
    return this.request<LoginResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    });
  }

  getMe(token: string): Promise<Person> {
    return this.request<Person>("/api/auth/me", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  updateMyProfile(body: UpdateMyProfileRequest, token: string): Promise<Person> {
    return this.request<Person>("/api/auth/me", {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
  }

  listPersons(token?: string): Promise<Person[]> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<Person[]>("/api/persons", { headers });
  }

  updatePersonAdmin(id: string, body: UpdatePersonAdminRequest, token: string): Promise<Person> {
    return this.request<Person>(`/api/persons/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
  }

  listCities(token?: string): Promise<City[]> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<City[]>("/api/cities", { headers });
  }

  createCity(body: CreateCityRequest, token?: string): Promise<City> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<City>("/api/cities", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
  }

  updateCity(id: string, body: UpdateCityRequest, token?: string): Promise<City> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<City>(`/api/cities/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers,
      body: JSON.stringify(body),
    });
  }

  listBuildings(cityId?: string, token?: string): Promise<Building[]> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const q = cityId ? `?cityId=${encodeURIComponent(cityId)}` : "";
    return this.request<Building[]>(`/api/buildings${q}`, { headers });
  }

  createBuilding(body: CreateBuildingRequest, token?: string): Promise<Building> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<Building>("/api/buildings", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
  }

  updateBuilding(id: string, body: UpdateBuildingRequest, token?: string): Promise<Building> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<Building>(`/api/buildings/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers,
      body: JSON.stringify(body),
    });
  }

  listParkings(buildingId?: string, token?: string): Promise<Parking[]> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const q = buildingId ? `?buildingId=${encodeURIComponent(buildingId)}` : "";
    return this.request<Parking[]>(`/api/parkings${q}`, { headers });
  }

  createParking(body: CreateParkingRequest, token?: string): Promise<Parking> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<Parking>("/api/parkings", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
  }

  updateParking(id: string, body: UpdateParkingRequest, token?: string): Promise<Parking> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<Parking>(`/api/parkings/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers,
      body: JSON.stringify(body),
    });
  }

  createManagerInvitation(
    parkingId: string,
    body: CreateManagerInvitationRequest,
    token?: string
  ): Promise<ManagerInvitation> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<ManagerInvitation>(
      `/api/parkings/${encodeURIComponent(parkingId)}/manager-invitations`,
      {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      }
    );
  }

  listManagerInvitations(parkingId: string, token?: string): Promise<ManagerInvitation[]> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<ManagerInvitation[]>(
      `/api/parkings/${encodeURIComponent(parkingId)}/manager-invitations`,
      { headers }
    );
  }

  register(body: RegisterRequest): Promise<LoginResponse> {
    return this.request<LoginResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    });
  }

  getInvitation(token: string, authToken?: string): Promise<InvitationDetails> {
    const headers: Record<string, string> = {};
    if (authToken) headers["Authorization"] = `Bearer ${authToken}`;
    return this.request<InvitationDetails>(`/api/invitations/${encodeURIComponent(token)}`, { headers });
  }

  respondToInvitation(
    tokenStr: string,
    body?: RespondInvitationRequest,
    authToken?: string
  ): Promise<RespondInvitationResponse> {
    const headers: Record<string, string> = {};
    if (authToken) headers["Authorization"] = `Bearer ${authToken}`;
    return this.request<RespondInvitationResponse>(
      `/api/invitations/${encodeURIComponent(tokenStr)}/respond`,
      {
        method: "POST",
        headers,
        body: JSON.stringify(body || {}),
      }
    );
  }

  createRiderInvitation(
    parkingId: string,
    body: CreateManagerInvitationRequest,
    token?: string
  ): Promise<ManagerInvitation> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<ManagerInvitation>(
      `/api/parkings/${encodeURIComponent(parkingId)}/rider-invitations`,
      {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      }
    );
  }

  listRiderInvitations(parkingId: string, token?: string): Promise<ManagerInvitation[]> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<ManagerInvitation[]>(
      `/api/parkings/${encodeURIComponent(parkingId)}/rider-invitations`,
      { headers }
    );
  }

  revokeRiderInvitation(
    parkingId: string,
    invitationId: string,
    token?: string
  ): Promise<ManagerInvitation> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<ManagerInvitation>(
      `/api/parkings/${encodeURIComponent(parkingId)}/rider-invitations/${encodeURIComponent(invitationId)}/revoke`,
      {
        method: "POST",
        headers,
      }
    );
  }

  listParkingRiderRequests(parkingId: string, token?: string): Promise<RiderRequest[]> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<RiderRequest[]>(
      `/api/me/parkings/${encodeURIComponent(parkingId)}/rider-requests`,
      { headers }
    );
  }

  approveParkingRiderRequest(
    parkingId: string,
    requestId: string,
    token?: string
  ): Promise<RiderRequest> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<RiderRequest>(
      `/api/me/parkings/${encodeURIComponent(parkingId)}/rider-requests/${encodeURIComponent(requestId)}/approve`,
      {
        method: "POST",
        headers,
      }
    );
  }

  rejectParkingRiderRequest(
    parkingId: string,
    requestId: string,
    token?: string
  ): Promise<RiderRequest> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<RiderRequest>(
      `/api/me/parkings/${encodeURIComponent(parkingId)}/rider-requests/${encodeURIComponent(requestId)}/reject`,
      {
        method: "POST",
        headers,
      }
    );
  }

  listParkingRiders(parkingId: string, token?: string): Promise<ParkingRider[]> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<ParkingRider[]>(
      `/api/me/parkings/${encodeURIComponent(parkingId)}/riders`,
      { headers }
    );
  }

  getMyManagerRequests(authToken?: string): Promise<ManagerRequest[]> {
    const headers: Record<string, string> = {};
    if (authToken) headers["Authorization"] = `Bearer ${authToken}`;
    return this.request<ManagerRequest[]>("/api/me/manager-requests", { headers });
  }

  listAdminManagerRequests(authToken?: string): Promise<ManagerRequest[]> {
    const headers: Record<string, string> = {};
    if (authToken) headers["Authorization"] = `Bearer ${authToken}`;
    return this.request<ManagerRequest[]>("/api/admin/manager-requests", { headers });
  }

  approveManagerRequest(id: string, authToken?: string): Promise<ManagerRequest> {
    const headers: Record<string, string> = {};
    if (authToken) headers["Authorization"] = `Bearer ${authToken}`;
    return this.request<ManagerRequest>(
      `/api/admin/manager-requests/${encodeURIComponent(id)}/approve`,
      {
        method: "POST",
        headers,
      }
    );
  }

  rejectManagerRequest(id: string, authToken?: string): Promise<ManagerRequest> {
    const headers: Record<string, string> = {};
    if (authToken) headers["Authorization"] = `Bearer ${authToken}`;
    return this.request<ManagerRequest>(
      `/api/admin/manager-requests/${encodeURIComponent(id)}/reject`,
      {
        method: "POST",
        headers,
      }
    );
  }

  listAdminInvitations(token?: string, status?: string): Promise<ManagerInvitation[]> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const q = status ? `?status=${encodeURIComponent(status)}` : "";
    return this.request<ManagerInvitation[]>(`/api/admin/invitations${q}`, { headers });
  }

  revokeAdminInvitation(id: string, token?: string): Promise<ManagerInvitation> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<ManagerInvitation>(
      `/api/admin/invitations/${encodeURIComponent(id)}/revoke`,
      {
        method: "POST",
        headers,
      }
    );
  }

  getMyManagedParkings(token?: string): Promise<Parking[]> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<Parking[]>("/api/me/parkings", { headers });
  }

  listParkingCycles(parkingId: string, token?: string): Promise<Cycle[]> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<Cycle[]>(`/api/parkings/${encodeURIComponent(parkingId)}/cycles`, { headers });
  }

  createCycle(parkingId: string, body: CreateCycleRequest, token?: string): Promise<Cycle> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<Cycle>(`/api/parkings/${encodeURIComponent(parkingId)}/cycles`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
  }

  updateCycle(id: string, body: UpdateCycleRequest, token?: string): Promise<Cycle> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<Cycle>(`/api/cycles/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers,
      body: JSON.stringify(body),
    });
  }

  lookupCycle(identifier: string, token?: string): Promise<Cycle> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<Cycle>(`/api/cycles/lookup/${encodeURIComponent(identifier)}`, { headers });
  }

  getMyActiveCheckout(token?: string): Promise<ActiveCheckoutResponse> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<ActiveCheckoutResponse>("/api/me/active-checkout", { headers });
  }

  getMyHomeParking(token?: string): Promise<HomeParkingResponse> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<HomeParkingResponse>("/api/me/home-parking", { headers });
  }

  checkoutCycle(cycleId: string, token?: string): Promise<CycleCheckout> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<CycleCheckout>(`/api/cycles/${encodeURIComponent(cycleId)}/checkout`, {
      method: "POST",
      headers,
    });
  }

  returnCheckout(checkoutId: string, body?: ReturnCycleRequest, token?: string): Promise<CycleCheckout> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<CycleCheckout>(`/api/checkouts/${encodeURIComponent(checkoutId)}/return`, {
      method: "POST",
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  createPasswordReset(personId: string, token: string): Promise<PasswordResetResponse> {
    return this.request<PasswordResetResponse>(`/api/persons/${encodeURIComponent(personId)}/password-reset`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  getPasswordResetTokenInfo(resetToken: string): Promise<PasswordResetTokenInfo> {
    return this.request<PasswordResetTokenInfo>(`/api/auth/reset-password/${encodeURIComponent(resetToken)}`);
  }

  executePasswordReset(body: ExecutePasswordResetRequest): Promise<ExecutePasswordResetResponse> {
    return this.request<ExecutePasswordResetResponse>("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(body),
    });
  }

  getMyMessages(token?: string, status?: string): Promise<SystemMessage[]> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const query = status ? `?status=${encodeURIComponent(status)}` : "";
    return this.request<SystemMessage[]>(`/api/me/messages${query}`, { headers });
  }

  markMessageRead(id: string, token?: string): Promise<SystemMessage> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<SystemMessage>(`/api/me/messages/${encodeURIComponent(id)}/read`, {
      method: "POST",
      headers,
    });
  }

  markAllMessagesRead(token?: string): Promise<MarkAllMessagesReadResponse> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<MarkAllMessagesReadResponse>("/api/me/messages/mark-all-read", {
      method: "POST",
      headers,
    });
  }

  sendAdminMessage(body: CreateAdminMessageRequest, token?: string): Promise<SystemMessage[]> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<SystemMessage[]>("/api/admin/messages", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
  }

  revokePersonRole(id: string, role: PersonRole, token?: string): Promise<Person> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<Person>(
      `/api/persons/${encodeURIComponent(id)}/roles/${encodeURIComponent(role)}/revoke`,
      {
        method: "POST",
        headers,
      }
    );
  }

  listCycleNotes(id: string, token?: string): Promise<CycleNote[]> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<CycleNote[]>(`/api/cycles/${encodeURIComponent(id)}/notes`, {
      method: "GET",
      headers,
    });
  }

  createCycleNote(id: string, body: CreateCycleNoteRequest, token?: string): Promise<CycleNote> {
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return this.request<CycleNote>(`/api/cycles/${encodeURIComponent(id)}/notes`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
  }
}
