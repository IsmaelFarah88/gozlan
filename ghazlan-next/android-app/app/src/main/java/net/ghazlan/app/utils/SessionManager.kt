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
    }

    var baseUrl: String?
        get() = prefs.getString(KEY_BASE_URL, null)
        set(value) {
            val url = value?.let {
                var cleaned = it.trim()
                if (!cleaned.startsWith("http://") && !cleaned.startsWith("https://")) {
                    cleaned = "http://$cleaned"
                }
                if (cleaned.endsWith("/")) {
                    cleaned = cleaned.substring(0, cleaned.length - 1)
                }
                cleaned
            }
            prefs.edit().putString(KEY_BASE_URL, url).apply()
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
        }.apply()
    }
}
