package net.ghazlan.app.utils

import android.content.Context
import android.content.SharedPreferences

class SessionManager(context: Context) {
    private val prefs: SharedPreferences = context.getSharedPreferences("ghazlan_prefs", Context.MODE_PRIVATE)

    companion object {
        private const val KEY_BASE_URL = "base_url"
        private const val KEY_TOKEN = "session_token"
        private const val KEY_USER_ROLE = "user_role"
        private const val KEY_USER_NAME = "user_name"
        private const val KEY_USER_FULL_NAME = "user_full_name"
        private const val KEY_USER_BALANCE = "user_balance"
        private const val KEY_CACHED_SUBSCRIBER_ME = "cached_subscriber_me"
        private const val KEY_CACHED_AGENT_PROFILE = "cached_agent_profile"
        private const val KEY_CACHED_PAYMENT_REQUESTS = "cached_payment_requests"
        private const val KEY_BROADCAST_ACTIVE = "broadcast_active"
        private const val KEY_BROADCAST_TITLE = "broadcast_title"
        private const val KEY_BROADCAST_MESSAGE = "broadcast_message"
        private const val KEY_BROADCAST_TARGET = "broadcast_target"
        private const val KEY_DISMISSED_BROADCAST = "dismissed_broadcast"
        private const val KEY_FCM_TOKEN = "fcm_token"
    }

    var baseUrl: String?
        get() = "https://ghzlan.net"
        set(value) {
            // Hardcoded permanently to https://ghzlan.net
        }

    var token: String?
        get() = prefs.getString(KEY_TOKEN, null)
        set(value) = prefs.edit().putString(KEY_TOKEN, value).apply()

    var userRole: String?
        get() = prefs.getString(KEY_USER_ROLE, null)
        set(value) = prefs.edit().putString(KEY_USER_ROLE, value).apply()

    var username: String?
        get() = prefs.getString(KEY_USER_NAME, null)
        set(value) = prefs.edit().putString(KEY_USER_NAME, value).apply()

    var userFullName: String?
        get() = prefs.getString(KEY_USER_FULL_NAME, null)
        set(value) = prefs.edit().putString(KEY_USER_FULL_NAME, value).apply()

    var walletBalance: Float
        get() = prefs.getFloat(KEY_USER_BALANCE, 0f)
        set(value) = prefs.edit().putFloat(KEY_USER_BALANCE, value).apply()

    fun isLoggedIn(): Boolean {
        return token != null && userRole != null
    }

    fun logout() {
        prefs.edit().apply {
            remove(KEY_TOKEN)
            remove(KEY_USER_ROLE)
            remove(KEY_USER_NAME)
            remove(KEY_USER_FULL_NAME)
            remove(KEY_USER_BALANCE)
            remove(KEY_CACHED_SUBSCRIBER_ME)
            remove(KEY_CACHED_AGENT_PROFILE)
            remove(KEY_CACHED_PAYMENT_REQUESTS)
            remove(KEY_BROADCAST_ACTIVE)
            remove(KEY_BROADCAST_TITLE)
            remove(KEY_BROADCAST_MESSAGE)
            remove(KEY_BROADCAST_TARGET)
            remove(KEY_DISMISSED_BROADCAST)
        }.apply()
    }

    var cachedSubscriberMe: String?
        get() = prefs.getString(KEY_CACHED_SUBSCRIBER_ME, null)
        set(value) = prefs.edit().putString(KEY_CACHED_SUBSCRIBER_ME, value).apply()

    var cachedAgentProfile: String?
        get() = prefs.getString(KEY_CACHED_AGENT_PROFILE, null)
        set(value) = prefs.edit().putString(KEY_CACHED_AGENT_PROFILE, value).apply()

    var cachedPaymentRequests: String?
        get() = prefs.getString(KEY_CACHED_PAYMENT_REQUESTS, null)
        set(value) = prefs.edit().putString(KEY_CACHED_PAYMENT_REQUESTS, value).apply()

    var broadcastActive: Int
        get() = prefs.getInt(KEY_BROADCAST_ACTIVE, 0)
        set(value) = prefs.edit().putInt(KEY_BROADCAST_ACTIVE, value).apply()

    var broadcastTitle: String?
        get() = prefs.getString(KEY_BROADCAST_TITLE, null)
        set(value) = prefs.edit().putString(KEY_BROADCAST_TITLE, value).apply()

    var broadcastMessage: String?
        get() = prefs.getString(KEY_BROADCAST_MESSAGE, null)
        set(value) = prefs.edit().putString(KEY_BROADCAST_MESSAGE, value).apply()

    var broadcastTarget: String?
        get() = prefs.getString(KEY_BROADCAST_TARGET, null)
        set(value) = prefs.edit().putString(KEY_BROADCAST_TARGET, value).apply()

    var dismissedBroadcast: String?
        get() = prefs.getString(KEY_DISMISSED_BROADCAST, null)
        set(value) = prefs.edit().putString(KEY_DISMISSED_BROADCAST, value).apply()

    var fcmToken: String?
        get() = prefs.getString(KEY_FCM_TOKEN, null)
        set(value) = prefs.edit().putString(KEY_FCM_TOKEN, value).apply()
}
