package com.personal.pocketpulse

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.content.ClipboardManager
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.webkit.*
import android.widget.*
import kotlin.concurrent.thread

/**
 * Pocket Pulse for Android: shows the Pocket Pulse web app full screen and keeps a
 * background check running for new transactions and budget alerts.
 */
class MainActivity : Activity() {

    private lateinit var prefs: Prefs
    private var web: WebView? = null
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    /** CSV text waiting for the user to pick where to save it (Export CSV). */
    private var pendingSave: String? = null

    /** Lets the web app save files: Android's WebView can't download the blob links browsers use. */
    inner class Bridge {
        @JavascriptInterface
        fun saveFile(name: String, content: String) {
            runOnUiThread {
                pendingSave = content
                val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "text/csv"
                    putExtra(Intent.EXTRA_TITLE, name)
                }
                try {
                    startActivityForResult(intent, 43)
                } catch (e: Exception) {
                    pendingSave = null
                    Toast.makeText(this@MainActivity, "Can't save files on this device", Toast.LENGTH_LONG).show()
                }
            }
        }
    }

    private val dark get() = (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
    private val bg get() = if (dark) Color.parseColor("#090D0B") else Color.parseColor("#EEF2EF")
    private val card get() = if (dark) Color.parseColor("#131A17") else Color.WHITE
    private val text get() = if (dark) Color.parseColor("#ECF3EF") else Color.parseColor("#0B1411")
    private val muted get() = if (dark) Color.parseColor("#94A39C") else Color.parseColor("#5E6B65")
    private val emerald = Color.parseColor("#059669")

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = Prefs(this)
        Notifier.createChannels(this)
        if (Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
        if (prefs.link == null) showSetup() else showWeb()
    }

    override fun onResume() {
        super.onResume()
        if (prefs.link != null) PollWorker.schedule(this)
    }

    // ---------- First run: paste the web app link ----------

    private fun showSetup(error: String? = null) {
        web = null
        val dp = resources.displayMetrics.density
        fun px(v: Int) = (v * dp).toInt()

        val root = ScrollView(this).apply { setBackgroundColor(bg); isFillViewport = true }
        val col = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            setPadding(px(28), px(48), px(28), px(28))
        }
        root.addView(col)

        col.addView(ImageView(this).apply {
            setImageResource(R.mipmap.ic_launcher)
            layoutParams = LinearLayout.LayoutParams(px(88), px(88))
        })
        col.addView(TextView(this).apply {
            text = "Pocket Pulse"
            textSize = 28f
            setTypeface(typeface, Typeface.BOLD)
            setTextColor(this@MainActivity.text)
            setPadding(0, px(16), 0, px(6))
        })
        col.addView(TextView(this).apply {
            text = "Paste the link of your Pocket Pulse web app (from Google Apps Script). It ends with …/exec?k=…"
            textSize = 15f
            gravity = Gravity.CENTER
            setTextColor(muted)
            setPadding(0, 0, 0, px(20))
        })

        val field = EditText(this).apply {
            hint = "https://script.google.com/macros/s/…/exec?k=…"
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI or InputType.TYPE_TEXT_FLAG_MULTI_LINE
            minLines = 3
            setTextColor(this@MainActivity.text)
            setHintTextColor(muted)
            background = GradientDrawable().apply { cornerRadius = px(14).toFloat(); setColor(card); setStroke(px(1), Color.parseColor("#22000000")) }
            setPadding(px(14), px(12), px(14), px(12))
            (getSystemService(CLIPBOARD_SERVICE) as ClipboardManager).primaryClip?.getItemAt(0)?.text?.toString()
                ?.let { Prefs.normalise(it) }?.let { setText(it) }
        }
        col.addView(field, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))

        val status = TextView(this).apply {
            textSize = 14f
            setTextColor(Color.parseColor("#DC2626"))
            setPadding(0, px(10), 0, 0)
            text = error ?: ""
        }
        col.addView(status)

        val button = Button(this).apply {
            text = "Connect"
            isAllCaps = false
            textSize = 17f
            setTextColor(Color.WHITE)
            background = GradientDrawable().apply { cornerRadius = px(14).toFloat(); setColor(emerald) }
        }
        col.addView(button, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, px(54)).apply { topMargin = px(18) })

        button.setOnClickListener {
            val link = Prefs.normalise(field.text.toString())
            if (link == null) {
                status.text = "That doesn't look like the web app link. It should start with https://script.google.com and contain ?k="
                return@setOnClickListener
            }
            button.isEnabled = false
            button.text = "Checking…"
            status.text = ""
            thread {
                val ok = try {
                    val c = java.net.URL(Uri.parse(link).buildUpon().appendQueryParameter("action", "ping").build().toString())
                        .openConnection() as java.net.HttpURLConnection
                    c.connectTimeout = 20000; c.readTimeout = 30000
                    c.inputStream.bufferedReader().use { it.readText() }.contains("\"ok\":true")
                } catch (e: Exception) { false }
                runOnUiThread {
                    if (ok) {
                        prefs.link = link
                        prefs.lastAlertTime = 0L
                        PollWorker.schedule(this)
                        showWeb()
                    } else {
                        button.isEnabled = true
                        button.text = "Connect"
                        status.text = "Couldn't reach it. Check the link, that the web app is deployed with access \"Anyone\", and your internet."
                    }
                }
            }
        }
        setContentView(root)
    }

    // ---------- Main: the web app ----------

    @SuppressLint("SetJavaScriptEnabled")
    private fun showWeb() {
        val view = WebView(this).apply {
            setBackgroundColor(bg)
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.loadWithOverviewMode = true
            settings.useWideViewPort = true
            settings.mediaPlaybackRequiresUserGesture = true
            CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)
            addJavascriptInterface(Bridge(), "PocketPulseAndroid")

            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(v: WebView, req: WebResourceRequest): Boolean {
                    val host = req.url.host ?: return false
                    val inside = host.endsWith("script.google.com") || host.endsWith("googleusercontent.com") ||
                        host.endsWith("accounts.google.com")
                    if (inside) return false
                    // Photos (Drive links) and anything else open in the browser.
                    runCatching { startActivity(Intent(Intent.ACTION_VIEW, req.url)) }
                    return true
                }

                override fun onReceivedError(v: WebView, req: WebResourceRequest, err: WebResourceError) {
                    if (req.isForMainFrame) {
                        v.loadData(
                            "<html><body style='font-family:sans-serif;padding:40px;background:#${Integer.toHexString(bg).substring(2)};color:#${Integer.toHexString(text).substring(2)}'>" +
                                "<h2>Can't connect</h2><p>Check your internet connection, then press Back ▸ Reload.</p></body></html>",
                            "text/html", "utf-8"
                        )
                    }
                }
            }
            webChromeClient = object : WebChromeClient() {
                // Photo attachments (accept=image/*) and CSV imports.
                override fun onShowFileChooser(v: WebView, cb: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                    fileCallback?.onReceiveValue(null)
                    fileCallback = cb
                    val wantsCsv = params.acceptTypes.any { it.contains("csv") || it == "text/plain" }
                    // ".csv" isn't a MIME type, so the default picker would grey every file out: ask for any file instead.
                    val intent = if (wantsCsv) Intent(Intent.ACTION_GET_CONTENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = "*/*"
                        putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("text/csv", "text/comma-separated-values", "text/plain",
                            "application/csv", "application/vnd.ms-excel", "application/octet-stream"))
                    } else params.createIntent()
                    return try {
                        startActivityForResult(intent, 42); true
                    } catch (e: Exception) {
                        fileCallback = null; false
                    }
                }
            }
            loadUrl(prefs.link!!)
        }
        web = view
        setContentView(view)
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == 42) {
            fileCallback?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data))
            fileCallback = null
        }
        if (requestCode == 43) {
            val content = pendingSave
            pendingSave = null
            val uri = data?.data
            if (resultCode == RESULT_OK && uri != null && content != null) {
                val ok = runCatching {
                    contentResolver.openOutputStream(uri)?.use { it.write(content.toByteArray(Charsets.UTF_8)) } != null
                }.getOrDefault(false)
                Toast.makeText(this, if (ok) "CSV saved" else "Couldn't save the file", Toast.LENGTH_SHORT).show()
            }
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        val w = web
        when {
            w == null -> super.onBackPressed()
            w.canGoBack() -> w.goBack()
            else -> AlertDialog.Builder(this)
                .setTitle("Pocket Pulse")
                .setItems(arrayOf("Reload", "Change web app link", "Close app")) { _, which ->
                    when (which) {
                        0 -> w.reload()
                        1 -> showSetup()
                        2 -> finish()
                    }
                }
                .show()
        }
    }
}
