package net.ghazlan.app.api

import retrofit2.Response
import retrofit2.http.*
import okhttp3.MultipartBody
import okhttp3.RequestBody
import com.google.gson.annotations.SerializedName

// Request Models
data class LoginRequest(val username: String, val password: String)
data class PaymentRequestPayload(val subscriber_name: String, val amount: Double)
data class OfflinePaymentPayload(val amount: Double, val notes: String)
data class SubAgentPayload(val username: String, val password: String, val full_name: String, val phone: String)
data class TransferPayload(val sub_agent_id: Int, val amount: Double)
data class SendMessagePayload(val conversation_id: Int, val message: String, val file_url: String? = null)

// Response Models
data class User(
    val id: Int,
    val username: String,
    val full_name: String,
    val role: String,
    val phone: String?,
    val wallet_balance: Float
)

data class LoginResponse(val user: User)
data class MeResponse(val user: User)

data class Subscriber(
    val id: Int,
    val username: String,
    val fullname: String?,
    val phone: String?,
    val national_id: String?,
    val expiry_date: String?,
    val plan_name: String?,
    val price: Float?,
    val status: String?,
    val connection_type: String?,
    val remaining_debt: Float?,
    val wallet_balance: Float?,
    val total_bytes_in: Long?,
    val total_bytes_out: Long?,
    val password: String?,
    val plan_id: Int?,
    val mikrotik_server_id: Int?,
    val is_run_net: Int?,
    val notes: String?
)

data class Bill(
    val id: Int,
    val subscriber_id: Int,
    val amount: Float,
    val amount_paid: Float,
    val status: String,
    val due_date: String?,
    val paid_at: String?,
    val created_at: String
)

data class SubscriberMeResponse(
    val subscriber: Subscriber,
    val bills: List<Bill>
)

data class SuccessResponse(val success: Boolean, val message: String?, val error: String?)

data class PaymentRequest(
    val id: Int,
    val subscriber_name: String,
    val amount: Float,
    val status: String,
    val created_at: String
)

data class PaymentRequestsResponse(val requests: List<PaymentRequest>)

data class SubAgent(
    val id: Int,
    val username: String,
    val full_name: String,
    val phone: String?,
    val wallet_balance: Float,
    val is_active: Int
)

data class SubAgentsResponse(val subAgents: List<SubAgent>)

data class Conversation(
    val id: Int,
    val other_user_name: String?,
    val last_message: String?,
    val updated_at: String
)

data class Message(
    val id: Int,
    val sender_id: Int,
    val message: String,
    @SerializedName("file_url") val attachment_url: String?,
    val created_at: String
)

data class MessagesResponse(val messages: List<Message>)
data class SubscribersSearchResponse(val subscribers: List<Subscriber>)
data class ConversationsResponse(val conversations: List<Conversation>)

data class NotificationItem(
    val id: Int,
    val user_id: Int,
    val type: String,
    val title: String,
    val message: String,
    val is_read: Boolean,
    val link: String?,
    val created_at: String
)

data class NotificationsResponse(val notifications: List<NotificationItem>)

data class AppConfig(
    val app_update_url: String?,
    val app_force_update: Int?,
    val app_min_version: Int?,
    val app_maintenance_mode: Int?,
    val app_maintenance_message: String?,
    val broadcast_title: String?,
    val broadcast_message: String?,
    val broadcast_active: Int?,
    val broadcast_target: String?
)

data class AppConfigResponse(val config: AppConfig)

data class FinancialSummaryResponse(
    val total_agents_balance: Float,
    val total_subscribers_debt: Float,
    val sales_today: Float,
    val sales_month: Float,
    val pending_payment_requests: Int,
    val pending_offline_payments: Int,
    val total_subscribers: Int,
    val active_subscribers: Int
)

data class CreateSubscriberPayload(
    val username: String,
    val fullname: String,
    val phone: String,
    val national_id: String,
    val birth_date: String?,
    val plan_id: Int,
    val connection_type: String,
    val mikrotik_server_id: Int,
    val is_run_net: Int
)

data class UploadResponse(
    val success: Boolean,
    val url: String?,
    val error: String?
)

data class ServerResourcesResponse(
    val cpu: Int,
    val memory: Int,
    val uptime: String
)

data class UpdateSubscriberPayload(
    val id: Int,
    val fullname: String?,
    val phone: String?,
    val national_id: String?,
    val expiry_date: String?,
    val plan_id: Int?,
    val connection_type: String?,
    val status: String?,
    val password: String?,
    val notes: String?,
    val is_run_net: Int?
)

data class DisconnectPayload(
    val server_id: Int,
    val username: String,
    val connection_type: String
)

data class MikroTikServer(
    val id: Int,
    val name: String,
    val host: String,
    val port: Int,
    val type: String,
    val is_active: Int
)

data class ServersResponse(
    val servers: List<MikroTikServer>
)

data class Plan(
    val id: Int,
    val name: String,
    val price: Float,
    val speed_limit: String?,
    val mikrotik_profile: String,
    val is_active: Int
)

data class PlansResponse(
    val plans: List<Plan>
)

data class OnlineUser(
    val name: String,
    val address: String,
    val uptime: String,
    val bytes_in: Long,
    val bytes_out: Long,
    val id: String? = null,
    val server_id: Int? = null,
    val connection_type: String? = null
)

data class OnlineUsersResponse(
    val online_users: List<OnlineUser>,
    val count: Int
)

interface ApiService {
    @POST("/api/auth/login")
    suspend fun login(@Body request: LoginRequest): Response<LoginResponse>

    @GET("/api/auth/me")
    suspend fun getMe(): Response<MeResponse>

    @GET("/api/subscriber/me")
    suspend fun getSubscriberMe(): Response<SubscriberMeResponse>

    @POST("/api/subscriber/renew")
    suspend fun renewSubscription(): Response<SuccessResponse>

    @POST("/api/payment-requests")
    suspend fun createPaymentRequest(@Body payload: PaymentRequestPayload): Response<SuccessResponse>

    @GET("/api/payment-requests")
    suspend fun getPaymentRequests(): Response<PaymentRequestsResponse>

    @GET("/api/agent/sub-agents")
    suspend fun getSubAgents(): Response<SubAgentsResponse>

    @POST("/api/agent/sub-agents")
    suspend fun createSubAgent(@Body payload: SubAgentPayload): Response<SuccessResponse>

    @POST("/api/agent/transfer-balance")
    suspend fun transferBalance(@Body payload: TransferPayload): Response<SuccessResponse>

    @GET("/api/subscribers")
    suspend fun searchSubscribers(@Query("search") search: String): Response<SubscribersSearchResponse>

    @GET("/api/conversations")
    suspend fun getConversations(): Response<ConversationsResponse>

    @GET("/api/messages")
    suspend fun getMessages(@Query("conversation_id") conversationId: Int): Response<MessagesResponse>

    @POST("/api/messages")
    suspend fun sendMessage(@Body payload: SendMessagePayload): Response<SuccessResponse>

    @GET("/api/notifications")
    suspend fun getNotifications(@Query("unread") unreadOnly: Boolean): Response<NotificationsResponse>

    @POST("/api/notifications/read")
    suspend fun markNotificationsRead(@Body payload: Map<String, Int?>): Response<SuccessResponse>

    @Multipart
    @POST("/api/subscriber/offline-payment")
    suspend fun submitOfflinePayment(
        @Part("amount") amount: RequestBody,
        @Part("notes") notes: RequestBody,
        @Part receipt: MultipartBody.Part?
    ): Response<SuccessResponse>

    @GET("/api/admin/financial-summary")
    suspend fun getFinancialSummary(): Response<FinancialSummaryResponse>

    @POST("/api/subscribers")
    suspend fun createSubscriber(@Body payload: CreateSubscriberPayload): Response<SuccessResponse>

    @Multipart
    @POST("/api/upload")
    suspend fun uploadFile(
        @Part("type") type: RequestBody,
        @Part file: MultipartBody.Part
    ): Response<UploadResponse>

    @POST("/api/payment-requests/{id}/approve")
    suspend fun approvePaymentRequest(@Path("id") id: Int): Response<SuccessResponse>

    @POST("/api/payment-requests/{id}/reject")
    suspend fun rejectPaymentRequest(@Path("id") id: Int): Response<SuccessResponse>

    @POST("/api/mikrotik/backup")
    suspend fun triggerMikroTikBackup(@Body payload: Map<String, Int>): Response<SuccessResponse>

    @POST("/api/mikrotik/disconnect")
    suspend fun disconnectActiveUser(@Body payload: DisconnectPayload): Response<SuccessResponse>

    @GET("/api/mikrotik/servers")
    suspend fun getMikroTikServers(): Response<ServersResponse>

    @GET("/api/plans")
    suspend fun getPlans(): Response<PlansResponse>

    @GET("/api/mikrotik/online")
    suspend fun getOnlineUsers(): Response<OnlineUsersResponse>

    @GET("/api/mikrotik/resources")
    suspend fun getServerResources(@Query("server_id") serverId: Int): Response<ServerResourcesResponse>

    @PUT("/api/subscribers")
    suspend fun updateSubscriber(@Body payload: UpdateSubscriberPayload): Response<SuccessResponse>

    @GET("/api/app/config")
    suspend fun getAppConfig(): Response<AppConfigResponse>

    @POST("/api/auth/register-token")
    suspend fun registerDeviceToken(@Body payload: Map<String, String>): Response<SuccessResponse>

    @POST("/api/auth/unregister-token")
    suspend fun unregisterDeviceToken(@Body payload: Map<String, String>): Response<SuccessResponse>

    @DELETE("/api/conversations")
    suspend fun deleteConversation(@Query("id") id: Int): Response<SuccessResponse>
}
