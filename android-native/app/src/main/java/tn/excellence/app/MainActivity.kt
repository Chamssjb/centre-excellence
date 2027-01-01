package tn.excellence.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.DownloadManager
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
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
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
import android.widget.Toast
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.core.app.ActivityCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.google.firebase.messaging.FirebaseMessaging
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private var cachedFcmToken: String = ""
    private var pendingCallAction: Pair<String, String>? = null
    private val mainHandler = Handler(Looper.getMainLooper())
    private var inVoiceCall: Boolean = false
    private var desiredSpeakerOn: Boolean = false
    private var audioFocusRequest: AudioFocusRequest? = null
    private var commDeviceListener: Any? = null
    private var commGuardRetries: Int = 0
    private var speakerReapplyRunnable: Runnable? = null
    private var speakerReapplyLateRunnable: Runnable? = null
    private var commGuardReapplyRunnable: Runnable? = null
    private var screenCaptureCallback: Any? = null
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var networkCallback: ConnectivityManager.NetworkCallback? = null
    private var retriedOfflineCache: Boolean = false

    private fun isNetworkAvailable(): Boolean {
        return try {
            val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                val net = cm.activeNetwork ?: return false
                val caps = cm.getNetworkCapabilities(net) ?: return false
                caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
            } else {
                @Suppress("DEPRECATION")
                cm.activeNetworkInfo?.isConnected == true
            }
        } catch (_: Throwable) {
            true
        }
    }

    private fun registerNetworkMonitor() {
        try {
            val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
            val cb = object : ConnectivityManager.NetworkCallback() {
                override fun onAvailable(network: Network) {
                    runOnUiThread {
                        retriedOfflineCache = false
                        try { webView.settings.cacheMode = WebSettings.LOAD_DEFAULT } catch (_: Throwable) {}
                        try { webView.evaluateJavascript("window.__onNativeNetworkChange && window.__onNativeNetworkChange(true);", null) } catch (_: Throwable) {}
                    }
                }
                override fun onLost(network: Network) {
                    runOnUiThread {
                        if (!isNetworkAvailable()) {
                            try { webView.settings.cacheMode = WebSettings.LOAD_CACHE_ELSE_NETWORK } catch (_: Throwable) {}
                            try { webView.evaluateJavascript("window.__onNativeNetworkChange && window.__onNativeNetworkChange(false);", null) } catch (_: Throwable) {}
                        }
                    }
                }
            }
            val req = NetworkRequest.Builder()
                .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                .build()
            cm.registerNetworkCallback(req, cb)
            networkCallback = cb
        } catch (_: Throwable) {}
    }

    private val fileChooserLauncher: ActivityResultLauncher<Intent> =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            val cb = filePathCallback
            filePathCallback = null
            if (cb == null) return@registerForActivityResult
            var uris: Array<Uri>? = null
            try {
                if (result.resultCode == RESULT_OK) {
                    val data = result.data
                    val clip = data?.clipData
                    if (clip != null && clip.itemCount > 0) {
                        val list = mutableListOf<Uri>()
                        for (i in 0 until clip.itemCount) {
                            clip.getItemAt(i)?.uri?.let { list.add(it) }
                        }
                        if (list.isNotEmpty()) {
                            uris = list.toTypedArray()
                        }
                    }
                    if (uris == null) {
                        uris = WebChromeClient.FileChooserParams.parseResult(result.resultCode, data)
                    }
                }
            } catch (_: Throwable) {
                uris = null
            }
            cb.onReceiveValue(uris)
        }

    private fun isAppHost(host: String?): Boolean {
        val h = host ?: return false
        return h.equals("centre-excellence.vercel.app", ignoreCase = true) ||
            h.endsWith(".centre-excellence.vercel.app", ignoreCase = true)
    }

    private fun hasLegacyStoragePermission(): Boolean {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) return true
        return ContextCompat.checkSelfPermission(this, Manifest.permission.WRITE_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED
    }

    private fun writeDownloadBytes(bytes: ByteArray, filename: String, mime: String): Boolean {
        return try {
            val safeName = filename.replace(Regex("[^A-Za-z0-9._-]"), "_").ifBlank {
                "download_${System.currentTimeMillis()}"
            }
            val safeMime = mime.ifBlank { "application/octet-stream" }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val cv = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, safeName)
                    put(MediaStore.Downloads.MIME_TYPE, safeMime)
                    put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/CentreExcellence")
                }
                val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv) ?: return false
                contentResolver.openOutputStream(uri)?.use { it.write(bytes) } ?: return false
                true
            } else {
                @Suppress("DEPRECATION")
                val dir = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "CentreExcellence")
                dir.mkdirs()
                FileOutputStream(File(dir, safeName)).use { it.write(bytes) }
                true
            }
        } catch (_: Throwable) {
            false
        }
    }

    private fun decodeDataUrl(dataUrl: String, fallbackMime: String): Pair<ByteArray, String>? {
        return try {
            var resolvedMime = fallbackMime
            if (dataUrl.startsWith("data:", ignoreCase = true) && dataUrl.contains(",")) {
                val header = dataUrl.substringAfter("data:").substringBefore(",")
                val payload = dataUrl.substringAfter(",")
                if (resolvedMime.isBlank()) {
                    val extracted = header.substringBefore(";").trim()
                    if (extracted.isNotEmpty()) resolvedMime = extracted
                }
                val bytes = if (header.contains(";base64", ignoreCase = true)) {
                    Base64.decode(payload, Base64.DEFAULT)
                } else {
                    Uri.decode(payload).toByteArray(Charsets.UTF_8)
                }
                Pair(bytes, resolvedMime.ifBlank { "application/octet-stream" })
            } else {
                val cleanB64 = dataUrl.substringAfter(",", dataUrl)
                val bytes = Base64.decode(cleanB64, Base64.DEFAULT)
                Pair(bytes, resolvedMime.ifBlank { "application/octet-stream" })
            }
        } catch (_: Throwable) {
            null
        }
    }

    private fun getStoredOrCachedFcmToken(): String {
        if (cachedFcmToken.isNotEmpty()) return cachedFcmToken
        val stored = try {
            getSharedPreferences("ce_prefs", Context.MODE_PRIVATE).getString("fcm_token", "") ?: ""
        } catch (_: Throwable) {
            ""
        }
        if (stored.isNotEmpty()) {
            cachedFcmToken = stored
        }
        return stored
    }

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
                if (wantSpeaker != isSpeakerNow && commGuardRetries < 6) {
                    commGuardRetries++
                    commGuardReapplyRunnable?.let { mainHandler.removeCallbacks(it) }
                    val r = Runnable {
                        if (inVoiceCall) applyCallAudioRoute(desiredSpeakerOn)
                    }
                    commGuardReapplyRunnable = r
                    mainHandler.postDelayed(r, 120)
                }
            }
            am.addOnCommunicationDeviceChangedListener(ContextCompat.getMainExecutor(this), listener)
            commDeviceListener = listener
        } catch (_: Throwable) {}
    }

    private fun releaseCallAudio() {
        inVoiceCall = false
        desiredSpeakerOn = false
        commGuardRetries = 0
        speakerReapplyRunnable?.let { mainHandler.removeCallbacks(it) }
        speakerReapplyRunnable = null
        speakerReapplyLateRunnable?.let { mainHandler.removeCallbacks(it) }
        speakerReapplyLateRunnable = null
        commGuardReapplyRunnable?.let { mainHandler.removeCallbacks(it) }
        commGuardReapplyRunnable = null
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
        NotificationChannels.ensureAll(this)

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
        ws.cacheMode = if (isNetworkAvailable()) WebSettings.LOAD_DEFAULT else WebSettings.LOAD_CACHE_ELSE_NETWORK
        registerNetworkMonitor()

        webView.addJavascriptInterface(NativeBridge(), "ExcellenceNative")

        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) {
                runOnUiThread {
                    if (isAppHost(request.origin?.host)) {
                        request.grant(request.resources)
                    } else {
                        request.deny()
                    }
                }
            }

            override fun onShowFileChooser(
                webView: WebView?,
                callback: ValueCallback<Array<Uri>>?,
                params: FileChooserParams?
            ): Boolean {
                filePathCallback?.onReceiveValue(null)
                filePathCallback = callback
                if (callback == null || params == null) {
                    filePathCallback = null
                    return false
                }
                return try {
                    val intent = params.createIntent()
                    if (params.mode == FileChooserParams.MODE_OPEN_MULTIPLE) {
                        intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                    }
                    val chooser = Intent.createChooser(intent, "Choisir un fichier")
                    fileChooserLauncher.launch(chooser)
                    true
                } catch (_: Throwable) {
                    filePathCallback?.onReceiveValue(null)
                    filePathCallback = null
                    false
                }
            }
        }
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val url = request?.url ?: return false
                val scheme = url.scheme?.lowercase() ?: return false
                if (scheme == "about") return false
                if ((scheme == "http" || scheme == "https") && isAppHost(url.host)) {
                    return false
                }
                if (scheme == "intent") {
                    try {
                        val intent = Intent.parseUri(url.toString(), Intent.URI_INTENT_SCHEME)
                        try {
                            startActivity(intent)
                        } catch (_: Throwable) {
                            val fallbackUrl = intent.getStringExtra("browser_fallback_url")
                            if (!fallbackUrl.isNullOrBlank()) {
                                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(fallbackUrl)))
                            }
                        }
                    } catch (_: Throwable) {}
                    return true
                }
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, url))
                } catch (_: Throwable) {}
                return true
            }

            override fun onReceivedError(view: WebView?, request: WebResourceRequest?, error: WebResourceError?) {
                super.onReceivedError(view, request, error)
                if (request?.isForMainFrame == true && !retriedOfflineCache) {
                    retriedOfflineCache = true
                    try {
                        view?.settings?.cacheMode = WebSettings.LOAD_CACHE_ELSE_NETWORK
                        view?.loadUrl(request.url.toString())
                    } catch (_: Throwable) {}
                }
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                if (isNetworkAvailable()) {
                    retriedOfflineCache = false
                    try { view?.settings?.cacheMode = WebSettings.LOAD_DEFAULT } catch (_: Throwable) {}
                }
                CookieManager.getInstance().flush()
                val token = getStoredOrCachedFcmToken()
                if (token.isNotEmpty()) {
                    view?.evaluateJavascript(
                        "window.onNativeFcmToken && window.onNativeFcmToken(${JSONObject.quote(token)})",
                        null
                    )
                }
                pendingCallAction?.let { (act, cid) ->
                    pendingCallAction = null
                    dispatchCallAction(act, cid)
                }
            }
        }

        webView.setDownloadListener { url, userAgent, contentDisposition, mimeType, _ ->
            if (!hasLegacyStoragePermission()) {
                ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.WRITE_EXTERNAL_STORAGE), 104)
                Toast.makeText(this, "Autorisez le stockage puis réessayez le téléchargement", Toast.LENGTH_LONG).show()
                return@setDownloadListener
            }
            val fname = URLUtil.guessFileName(url, contentDisposition, mimeType)
            when {
                url.startsWith("data:", ignoreCase = true) -> {
                    val decoded = decodeDataUrl(url, mimeType ?: "")
                    val ok = decoded != null && writeDownloadBytes(decoded.first, fname, decoded.second)
                    Toast.makeText(
                        this,
                        if (ok) "Fichier enregistré dans Téléchargements : $fname" else "Échec de l'enregistrement du fichier",
                        Toast.LENGTH_SHORT
                    ).show()
                }
                url.startsWith("blob:", ignoreCase = true) -> {
                    val jsUrl = JSONObject.quote(url)
                    val jsName = JSONObject.quote(fname)
                    val jsMime = JSONObject.quote(mimeType ?: "")
                    val script = """
                        (function(){
                          fetch($jsUrl)
                            .then(function(r){ return r.blob(); })
                            .then(function(b){
                              var reader = new FileReader();
                              reader.onloadend = function(){
                                if (window.ExcellenceNative && typeof reader.result === 'string') {
                                  window.ExcellenceNative.saveBase64File(reader.result, $jsName, b.type || $jsMime || 'application/octet-stream');
                                }
                              };
                              reader.readAsDataURL(b);
                            })
                            .catch(function(){});
                        })();
                    """.trimIndent()
                    webView.evaluateJavascript(script, null)
                }
                url.startsWith("http://", ignoreCase = true) || url.startsWith("https://", ignoreCase = true) -> {
                    try {
                        val safeFname = fname.replace(Regex("[^A-Za-z0-9._-]"), "_").ifBlank {
                            "download_${System.currentTimeMillis()}"
                        }
                        val req = DownloadManager.Request(Uri.parse(url)).apply {
                            if (!mimeType.isNullOrBlank()) setMimeType(mimeType)
                            val cookies = CookieManager.getInstance().getCookie(url)
                            if (!cookies.isNullOrBlank()) addRequestHeader("Cookie", cookies)
                            if (!userAgent.isNullOrBlank()) addRequestHeader("User-Agent", userAgent)
                            setTitle(safeFname)
                            setDescription("Téléchargement Centre l'Excellence")
                            setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                            setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, safeFname)
                        }
                        val dm = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
                        dm.enqueue(req)
                        Toast.makeText(this, "Téléchargement démarré : $safeFname", Toast.LENGTH_SHORT).show()
                    } catch (_: Throwable) {
                        Toast.makeText(this, "Impossible de lancer le téléchargement", Toast.LENGTH_SHORT).show()
                    }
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
        val safeAct = JSONObject.quote(action)
        val safeId = JSONObject.quote(callId)
        webView.post {
            webView.evaluateJavascript("window.onNativeCallAction && window.onNativeCallAction($safeAct,$safeId)", null)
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
                    try {
                        getSharedPreferences("ce_prefs", Context.MODE_PRIVATE)
                            .edit()
                            .putString("fcm_token", token)
                            .apply()
                    } catch (_: Throwable) {}
                    webView.post {
                        webView.evaluateJavascript(
                            "window.onNativeFcmToken && window.onNativeFcmToken(${JSONObject.quote(token)})",
                            null
                        )
                    }
                }
            }
        } catch (_: Throwable) {
            // Firebase not yet configured (google-services.json not added yet)
        }
    }

    inner class NativeBridge {
        @JavascriptInterface
        fun isOnline(): Boolean = isNetworkAvailable()

        @JavascriptInterface
        fun getFcmToken(): String = getStoredOrCachedFcmToken()

        @JavascriptInterface
        fun clearFcmToken() {
            cachedFcmToken = ""
            try {
                getSharedPreferences("ce_prefs", Context.MODE_PRIVATE)
                    .edit()
                    .remove("fcm_token")
                    .apply()
            } catch (_: Throwable) {}
            try {
                FirebaseMessaging.getInstance().deleteToken().addOnCompleteListener {
                    fetchFcmToken()
                }
            } catch (_: Throwable) {}
        }

        @JavascriptInterface
        fun setSpeakerMode(speakerOn: Boolean): Boolean {
            inVoiceCall = true
            desiredSpeakerOn = speakerOn
            runOnUiThread {
                commGuardRetries = 0
                val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
                ensureCommDeviceGuard(am)
                applyCallAudioRoute(speakerOn)
                // Re-enforce after Chromium WebView's WebRTC AudioManagerAndroid finishes initializing output stream
                speakerReapplyRunnable?.let { mainHandler.removeCallbacks(it) }
                speakerReapplyLateRunnable?.let { mainHandler.removeCallbacks(it) }
                val r1 = Runnable {
                    if (inVoiceCall) applyCallAudioRoute(desiredSpeakerOn)
                }
                val r2 = Runnable {
                    if (inVoiceCall) applyCallAudioRoute(desiredSpeakerOn)
                }
                speakerReapplyRunnable = r1
                speakerReapplyLateRunnable = r2
                mainHandler.postDelayed(r1, 300)
                mainHandler.postDelayed(r2, 900)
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
                writeDownloadBytes(bytes, filename, "audio/webm")
            } catch (_: Throwable) {
                false
            }
        }

        @JavascriptInterface
        fun saveBase64File(dataUrl: String, filename: String, mime: String): Boolean {
            val decoded = decodeDataUrl(dataUrl, mime)
            val ok = decoded != null && writeDownloadBytes(decoded.first, filename, decoded.second)
            runOnUiThread {
                Toast.makeText(
                    this@MainActivity,
                    if (ok) "Fichier enregistré dans Téléchargements : $filename" else "Échec de l'enregistrement du fichier",
                    Toast.LENGTH_SHORT
                ).show()
            }
            return ok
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
                            val safe = JSONObject.quote(errString.toString())
                            webView.evaluateJavascript("window.__onNativeBiometricResult && window.__onNativeBiometricResult(false, $safe);", null)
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
                    val safe = JSONObject.quote(e.message ?: "Erreur biométrie")
                    webView.evaluateJavascript("window.__onNativeBiometricResult && window.__onNativeBiometricResult(false, $safe);", null)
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
        try {
            networkCallback?.let {
                val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
                cm.unregisterNetworkCallback(it)
            }
        } catch (_: Throwable) {}
        networkCallback = null
        filePathCallback?.onReceiveValue(null)
        filePathCallback = null
        releaseCallAudio()
        super.onDestroy()
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (webView.canGoBack()) webView.goBack() else super.onBackPressed()
    }
}
