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

class IncomingCallActivity : AppCompatActivity() {

    private var ringtone: Ringtone? = null
    private var vibrator: Vibrator? = null
    private val autoStopHandler = Handler(Looper.getMainLooper())
    private var currentCallId: String = ""
    private var currentCallerName: String = "Centre l'Excellence"
    private var avatarView: TextView? = null
    private var nameView: TextView? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)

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

        buildCallUi()
        bindCallData(intent)
        startRinging()
        autoStopHandler.postDelayed({ finishCallScreen() }, 45_000)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        bindCallData(intent)
        autoStopHandler.removeCallbacksAndMessages(null)
        autoStopHandler.postDelayed({ finishCallScreen() }, 45_000)
    }

    private fun bindCallData(intent: Intent?) {
        currentCallId = intent?.getStringExtra("call_id") ?: ""
        currentCallerName = intent?.getStringExtra("caller_name")?.takeIf { it.isNotBlank() } ?: "Centre l'Excellence"
        val initials = currentCallerName.trim().split(Regex("\\s+")).take(2)
            .mapNotNull { it.firstOrNull()?.uppercaseChar() }.joinToString("").ifEmpty { "CE" }
        avatarView?.text = initials
        nameView?.text = currentCallerName
    }

    private fun buildCallUi() {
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

        val avatar = TextView(this).apply {
            text = "CE"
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
        avatarView = avatar
        root.addView(avatar)

        val nameTv = TextView(this).apply {
            text = currentCallerName
            setTextColor(Color.WHITE)
            textSize = 28f
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
        }
        nameView = nameTv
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
                    putExtra("call_id", currentCallId)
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
                if (currentCallId.isNotEmpty()) {
                    val main = Intent(this@IncomingCallActivity, MainActivity::class.java).apply {
                        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
                        putExtra("call_action", "decline")
                        putExtra("call_id", currentCallId)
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
