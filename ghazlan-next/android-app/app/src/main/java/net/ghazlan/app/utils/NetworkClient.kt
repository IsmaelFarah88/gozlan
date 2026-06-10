package net.ghazlan.app.utils

import android.content.Context
import net.ghazlan.app.api.ApiService
import okhttp3.Interceptor
import okhttp3.OkHttpClient
import okhttp3.Response
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import java.security.cert.X509Certificate
import java.util.concurrent.TimeUnit
import javax.net.ssl.SSLContext
import javax.net.ssl.TrustManager
import javax.net.ssl.X509TrustManager

class CookieInterceptor(private val sessionManager: SessionManager) : Interceptor {
    override fun intercept(chain: Interceptor.Chain): Response {
        val originalRequest = chain.request()
        val builder = originalRequest.newBuilder()
        
        sessionManager.token?.let {
            builder.addHeader("Cookie", "token=$it")
        }
        
        val response = chain.proceed(builder.build())
        
        val cookies = response.headers("Set-Cookie")
        for (cookie in cookies) {
            if (cookie.startsWith("token=")) {
                val tokenValue = cookie.substringAfter("token=").substringBefore(";")
                sessionManager.token = tokenValue
            }
        }
        
        return response
    }
}

object NetworkClient {
    private var retrofit: Retrofit? = null
    private var apiService: ApiService? = null
    private var lastBaseUrl: String? = null

    fun getApiService(context: Context): ApiService {
        val sessionManager = SessionManager(context)
        val currentUrl = sessionManager.baseUrl ?: "http://localhost"

        if (apiService != null && lastBaseUrl == currentUrl) {
            return apiService!!
        }

        // Trust all certs for local IP addresses (HTTP/HTTPS bypassing SSL checks)
        val trustAllCerts = arrayOf<TrustManager>(object : X509TrustManager {
            override fun checkClientTrusted(chain: Array<out X509Certificate>?, authType: String?) {}
            override fun checkServerTrusted(chain: Array<out X509Certificate>?, authType: String?) {}
            override fun getAcceptedIssuers(): Array<X509Certificate> = arrayOf()
        })

        val sslContext = SSLContext.getInstance("SSL")
        sslContext.init(null, trustAllCerts, java.security.SecureRandom())

        val logging = HttpLoggingInterceptor().apply {
            level = HttpLoggingInterceptor.Level.BODY
        }

        val okHttpClient = OkHttpClient.Builder()
            .sslSocketFactory(sslContext.socketFactory, trustAllCerts[0] as X509TrustManager)
            .hostnameVerifier { _, _ -> true } // allow IP connections without hostname mismatch
            .addInterceptor(CookieInterceptor(sessionManager))
            .addInterceptor(logging)
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(15, TimeUnit.SECONDS)
            .build()

        retrofit = Retrofit.Builder()
            .baseUrl(if (currentUrl.endsWith("/")) currentUrl else "$currentUrl/")
            .client(okHttpClient)
            .addConverterFactory(GsonConverterFactory.create())
            .build()

        apiService = retrofit!!.create(ApiService::class.java)
        lastBaseUrl = currentUrl

        return apiService!!
    }

    fun clearClient() {
        retrofit = null
        apiService = null
        lastBaseUrl = null
    }
}
