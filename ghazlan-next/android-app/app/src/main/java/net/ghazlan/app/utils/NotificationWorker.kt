package net.ghazlan.app.utils

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import net.ghazlan.app.MainActivity

class NotificationWorker(
    private val context: Context,
    workerParams: WorkerParameters
) : CoroutineWorker(context, workerParams) {

    companion object {
        private const val PREFS_NAME = "ghazlan_notification_prefs"
        private const val KEY_LAST_NOTIFIED_ID = "last_notified_id"
        private const val CHANNEL_ID = "ghazlan_notifications"
        private const val CHANNEL_NAME = "شبكة غزلان نت - الإشعارات"
    }

    override suspend fun doWork(): Result {
        val sessionManager = SessionManager(context)
        if (!sessionManager.isLoggedIn()) {
            return Result.success()
        }

        try {
            val api = NetworkClient.getApiService(context)
            val response = api.getNotifications(unreadOnly = true)
            
            if (response.isSuccessful && response.body() != null) {
                val notifications = response.body()!!.notifications
                if (notifications.isNotEmpty()) {
                    val sharedPrefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                    var lastNotifiedId = sharedPrefs.getInt(KEY_LAST_NOTIFIED_ID, 0)
                    var maxId = lastNotifiedId

                    createNotificationChannel()

                    for (notification in notifications) {
                        if (notification.id > lastNotifiedId) {
                            showSystemNotification(notification.id, notification.title, notification.message)
                            if (notification.id > maxId) {
                                maxId = notification.id
                            }
                        }
                    }

                    if (maxId > lastNotifiedId) {
                        sharedPrefs.edit().putInt(KEY_LAST_NOTIFIED_ID, maxId).apply()
                    }
                }
            }
        } catch (e: Exception) {
            e.printStackTrace()
            // We return success instead of retry so that transient errors don't trigger immediate retries,
            // the system will run it again on the next periodic interval.
            return Result.success()
        }

        return Result.success()
    }

    private fun showSystemNotification(id: Int, title: String, message: String) {
        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
        }
        
        val pendingIntent = PendingIntent.getActivity(
            context,
            id,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_IMMUTABLE else 0
        )

        val builder = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle(title)
            .setContentText(message)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setContentIntent(pendingIntent)
            .setAutoCancel(true)

        try {
            with(NotificationManagerCompat.from(context)) {
                notify(id, builder.build())
            }
        } catch (e: SecurityException) {
            e.printStackTrace()
        }
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val descriptionText = "إشعارات الفواتير والدردشة لشبكة غزلان"
            val importance = NotificationManager.IMPORTANCE_HIGH
            val channel = NotificationChannel(CHANNEL_ID, CHANNEL_NAME, importance).apply {
                description = descriptionText
            }
            val notificationManager: NotificationManager =
                context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            notificationManager.createNotificationChannel(channel)
        }
    }
}
