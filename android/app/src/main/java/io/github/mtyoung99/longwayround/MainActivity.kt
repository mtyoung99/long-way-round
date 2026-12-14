package io.github.mtyoung99.longwayround

import android.annotation.SuppressLint
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader

/**
 * Runs The Long Way Round: the web app copied into assets/www at build time.
 * Everything is offline; settings, rooms in progress and results are kept on the phone.
 * The LongWayApp bridge gives the game a soft vibration as the chain grows and when a chore is done.
 */
class MainActivity : ComponentActivity() {
    private lateinit var web: WebView
    private val home = "https://appassets.androidplatform.net/assets/www/index.html"
    private val modes = setOf("play", "house", "workshop")
    private val sand = Color.rgb(246, 217, 184)

    @SuppressLint("SetJavaScriptEnabled", "JavascriptInterface")
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT)
        )
        super.onCreate(savedInstanceState)

        // Serve the game files from the app over https, so storage and audio behave like a normal site.
        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        web = WebView(this).apply {
            addJavascriptInterface(Bars(), "AppBars")
            setBackgroundColor(sand)
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.allowFileAccess = false
            addJavascriptInterface(Bridge(), "LongWayApp")
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                    loader.shouldInterceptRequest(request.url)

                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    if (request.url.host == "appassets.androidplatform.net") return false
                    runCatching { startActivity(Intent(Intent.ACTION_VIEW, request.url)) } // other links open in the browser
                    return true
                }
            }
        }

        // Keep the game clear of the status bar, camera cut-out and navigation bar.
        val root = FrameLayout(this).apply { setBackgroundColor(sand); addView(web) }
        ViewCompat.setOnApplyWindowInsetsListener(root) { v, insets ->
            val b = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            v.setPadding(b.left, b.top, b.right, b.bottom)
            WindowInsetsCompat.CONSUMED
        }
        setContentView(root)

        if (savedInstanceState != null) web.restoreState(savedInstanceState)
        else web.loadUrl(home + (modeFrom(intent)?.let { "#$it" } ?: ""))

        // Back closes menus and steps back towards the home screen; at home it leaves the app.
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                web.evaluateJavascript("(window.__back&&window.__back())||false") { handled ->
                    if (handled != "true") finish()
                }
            }
        })
    }

    /** Called from the page as window.LongWayApp */
    inner class Bridge {
        @JavascriptInterface
        fun vibrate(ms: Int) {
            runCatching {
                val v = getSystemService(Vibrator::class.java)
                v?.vibrate(VibrationEffect.createOneShot(ms.coerceIn(1, 400).toLong(), VibrationEffect.DEFAULT_AMPLITUDE))
            }
        }

    }

    // A mode shortcut, e.g. longwayround://house
    private fun modeFrom(i: Intent?): String? = i?.data?.host?.takeIf { it in modes }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        modeFrom(intent)?.let { web.evaluateJavascript("location.hash='';location.hash='$it'", null) }
    }

    /** Called from the page as window.AppBars: colours the strips behind the status and navigation bars
     *  to match the chosen background, with light or dark bar icons to suit. */
    inner class Bars {
        @JavascriptInterface
        fun setBackground(r: Int, g: Int, b: Int) = runOnUiThread {
            val c = Color.rgb(r, g, b)
            web.setBackgroundColor(c); (web.parent as? FrameLayout)?.setBackgroundColor(c)
            val light = (0.299 * r + 0.587 * g + 0.114 * b) > 140
            WindowInsetsControllerCompat(window, window.decorView).apply {
                isAppearanceLightStatusBars = light
                isAppearanceLightNavigationBars = light
            }
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    // Leaving the app saves the room in progress and pauses the sound.
    override fun onPause() { web.evaluateJavascript("window.__pause&&window.__pause()", null); web.onPause(); super.onPause() }
    override fun onResume() { super.onResume(); web.onResume() }
}
