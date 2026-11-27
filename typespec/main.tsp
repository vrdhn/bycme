import "@typespec/http";
import "@typespec/rest";
import "@typespec/openapi3";

using TypeSpec.Http;
using TypeSpec.Rest;

@service(#{
  title: "Bycme API",
})
@server("https://bycme-staging.bycme-backend.workers.dev", "Staging environment")
namespace Bycme;

model HealthStatus {
  status: string;
  timestamp: string;
  environment: string;
}

enum PersonRole {
  Admin,
  Manager,
  Rider,
}

enum Gender {
  Male: "Male",
  Female: "Female",
  Other: "Other",
  PreferNotToSay: "PreferNotToSay",
}

model EmergencyContact {
  name?: string;
  phone1?: string;
  phone2?: string;
}

model Person {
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

model UpdateMyProfileRequest {
  name?: string;
  dob?: string;
  gender?: Gender;
  mobile?: string;
  address?: string;
  emergencyContact?: EmergencyContact;
}

model UpdatePersonAdminRequest {
  name?: string;
  dob?: string;
  gender?: Gender;
  mobile?: string;
  comments?: string;
  address?: string;
  emergencyContact?: EmergencyContact;
}

model LoginRequest {
  email: string;
  password: string;
}

model LoginResponse {
  token: string;
  user: Person;
}

model PasswordResetResponse {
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

model PasswordResetTokenInfo {
  valid: boolean;
  personName: string;
  personEmail: string;
  expiresAt: string;
}

model ExecutePasswordResetRequest {
  token: string;
  password: string;
}

model ExecutePasswordResetResponse {
  success: boolean;
  message: string;
}

model City {
  id: string;
  name: string;
  state: string;
  createdAt: string;
}

model CreateCityRequest {
  name: string;
  state: string;
}

model UpdateCityRequest {
  name?: string;
  state?: string;
}

enum BuildingType {
  Private,
  Public,
}

model Building {
  id: string;
  cityId: string;
  name: string;
  buildingType: BuildingType;
  createdAt: string;
  cityName?: string;
}

model CreateBuildingRequest {
  cityId: string;
  name: string;
  buildingType: BuildingType;
}

model UpdateBuildingRequest {
  cityId?: string;
  name?: string;
  buildingType?: BuildingType;
}

model Parking {
  id: string;
  buildingId: string;
  name: string;
  capacity: int32;
  createdAt: string;
  buildingName?: string;
  cityName?: string;
  buildingType?: BuildingType;
}

model CreateParkingRequest {
  buildingId: string;
  name: string;
  capacity: int32;
}

model UpdateParkingRequest {
  buildingId?: string;
  name?: string;
  capacity?: int32;
}

enum InvitationStatus {
  active,
  used,
  revoked,
}

model CreateManagerInvitationRequest {
  durationHours?: int32;
  isPreapproved?: boolean;
}

model ManagerInvitation {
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

model RegisterRequest {
  name: string;
  email: string;
  password: string;
}

model InvitationDetails {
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

enum ManagerRequestStatus {
  pending: "pending",
  approved: "approved",
  rejected: "rejected",
}

model ManagerRequest {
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

model RiderRequest {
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

model ParkingManager {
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

model ParkingRider {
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

model RespondInvitationRequest {
  confirmSwitch?: boolean;
}

model RespondInvitationResponse {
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

enum CycleStatus {
  Working: "Working",
  Puncture: "Puncture",
  Broken: "Broken",
}

enum FrameType {
  StepThrough: "Step-Through",
  StepOver: "Step-Over",
}

enum FrameSize {
  S: "S",
  M: "M",
  L: "L",
  Kids: "Kids",
}

enum GearType {
  SingleSpeed: "Single-Speed",
  Geared: "Geared",
}

model CycleNote {
  id: string;
  cycleId: string;
  authorId?: string;
  authorName?: string;
  category: string;
  note: string;
  createdAt: string;
}

model CreateCycleNoteRequest {
  note: string;
  category?: string;
}

model Cycle {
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

enum CheckoutStatus {
  Active: "active",
  Returned: "returned",
}

model CycleCheckout {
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

model ReturnCycleRequest {
  condition?: CycleStatus;
  notes?: string;
}

model ActiveCheckoutResponse {
  activeCheckout?: CycleCheckout;
}

model HomeParkingResponse {
  parking: Parking;
  cycles: Cycle[];
  activeCheckout?: CycleCheckout;
}

model SystemMessage {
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

model CreateAdminMessageRequest {
  recipientId?: string;
  title: string;
  body: string;
  category?: string;
}

model MarkAllMessagesReadResponse {
  success: boolean;
  markedCount: int32;
}

model CreateCycleRequest {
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

model UpdateCycleRequest {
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

@route("/api")
namespace Endpoints {
  @get
  @route("/health")
  op getHealth(): HealthStatus;

  @post
  @route("/auth/login")
  op login(@body body: LoginRequest): LoginResponse;

  @post
  @route("/auth/register")
  op register(@body body: RegisterRequest): LoginResponse;

  @get
  @route("/auth/me")
  op getMe(@header authorization?: string): Person;

  @put
  @route("/auth/me")
  op updateMyProfile(@body body: UpdateMyProfileRequest, @header authorization?: string): Person;

  @get
  @route("/persons")
  op listPersons(@header authorization?: string): Person[];

  @put
  @route("/persons/{id}")
  op updatePersonAdmin(@path id: string, @body body: UpdatePersonAdminRequest, @header authorization?: string): Person;

  @get
  @route("/cities")
  op listCities(@header authorization?: string): City[];

  @post
  @route("/cities")
  op createCity(@body body: CreateCityRequest, @header authorization?: string): City;

  @put
  @route("/cities/{id}")
  op updateCity(@path id: string, @body body: UpdateCityRequest, @header authorization?: string): City;

  @get
  @route("/buildings")
  op listBuildings(@header authorization?: string, @query cityId?: string): Building[];

  @post
  @route("/buildings")
  op createBuilding(@body body: CreateBuildingRequest, @header authorization?: string): Building;

  @put
  @route("/buildings/{id}")
  op updateBuilding(@path id: string, @body body: UpdateBuildingRequest, @header authorization?: string): Building;

  @get
  @route("/parkings")
  op listParkings(@header authorization?: string, @query buildingId?: string): Parking[];

  @post
  @route("/parkings")
  op createParking(@body body: CreateParkingRequest, @header authorization?: string): Parking;

  @put
  @route("/parkings/{id}")
  op updateParking(@path id: string, @body body: UpdateParkingRequest, @header authorization?: string): Parking;

  @post
  @route("/parkings/{id}/manager-invitations")
  op createManagerInvitation(
    @path id: string,
    @body body: CreateManagerInvitationRequest,
    @header authorization?: string
  ): ManagerInvitation;

  @get
  @route("/parkings/{id}/manager-invitations")
  op listManagerInvitations(
    @path id: string,
    @header authorization?: string
  ): ManagerInvitation[];

  @get
  @route("/invitations/{token}")
  op getInvitation(@path token: string, @header authorization?: string): InvitationDetails;

  @post
  @route("/invitations/{token}/respond")
  op respondToInvitation(
    @path token: string,
    @body body?: RespondInvitationRequest,
    @header authorization?: string
  ): RespondInvitationResponse;

  @post
  @route("/parkings/{id}/rider-invitations")
  op createRiderInvitation(
    @path id: string,
    @body body: CreateManagerInvitationRequest,
    @header authorization?: string
  ): ManagerInvitation;

  @get
  @route("/parkings/{id}/rider-invitations")
  op listRiderInvitations(
    @path id: string,
    @header authorization?: string
  ): ManagerInvitation[];

  @post
  @route("/parkings/{id}/rider-invitations/{invitationId}/revoke")
  op revokeRiderInvitation(
    @path id: string,
    @path invitationId: string,
    @header authorization?: string
  ): ManagerInvitation;

  @get
  @route("/me/parkings/{id}/rider-requests")
  op listParkingRiderRequests(
    @path id: string,
    @header authorization?: string
  ): RiderRequest[];

  @post
  @route("/me/parkings/{id}/rider-requests/{requestId}/approve")
  op approveParkingRiderRequest(
    @path id: string,
    @path requestId: string,
    @header authorization?: string
  ): RiderRequest;

  @post
  @route("/me/parkings/{id}/rider-requests/{requestId}/reject")
  op rejectParkingRiderRequest(
    @path id: string,
    @path requestId: string,
    @header authorization?: string
  ): RiderRequest;

  @get
  @route("/me/parkings/{id}/riders")
  op listParkingRiders(
    @path id: string,
    @header authorization?: string
  ): ParkingRider[];

  @get
  @route("/me/manager-requests")
  op getMyManagerRequests(@header authorization?: string): ManagerRequest[];

  @get
  @route("/admin/manager-requests")
  op listAdminManagerRequests(@header authorization?: string): ManagerRequest[];

  @post
  @route("/admin/manager-requests/{id}/approve")
  op approveManagerRequest(
    @path id: string,
    @header authorization?: string
  ): ManagerRequest;

  @post
  @route("/admin/manager-requests/{id}/reject")
  op rejectManagerRequest(
    @path id: string,
    @header authorization?: string
  ): ManagerRequest;

  @get
  @route("/admin/invitations")
  op listAdminInvitations(
    @header authorization?: string,
    @query status?: string
  ): ManagerInvitation[];

  @post
  @route("/admin/invitations/{id}/revoke")
  op revokeAdminInvitation(
    @path id: string,
    @header authorization?: string
  ): ManagerInvitation;

  @get
  @route("/me/parkings")
  op getMyManagedParkings(@header authorization?: string): Parking[];

  @get
  @route("/parkings/{id}/cycles")
  op listParkingCycles(
    @path id: string,
    @header authorization?: string
  ): Cycle[];

  @post
  @route("/parkings/{id}/cycles")
  op createCycle(
    @path id: string,
    @body body: CreateCycleRequest,
    @header authorization?: string
  ): Cycle;

  @put
  @route("/cycles/{id}")
  op updateCycle(
    @path id: string,
    @body body: UpdateCycleRequest,
    @header authorization?: string
  ): Cycle;

  @get
  @route("/cycles/lookup/{identifier}")
  op lookupCycle(
    @path identifier: string,
    @header authorization?: string
  ): Cycle;

  @get
  @route("/me/active-checkout")
  op getMyActiveCheckout(@header authorization?: string): ActiveCheckoutResponse;

  @get
  @route("/me/home-parking")
  op getMyHomeParking(@header authorization?: string): HomeParkingResponse;

  @post
  @route("/cycles/{id}/checkout")
  op checkoutCycle(
    @path id: string,
    @header authorization?: string
  ): CycleCheckout;

  @post
  @route("/checkouts/{id}/return")
  op returnCheckout(
    @path id: string,
    @body body?: ReturnCycleRequest,
    @header authorization?: string
  ): CycleCheckout;

  @post
  @route("/persons/{id}/password-reset")
  op createPasswordReset(
    @path id: string,
    @header authorization?: string
  ): PasswordResetResponse;

  @get
  @route("/auth/reset-password/{token}")
  op getPasswordResetTokenInfo(
    @path token: string
  ): PasswordResetTokenInfo;

  @post
  @route("/auth/reset-password")
  op executePasswordReset(
    @body body: ExecutePasswordResetRequest
  ): ExecutePasswordResetResponse;

  @get
  @route("/me/messages")
  op getMyMessages(
    @header authorization?: string,
    @query status?: string
  ): SystemMessage[];

  @post
  @route("/me/messages/{id}/read")
  op markMessageRead(
    @path id: string,
    @header authorization?: string
  ): SystemMessage;

  @post
  @route("/me/messages/mark-all-read")
  op markAllMessagesRead(
    @header authorization?: string
  ): MarkAllMessagesReadResponse;

  @post
  @route("/admin/messages")
  op sendAdminMessage(
    @body body: CreateAdminMessageRequest,
    @header authorization?: string
  ): SystemMessage[];

  @post
  @route("/persons/{id}/roles/{role}/revoke")
  op revokePersonRole(
    @path id: string,
    @path role: PersonRole,
    @header authorization?: string
  ): Person;

  @get
  @route("/cycles/{id}/notes")
  op listCycleNotes(
    @path id: string,
    @header authorization?: string
  ): CycleNote[];

  @post
  @route("/cycles/{id}/notes")
  op createCycleNote(
    @path id: string,
    @body body: CreateCycleNoteRequest,
    @header authorization?: string
  ): CycleNote;
}
