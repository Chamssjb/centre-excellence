package tn.excellence.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.KeyguardManager
import android.app.NotificationManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.media.AudioDeviceInfo
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.provider.MediaStore
import android.provider.Settings
import android.util.Base64
import android.view.WindowManager
import android.webkit.*
import java.io.File
import java.io.FileOutputStream
import androidx.appcompat.app.AppCompatActivity
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.core.app.ActivityCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.google.firebase.messaging.FirebaseMessaging

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private var cachedFcmToken: String = ""
    private var pendingCallAction: Pair<String, String>? = null
    private val mainHandler = Handler(Looper.getMainLooper())
    private var inVoiceCall: Boolean = false
    private var desiredSpeakerOn: Boolean = false
    private var audioFocusRequest: AudioFocusRequest? = null
    private var commDeviceListener: Any? = null
    private var speakerReapplyRunnable: Runnable? = null
    private var screenCaptureCallback: Any? = null

    private fun acquireCallAudioFocus(am: AudioManager) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                if (audioFocusRequest == null) {
                    val attrs = AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                        .build()
                    audioFocusRequest = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                        .setAudioAttributes(attrs)
                        .setAcceptsDelayedFocusGain(false)
                        .setOnAudioFocusChangeListener { }
                        .build()
                }
                audioFocusRequest?.let { am.requestAudioFocus(it) }
            } else {
                @Suppress("DEPRECATION")
                am.requestAudioFocus(null, AudioManager.STREAM_VOICE_CALL, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
            }
        } catch (_: Throwable) {}
    }

    private fun applyCallAudioRoute(speakerOn: Boolean) {
        try {
            val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
            acquireCallAudioFocus(am)
            volumeControlStream = AudioManager.STREAM_VOICE_CALL
            if (am.mode != AudioManager.MODE_IN_COMMUNICATION) {
                am.mode = AudioManager.MODE_IN_COMMUNICATION
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val devs = am.availableCommunicationDevices
                val targetDev = if (speakerOn) {
                    devs.firstOrNull { it.type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER }
                } else {
                    devs.firstOrNull {
                        it.type == AudioDeviceInfo.TYPE_BLUETOOTH_SCO ||
                            it.type == AudioDeviceInfo.TYPE_BLE_HEADSET ||
                            it.type == AudioDeviceInfo.TYPE_WIRED_HEADSET ||
                            it.type == AudioDeviceInfo.TYPE_USB_HEADSET
                    } ?: devs.firstOrNull { it.type == AudioDeviceInfo.TYPE_BUILTIN_EARPIECE }
                }
                var routed = false
                if (targetDev != null) {
                    routed = am.setCommunicationDevice(targetDev)
                } else if (!speakerOn) {
                    am.clearCommunicationDevice()
                    routed = true
                }
                // Only use legacy flag if setCommunicationDevice failed (calling both on API 31+ Xiaomi/Android 14 can cancel routing!)
                if (!routed) {
                    @Suppress("DEPRECATION")
                    am.isSpeakerphoneOn = speakerOn
                }
            } else {
                @Suppress("DEPRECATION")
                am.isSpeakerphoneOn = speakerOn
            }
        } catch (_: Throwable) {}
    }

    private fun ensureCommDeviceGuard(am: AudioManager) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || commDeviceListener != null) return
        try {
            val listener = AudioManager.OnCommunicationDeviceChangedListener { dev ->
                if (!inVoiceCall) return@OnCommunicationDeviceChangedListener
                val wantSpeaker = desiredSpeakerOn
                val isSpeakerNow = dev?.type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER
                if (wantSpeaker != isSpeakerNow) {
                    mainHandler.postDelayed({
                        if (inVoiceCall) applyCallAudioRoute(desiredSpeakerOn)
                    }, 120)
                }
            }
            am.addOnCommunicationDeviceChangedListener(ContextCompat.getMainExecutor(this), listener)
            commDeviceListener = listener
        } catch (_: Throwable) {}
    }

    private fun releaseCallAudio() {
        inVoiceCall = false
        desiredSpeakerOn = false
        speakerReapplyRunnable?.let { mainHandler.removeCallbacks(it) }
        speakerReapplyRunnable = null
        try {
            val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                (commDeviceListener as? AudioManager.OnCommunicationDeviceChangedListener)?.let {
                    try { am.removeOnCommunicationDeviceChangedListener(it) } catch (_: Throwable) {}
                }
                commDeviceListener = null
                try { am.clearCommunicationDevice() } catch (_: Throwable) {}
            }
            @Suppress("DEPRECATION")
            am.isSpeakerphoneOn = false
            am.mode = AudioManager.MODE_NORMAL
            volumeControlStream = AudioManager.USE_DEFAULT_STREAM_TYPE
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                audioFocusRequest?.let { am.abandonAudioFocusRequest(it) }
            } else {
                @Suppress("DEPRECATION")
                am.abandonAudioFocus(null)
            }
        } catch (_: Throwable) {}
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Always-on hardware FLAG_SECURE: blocks Android screenshots, screen recording & Recents thumbnails
        window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)

        webView = WebView(this)
        setContentView(webView)

        val cm = CookieManager.getInstance()
        cm.setAcceptCookie(true)
        cm.setAcceptThirdPartyCookies(webView, true)

        val ws = webView.settings
        ws.javaScriptEnabled = true
        ws.domStorageEnabled = true
        ws.mediaPlaybackRequiresUserGesture = false
        ws.databaseEnabled = true
        ws.allowFileAccess = true
        ws.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW

        webView.addJavascriptInterface(NativeBridge(), "ExcellenceNative")

        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) {
                runOnUiThread { request.grant(request.resources) }
            }
        }
        webView.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                CookieManager.getInstance().flush()
                if (cachedFcmToken.isNotEmpty()) {
                    view?.evaluateJavascript("window.onNativeFcmToken && window.onNativeFcmToken('${cachedFcmToken}')", null)
                }
                pendingCallAction?.let { (act, cid) ->
                    pendingCallAction = null
                    dispatchCallAction(act, cid)
                }
            }
        }

        fetchFcmToken()
        handleCallIntent(intent)
        webView.loadUrl("https://centre-excellence.vercel.app")
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        webView.post {
            webView.evaluateJavascript("window.__onNativePermissionsUpdated && window.__onNativePermissionsUpdated();", null)
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleCallIntent(intent)
    }

    private fun handleCallIntent(intent: Intent?) {
        val act = intent?.getStringExtra("call_action") ?: return
        val cid = intent.getStringExtra("call_id") ?: return
        intent.removeExtra("call_action")
        if (::webView.isInitialized && webView.progress == 100) {
            dispatchCallAction(act, cid)
        } else {
            pendingCallAction = Pair(act, cid)
        }
    }

    private fun dispatchCallAction(action: String, callId: String) {
        val safeAct = action.replace("'", "")
        val safeId = callId.replace("'", "")
        webView.post {
            webView.evaluateJavascript("window.onNativeCallAction && window.onNativeCallAction('$safeAct','$safeId')", null)
        }
    }

    private fun requestAppPermissions() {
        val needed = mutableListOf<String>()
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            needed.add(Manifest.permission.RECORD_AUDIO)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            needed.add(Manifest.permission.POST_NOTIFICATIONS)
        }
        if (needed.isNotEmpty()) {
            ActivityCompat.requestPermissions(this, needed.toTypedArray(), 101)
        }
        // On Android 14+, sideloaded APKs need FullScreenIntent permission enabled once for lock-screen ringing!
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val prefs = getSharedPreferences("ce_prefs", Context.MODE_PRIVATE)
            if (!nm.canUseFullScreenIntent() && !prefs.getBoolean("asked_fsi", false)) {
                prefs.edit().putBoolean("asked_fsi", true).apply()
                try {
                    val i = Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:$packageName"))
                    startActivity(i)
                } catch (_: Throwable) {}
            }
        }
    }

    private fun fetchFcmToken() {
        try {
            FirebaseMessaging.getInstance().token.addOnSuccessListener { token ->
                if (!token.isNullOrBlank()) {
                    cachedFcmToken = token
                    webView.post {
                        webView.evaluateJavascript("window.onNativeFcmToken && window.onNativeFcmToken('$token')", null)
                    }
                }
            }
        } catch (_: Throwable) {
            // Firebase not yet configured (google-services.json not added yet)
        }
    }

    inner class NativeBridge {
        @JavascriptInterface
        fun getFcmToken(): String = cachedFcmToken

        @JavascriptInterface
        fun clearFcmToken() {
            cachedFcmToken = ""
            try { FirebaseMessaging.getInstance().deleteToken() } catch (_: Throwable) {}
        }

        @JavascriptInterface
        fun setSpeakerMode(speakerOn: Boolean): Boolean {
            inVoiceCall = true
            desiredSpeakerOn = speakerOn
            runOnUiThread {
                val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
                ensureCommDeviceGuard(am)
                applyCallAudioRoute(speakerOn)
                // Re-enforce after Chromium WebView's WebRTC AudioManagerAndroid finishes initializing output stream
                speakerReapplyRunnable?.let { mainHandler.removeCallbacks(it) }
                val r = Runnable {
                    if (inVoiceCall) applyCallAudioRoute(desiredSpeakerOn)
                }
                speakerReapplyRunnable = r
                mainHandler.postDelayed(r, 300)
                mainHandler.postDelayed({ if (inVoiceCall) applyCallAudioRoute(desiredSpeakerOn) }, 900)
            }
            return true
        }

        @JavascriptInterface
        fun getSpeakerMode(): Boolean = desiredSpeakerOn

        @JavascriptInterface
        fun resetAudioMode() {
            runOnUiThread { releaseCallAudio() }
        }

        @JavascriptInterface
        fun setScreenProtected(enabled: Boolean): Boolean {
            runOnUiThread {
                try {
                    // Keep FLAG_SECURE always locked on Android APK so no clean screenshot can ever be taken
                    window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
                } catch (_: Throwable) {}
            }
            return true
        }

        @JavascriptInterface
        fun saveRecording(base64Audio: String, filename: String): Boolean {
            return try {
                val cleanB64 = base64Audio.substringAfter(",", base64Audio)
                val bytes = Base64.decode(cleanB64, Base64.DEFAULT)
                val safeName = filename.replace(Regex("[^A-Za-z0-9._-]"), "_")
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val cv = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, safeName)
                        put(MediaStore.Downloads.MIME_TYPE, "audio/webm")
                        put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/CentreExcellence")
                    }
                    val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv) ?: return false
                    contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
                    true
                } else {
                    val dir = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "CentreExcellence")
                    dir.mkdirs()
                    FileOutputStream(File(dir, safeName)).use { it.write(bytes) }
                    true
                }
            } catch (_: Throwable) {
                false
            }
        }

        @JavascriptInterface
        fun getPermissionStatus(): String {
            val notifOk = try {
                val enabled = NotificationManagerCompat.from(this@MainActivity).areNotificationsEnabled()
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    enabled && ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
                } else enabled
            } catch (_: Throwable) { true }

            val micOk = try {
                ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
            } catch (_: Throwable) { false }

            val batteryOk = try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
                    pm.isIgnoringBatteryOptimizations(packageName)
                } else true
            } catch (_: Throwable) { true }

            val fsiOk = try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                    val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                    nm.canUseFullScreenIntent()
                } else true
            } catch (_: Throwable) { true }

            return """{"notifications":$notifOk,"mic":$micOk,"battery":$batteryOk,"fullscreen":$fsiOk}"""
        }

        @JavascriptInterface
        @SuppressLint("BatteryLife")
        fun requestPermission(kind: String) {
            runOnUiThread {
                when (kind) {
                    "notifications" -> {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                            ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                            ActivityCompat.requestPermissions(this@MainActivity, arrayOf(Manifest.permission.POST_NOTIFICATIONS), 102)
                        } else {
                            try {
                                val i = Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).apply {
                                    putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
                                }
                                startActivity(i)
                            } catch (_: Throwable) {}
                        }
                    }
                    "mic" -> {
                        if (ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                            ActivityCompat.requestPermissions(this@MainActivity, arrayOf(Manifest.permission.RECORD_AUDIO), 103)
                        } else {
                            try {
                                startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))
                            } catch (_: Throwable) {}
                        }
                    }
                    "battery" -> {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                            try {
                                val i = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:$packageName"))
                                startActivity(i)
                            } catch (_: Throwable) {
                                try {
                                    startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
                                } catch (_: Throwable) {}
                            }
                        }
                    }
                    "fullscreen" -> {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                            try {
                                startActivity(Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:$packageName")))
                            } catch (_: Throwable) {}
                        }
                    }
                    "all" -> {
                        val needed = mutableListOf<String>()
                        if (ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                            needed.add(Manifest.permission.RECORD_AUDIO)
                        }
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                            ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                            needed.add(Manifest.permission.POST_NOTIFICATIONS)
                        }
                        if (needed.isNotEmpty()) {
                            ActivityCompat.requestPermissions(this@MainActivity, needed.toTypedArray(), 101)
                        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M &&
                            !(getSystemService(Context.POWER_SERVICE) as PowerManager).isIgnoringBatteryOptimizations(packageName)) {
                            requestPermission("battery")
                        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE &&
                            !(getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).canUseFullScreenIntent()) {
                            requestPermission("fullscreen")
                        }
                    }
                }
            }
        }

        @JavascriptInterface
        fun isBiometricAvailable(): Boolean {
            return try {
                val bm = BiometricManager.from(this@MainActivity)
                val km = getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    bm.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK or BiometricManager.Authenticators.DEVICE_CREDENTIAL) == BiometricManager.BIOMETRIC_SUCCESS ||
                        bm.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK) == BiometricManager.BIOMETRIC_SUCCESS ||
                        km.isDeviceSecure
                } else {
                    bm.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK) == BiometricManager.BIOMETRIC_SUCCESS ||
                        km.isDeviceSecure
                }
            } catch (_: Throwable) {
                false
            }
        }

        @JavascriptInterface
        fun authenticateBiometric(title: String, subtitle: String) {
            runOnUiThread {
                try {
                    val km = getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
                    if (!km.isDeviceSecure && BiometricManager.from(this@MainActivity).canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK) != BiometricManager.BIOMETRIC_SUCCESS) {
                        webView.evaluateJavascript("window.__onNativeBiometricResult && window.__onNativeBiometricResult(false, 'Activez une empreinte ou un code dans les Paramètres Android');", null)
                        return@runOnUiThread
                    }
                    val executor = ContextCompat.getMainExecutor(this@MainActivity)
                    val prompt = BiometricPrompt(this@MainActivity, executor, object : BiometricPrompt.AuthenticationCallback() {
                        override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                            webView.evaluateJavascript("window.__onNativeBiometricResult && window.__onNativeBiometricResult(true, '');", null)
                        }
                        override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                            val safe = errString.toString().replace("'", "").replace("\n", " ")
                            webView.evaluateJavascript("window.__onNativeBiometricResult && window.__onNativeBiometricResult(false, '$safe');", null)
                        }
                        override fun onAuthenticationFailed() {}
                    })
                    val builder = BiometricPrompt.PromptInfo.Builder()
                        .setTitle(title.ifBlank { "Centre l'Excellence" })
                        .setSubtitle(subtitle.ifBlank { "Déverrouillez avec votre empreinte ou Face ID" })
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                        builder.setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK or BiometricManager.Authenticators.DEVICE_CREDENTIAL)
                    } else {
                        @Suppress("DEPRECATION")
                        builder.setDeviceCredentialAllowed(true)
                    }
                    prompt.authenticate(builder.build())
                } catch (e: Throwable) {
                    val safe = (e.message ?: "Erreur biométrie").replace("'", "").replace("\n", " ")
                    webView.evaluateJavascript("window.__onNativeBiometricResult && window.__onNativeBiometricResult(false, '$safe');", null)
                }
            }
        }
    }

    private var pausedAtMs: Long = 0L

    override fun onPause() {
        pausedAtMs = System.currentTimeMillis()
        CookieManager.getInstance().flush()
        super.onPause()
    }

    override fun onStart() {
        super.onStart()
        window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE && screenCaptureCallback == null) {
            try {
                val cb = android.app.Activity.ScreenCaptureCallback {
                    webView.post {
                        webView.evaluateJavascript("window.__onNativeScreenshotAttempt && window.__onNativeScreenshotAttempt();", null)
                    }
                }
                registerScreenCaptureCallback(mainExecutor, cb)
                screenCaptureCallback = cb
            } catch (_: Throwable) {}
        }
    }

    override fun onStop() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE && screenCaptureCallback != null) {
            try {
                unregisterScreenCaptureCallback(screenCaptureCallback as android.app.Activity.ScreenCaptureCallback)
            } catch (_: Throwable) {}
            screenCaptureCallback = null
        }
        super.onStop()
    }

    override fun onResume() {
        super.onResume()
        window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        webView.post {
            webView.evaluateJavascript("window.__onNativePermissionsUpdated && window.__onNativePermissionsUpdated();", null)
        }
        if (pausedAtMs > 0L) {
            pausedAtMs = 0L
            webView.post {
                webView.evaluateJavascript("window.__onNativeScreenResume && window.__onNativeScreenResume();", null)
            }
        }
    }

    override fun onDestroy() {
        releaseCallAudio()
        super.onDestroy()
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (webView.canGoBack()) webView.goBack() else super.onBackPressed()
    }
}
