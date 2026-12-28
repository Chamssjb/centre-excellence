package tn.excellence.app

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import androidx.core.app.NotificationCompat

object NotificationChannels {
    const val GENERAL_CHANNEL_ID = "ce_general_v1"
    const val CALL_CHANNEL_ID = "ce_incoming_calls_v1"

    fun ensureAll(context: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

        val generalSound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
        val generalAudioAttrs = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
        val generalChannel = NotificationChannel(
            GENERAL_CHANNEL_ID,
            "Messages & Alertes",
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = "Messages chat, absences, inscriptions et alertes Centre l'Excellence"
            enableVibration(true)
            vibrationPattern = longArrayOf(0, 250, 150, 250)
            lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC
            setSound(generalSound, generalAudioAttrs)
        }

        val callSound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
        val callAudioAttrs = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
        val callChannel = NotificationChannel(
            CALL_CHANNEL_ID,
            "Appels vocaux entrants",
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = "Sonnerie plein écran pour les appels Centre l'Excellence"
            enableVibration(true)
            lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC
            setSound(callSound, callAudioAttrs)
        }

        nm.createNotificationChannel(generalChannel)
        nm.createNotificationChannel(callChannel)
    }
}
