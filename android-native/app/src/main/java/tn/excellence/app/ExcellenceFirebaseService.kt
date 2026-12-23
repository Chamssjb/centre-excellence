package tn.excellence.app

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.RingtoneManager
import android.os.Build
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage

class ExcellenceFirebaseService : FirebaseMessagingService() {

    override fun onMessageReceived(msg: RemoteMessage) {
        val data = msg.data
        val type = data["type"] ?: "notification"

        if (type == "incoming_call") {
            val callId = data["call_id"] ?: return
            val callerName = data["caller_name"] ?: "Centre l'Excellence"
            showIncomingCall(callId, callerName)
            return
        }

        // Standard message / notification (arrives even when phone is locked & app closed!)
        val title = data["title"] ?: msg.notification?.title ?: "Centre l'Excellence"
        val body = data["body"] ?: msg.notification?.body ?: "Nouveau message"
        showStandardNotification(title, body)
    }

    private fun showIncomingCall(callId: String, callerName: String) {
        try {
            val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
            @Suppress("DEPRECATION")
            val wl = pm.newWakeLock(
                PowerManager.FULL_WAKE_LOCK or PowerManager.ACQUIRE_CAUSES_WAKEUP or PowerManager.ON_AFTER_RELEASE,
                "excellence:incoming_call"
            )
            wl.acquire(15_000)
        } catch (_: Throwable) {}

        val fullIntent = Intent(this, IncomingCallActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
            putExtra("call_id", callId)
            putExtra("caller_name", callerName)
        }
        val fullPending = PendingIntent.getActivity(
            this, 9001, fullIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val channelId = "ce_incoming_calls_v1"
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val ch = NotificationChannel(channelId, "Appels vocaux entrants", NotificationManager.IMPORTANCE_HIGH).apply {
                description = "Sonnerie plein écran pour les appels Centre l'Excellence"
                lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC
            }
            nm.createNotificationChannel(ch)
        }

        val notif = NotificationCompat.Builder(this, channelId)
            .setSmallIcon(android.R.drawable.sym_call_incoming)
            .setContentTitle("Appel vocal — $callerName")
            .setContentText("Appuyez pour répondre")
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setOngoing(true)
            .setAutoCancel(true)
            .setFullScreenIntent(fullPending, true)
            .build()

        nm.notify(9001, notif)
    }

    private fun showStandardNotification(title: String, body: String) {
        val openIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pi = PendingIntent.getActivity(
            this, (System.currentTimeMillis() % 100000).toInt(), openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val channelId = "ce_messages_v1"
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val ch = NotificationChannel(channelId, "Messages & Alertes", NotificationManager.IMPORTANCE_HIGH).apply {
                description = "Messages chat, absences, inscriptions et alertes Centre l'Excellence"
                enableVibration(true)
                lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC
            }
            nm.createNotificationChannel(ch)
        }
        val sound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
        val notif = NotificationCompat.Builder(this, channelId)
            .setSmallIcon(android.R.drawable.ic_dialog_email)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setSound(sound)
            .setVibrate(longArrayOf(0, 250, 150, 250))
            .setAutoCancel(true)
            .setContentIntent(pi)
            .build()
        nm.notify((System.currentTimeMillis() % 100000).toInt(), notif)
    }
}
