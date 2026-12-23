package tn.excellence.app

import android.app.KeyguardManager
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.media.AudioAttributes
import android.media.Ringtone
import android.media.RingtoneManager
import android.os.*
import android.view.Gravity
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

class IncomingCallActivity : AppCompatActivity() {

    private var ringtone: Ringtone? = null
    private var vibrator: Vibrator? = null
    private val autoStopHandler = Handler(Looper.getMainLooper())

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Wake screen and display full-screen over lock screen (WhatsApp style)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
            val km = getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
            km.requestDismissKeyguard(this, null)
        } else {
            @Suppress("DEPRECATION")
            window.addFlags(
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                    WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
                    WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or
                    WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
            )
        }
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        val callId = intent.getStringExtra("call_id") ?: ""
        val callerName = intent.getStringExtra("caller_name") ?: "Centre l'Excellence"

        buildCallUi(callId, callerName)
        startRinging()
        autoStopHandler.postDelayed({ finishCallScreen() }, 45_000)
    }

    private fun buildCallUi(callId: String, callerName: String) {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            setBackgroundColor(Color.parseColor("#0b162c"))
            setPadding(64, 180, 64, 140)
        }

        val badge = TextView(this).apply {
            text = "CENTRE L'EXCELLENCE · APPEL VOCAL"
            setTextColor(Color.parseColor("#fbbf24"))
            textSize = 13f
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
        }
        root.addView(badge)

        val initials = callerName.trim().split(Regex("\\s+")).take(2)
            .mapNotNull { it.firstOrNull()?.uppercaseChar() }.joinToString("").ifEmpty { "CE" }
        val avatar = TextView(this).apply {
            text = initials
            setTextColor(Color.WHITE)
            textSize = 40f
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            background = GradientDrawable(
                GradientDrawable.Orientation.TL_BR,
                intArrayOf(Color.parseColor("#2563eb"), Color.parseColor("#d97706"))
            ).apply { cornerRadius = 999f }
            layoutParams = LinearLayout.LayoutParams(280, 280).apply {
                topMargin = 90
                bottomMargin = 54
            }
        }
        root.addView(avatar)

        val nameTv = TextView(this).apply {
            text = callerName
            setTextColor(Color.WHITE)
            textSize = 28f
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
        }
        root.addView(nameTv)

        val subTv = TextView(this).apply {
            text = "Appel vocal entrant…"
            setTextColor(Color.parseColor("#4ade80"))
            textSize = 16f
            gravity = Gravity.CENTER
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { topMargin = 18 }
        }
        root.addView(subTv)

        val spacer = LinearLayout(this).apply {
            layoutParams = LinearLayout.LayoutParams(1, 0, 1f)
        }
        root.addView(spacer)

        val btnRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
        }

        val answerBtn = Button(this).apply {
            text = "📞  Répondre"
            setTextColor(Color.WHITE)
            textSize = 16f
            typeface = Typeface.DEFAULT_BOLD
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#16a34a"))
                cornerRadius = 999f
            }
            setPadding(52, 36, 52, 36)
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { rightMargin = 42 }
            setOnClickListener {
                stopRinging()
                val main = Intent(this@IncomingCallActivity, MainActivity::class.java).apply {
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
                    putExtra("call_action", "answer")
                    putExtra("call_id", callId)
                }
                startActivity(main)
                finishCallScreen()
            }
        }

        val declineBtn = Button(this).apply {
            text = "✕  Raccrocher"
            setTextColor(Color.WHITE)
            textSize = 16f
            typeface = Typeface.DEFAULT_BOLD
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#dc2626"))
                cornerRadius = 999f
            }
            setPadding(52, 36, 52, 36)
            setOnClickListener {
                stopRinging()
                if (callId.isNotEmpty()) {
                    val main = Intent(this@IncomingCallActivity, MainActivity::class.java).apply {
                        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
                        putExtra("call_action", "decline")
                        putExtra("call_id", callId)
                    }
                    startActivity(main)
                }
                finishCallScreen()
            }
        }

        btnRow.addView(answerBtn)
        btnRow.addView(declineBtn)
        root.addView(btnRow)
        setContentView(root)
    }

    private fun startRinging() {
        try {
            val uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
            ringtone = RingtoneManager.getRingtone(applicationContext, uri)?.apply {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    isLooping = true
                }
                audioAttributes = AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build()
                play()
            }
        } catch (_: Throwable) {}

        try {
            vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                (getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
            }
            val pattern = longArrayOf(0, 600, 350, 600, 350)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator?.vibrate(VibrationEffect.createWaveform(pattern, 0))
            } else {
                @Suppress("DEPRECATION")
                vibrator?.vibrate(pattern, 0)
            }
        } catch (_: Throwable) {}
    }

    private fun stopRinging() {
        autoStopHandler.removeCallbacksAndMessages(null)
        try { ringtone?.stop() } catch (_: Throwable) {}
        try { vibrator?.cancel() } catch (_: Throwable) {}
        try {
            (getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).cancel(9001)
        } catch (_: Throwable) {}
    }

    private fun finishCallScreen() {
        stopRinging()
        finish()
    }

    override fun onDestroy() {
        stopRinging()
        super.onDestroy()
    }
}
