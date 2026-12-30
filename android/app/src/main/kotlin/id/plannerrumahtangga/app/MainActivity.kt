package id.plannerrumahtangga.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.app.DownloadManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.PermissionRequest
import android.webkit.URLUtil
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat

class MainActivity : Activity() {

  companion object {
    private const val PREFS_NAME = "planner_prefs"
    private const val KEY_SERVER_URL = "server_url"
    private const val DEFAULT_PRODUCTION_URL = "https://zaky-house-planner.vercel.app"
    private const val REQ_AUDIO_PERM = 2001
  }

  private lateinit var rootContainer: FrameLayout
  private lateinit var webView: WebView
  private lateinit var progressBar: ProgressBar
  private lateinit var setupOverlay: ScrollView
  private lateinit var urlInput: EditText
  private lateinit var statusHintText: TextView

  private var pendingAudioRequest: PermissionRequest? = null

  @SuppressLint("SetJavaScriptEnabled")
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)

    rootContainer = FrameLayout(this).apply {
      setBackgroundColor(Color.parseColor("#F7F6F1"))
    }

    webView = WebView(this).apply {
      layoutParams = FrameLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.MATCH_PARENT
      )
      setBackgroundColor(Color.parseColor("#F7F6F1"))
      overScrollMode = View.OVER_SCROLL_NEVER
    }

    configureWebView(webView)

    progressBar = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
      layoutParams = FrameLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        10
      )
      max = 100
      visibility = View.GONE
    }

    setupOverlay = buildSetupOverlay()

    rootContainer.addView(webView)
    rootContainer.addView(progressBar)
    rootContainer.addView(setupOverlay)
    setContentView(rootContainer)

    val savedUrl = getSavedUrl()?.takeIf { it.isNotBlank() } ?: DEFAULT_PRODUCTION_URL
    if (getSavedUrl().isNullOrBlank()) {
      saveUrl(DEFAULT_PRODUCTION_URL)
    }
    loadAppUrl(savedUrl)
  }

  override fun onPause() {
    super.onPause()
    CookieManager.getInstance().flush()
  }

  override fun onStop() {
    super.onStop()
    CookieManager.getInstance().flush()
  }

  @SuppressLint("SetJavaScriptEnabled")
  private fun configureWebView(wv: WebView) {
    CookieManager.getInstance().setAcceptCookie(true)
    CookieManager.getInstance().setAcceptThirdPartyCookies(wv, true)

    wv.settings.apply {
      javaScriptEnabled = true
      domStorageEnabled = true
      databaseEnabled = true
      allowFileAccess = true
      mediaPlaybackRequiresUserGesture = false
      useWideViewPort = true
      loadWithOverviewMode = true
      mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
      userAgentString = "$userAgentString PlannerRumahTanggaAndroid/1.1"
    }

    wv.webViewClient = object : WebViewClient() {
      override fun onPageFinished(view: WebView?, url: String?) {
        super.onPageFinished(view, url)
        progressBar.visibility = View.GONE
        CookieManager.getInstance().flush()
      }

      override fun shouldOverrideUrlLoading(
        view: WebView?,
        request: WebResourceRequest?
      ): Boolean {
        val targetUri = request?.url ?: return false
        val scheme = targetUri.scheme ?: return false
        val host = targetUri.host?.lowercase() ?: ""
        if (host == "wa.me" || host == "api.whatsapp.com") {
          return try {
            startActivity(Intent(Intent.ACTION_VIEW, targetUri))
            true
          } catch (_: Exception) {
            false
          }
        }
        if (scheme == "http" || scheme == "https") {
          return false
        }
        return try {
          startActivity(Intent(Intent.ACTION_VIEW, targetUri))
          true
        } catch (_: Exception) {
          false
        }
      }

      override fun onReceivedError(
        view: WebView?,
        request: WebResourceRequest?,
        error: WebResourceError?
      ) {
        if (request?.isForMainFrame == true) {
          progressBar.visibility = View.GONE
          showSetupScreen(
            "Tidak dapat terhubung ke server (${error?.description ?: "periksa koneksi internet Anda"}). Ketuk Coba Lagi atau ubah alamat server."
          )
        }
      }
    }

    wv.webChromeClient = object : WebChromeClient() {
      override fun onProgressChanged(view: WebView?, newProgress: Int) {
        if (newProgress in 1..99) {
          progressBar.visibility = View.VISIBLE
          progressBar.progress = newProgress
        } else {
          progressBar.visibility = View.GONE
        }
      }

      override fun onPermissionRequest(request: PermissionRequest?) {
        if (request == null) return
        val wantsAudio = request.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)
        if (!wantsAudio) {
          request.deny()
          return
        }

        val hasAudio = ContextCompat.checkSelfPermission(
          this@MainActivity,
          Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED

        if (hasAudio) {
          runOnUiThread { request.grant(request.resources) }
        } else {
          pendingAudioRequest = request
          ActivityCompat.requestPermissions(
            this@MainActivity,
            arrayOf(Manifest.permission.RECORD_AUDIO),
            REQ_AUDIO_PERM
          )
        }
      }
    }

    wv.setDownloadListener { url, userAgent, contentDisposition, mimetype, _ ->
      if (url.startsWith("data:")) {
        saveBase64DataUrl(url)
        return@setDownloadListener
      }
      try {
        val fileName = URLUtil.guessFileName(url, contentDisposition, mimetype)
        val dmRequest = DownloadManager.Request(Uri.parse(url)).apply {
          setMimeType(mimetype)
          addRequestHeader("User-Agent", userAgent)
          setTitle(fileName)
          setDescription("Mengunduh file dari Rumah Zaky Planner")
          setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
          setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName)
        }
        val dm = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
        dm.enqueue(dmRequest)
        Toast.makeText(this, "Mengunduh $fileName...", Toast.LENGTH_SHORT).show()
      } catch (_: Exception) {
        Toast.makeText(this, "Gagal mengunduh file.", Toast.LENGTH_SHORT).show()
      }
    }
  }

  private fun saveBase64DataUrl(dataUrl: String) {
    try {
      val commaIdx = dataUrl.indexOf(',')
      if (commaIdx <= 0) return
      val base64Data = dataUrl.substring(commaIdx + 1)
      val bytes = Base64.decode(base64Data, Base64.DEFAULT)
      val fileName = "menu-5-hari-${System.currentTimeMillis()}.png"

      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        val values = ContentValues().apply {
          put(MediaStore.Downloads.DISPLAY_NAME, fileName)
          put(MediaStore.Downloads.MIME_TYPE, "image/png")
          put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
        }
        val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
        if (uri != null) {
          contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
          Toast.makeText(this, "Poster disimpan ke Download ($fileName)", Toast.LENGTH_LONG).show()
          return
        }
      }
      @Suppress("DEPRECATION")
      val dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
      dir.mkdirs()
      val outFile = java.io.File(dir, fileName)
      outFile.writeBytes(bytes)
      Toast.makeText(this, "Poster disimpan ke Download ($fileName)", Toast.LENGTH_LONG).show()
    } catch (_: Exception) {
      Toast.makeText(this, "Gagal menyimpan gambar poster.", Toast.LENGTH_SHORT).show()
    }
  }

  override fun onRequestPermissionsResult(
    requestCode: Int,
    permissions: Array<out String>,
    grantResults: IntArray
  ) {
    super.onRequestPermissionsResult(requestCode, permissions, grantResults)
    if (requestCode == REQ_AUDIO_PERM) {
      val req = pendingAudioRequest
      pendingAudioRequest = null
      if (req != null) {
        if (grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
          req.grant(req.resources)
        } else {
          req.deny()
        }
      }
    }
  }

  private fun buildSetupOverlay(): ScrollView {
    val dp = resources.displayMetrics.density
    fun px(v: Int) = (v * dp).toInt()

    val scroll = ScrollView(this).apply {
      layoutParams = FrameLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.MATCH_PARENT
      )
      setBackgroundColor(Color.parseColor("#F7F6F1"))
      isFillViewport = true
      visibility = View.GONE
    }

    val wrapper = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      setPadding(px(22), px(32), px(22), px(32))
    }

    val cardBg = GradientDrawable().apply {
      setColor(Color.WHITE)
      cornerRadius = px(24).toFloat()
      setStroke(px(1), Color.parseColor("#E2E5DC"))
    }

    val card = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      background = cardBg
      setPadding(px(22), px(24), px(22), px(24))
      layoutParams = LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT
      )
    }

    val title = TextView(this).apply {
      text = "Rumah Zaky Planner"
      textSize = 22f
      setTypeface(Typeface.SERIF, Typeface.BOLD)
      setTextColor(Color.parseColor("#1E2822"))
    }

    statusHintText = TextView(this).apply {
      text = "Terhubung ke server utama Rumah Zaky Planner."
      textSize = 13f
      setTextColor(Color.parseColor("#5D6A62"))
      setPadding(0, px(6), 0, px(16))
    }

    val inputBg = GradientDrawable().apply {
      setColor(Color.parseColor("#FAF9F5"))
      cornerRadius = px(14).toFloat()
      setStroke(px(1), Color.parseColor("#D4DCD3"))
    }

    urlInput = EditText(this).apply {
      background = inputBg
      setPadding(px(14), px(12), px(14), px(12))
      hint = DEFAULT_PRODUCTION_URL
      setText(getSavedUrl() ?: DEFAULT_PRODUCTION_URL)
      textSize = 14f
      setTextColor(Color.parseColor("#1E2822"))
      isSingleLine = true
    }

    val primaryBtnBg = GradientDrawable().apply {
      setColor(Color.parseColor("#3D6B52"))
      cornerRadius = px(99).toFloat()
    }

    val openBtn = Button(this).apply {
      text = "Simpan & Buka Aplikasi"
      background = primaryBtnBg
      setTextColor(Color.WHITE)
      isAllCaps = false
      textSize = 14f
      setTypeface(null, Typeface.BOLD)
      val lp = LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT
      )
      lp.topMargin = px(14)
      layoutParams = lp
      setOnClickListener {
        val normalized = normalizeUrl(urlInput.text.toString())
        if (normalized == null) {
          Toast.makeText(
            this@MainActivity,
            "Masukkan alamat URL yang valid (misal https://zaky-house-planner.vercel.app)",
            Toast.LENGTH_SHORT
          ).show()
          return@setOnClickListener
        }
        saveUrl(normalized)
        loadAppUrl(normalized)
      }
    }

    val softBtnBg = GradientDrawable().apply {
      setColor(Color.parseColor("#E7EFE9"))
      cornerRadius = px(99).toFloat()
    }

    val prodPresetBtn = Button(this).apply {
      text = "Pakai Server Utama (Vercel)"
      background = softBtnBg
      setTextColor(Color.parseColor("#284B38"))
      isAllCaps = false
      textSize = 12.5f
      setTypeface(null, Typeface.BOLD)
      val lp = LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT
      )
      lp.topMargin = px(10)
      layoutParams = lp
      setOnClickListener {
        urlInput.setText(DEFAULT_PRODUCTION_URL)
        saveUrl(DEFAULT_PRODUCTION_URL)
        loadAppUrl(DEFAULT_PRODUCTION_URL)
      }
    }

    card.addView(title)
    card.addView(statusHintText)
    card.addView(urlInput)
    card.addView(openBtn)
    card.addView(prodPresetBtn)
    wrapper.addView(card)
    scroll.addView(wrapper)
    return scroll
  }

  private fun normalizeUrl(raw: String): String? {
    val trimmed = raw.trim()
    if (trimmed.isEmpty()) return null
    val withScheme =
      if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
        trimmed
      } else if (trimmed.startsWith("192.168.") || trimmed.startsWith("10.") || trimmed.startsWith("172.")) {
        "http://$trimmed"
      } else {
        "https://$trimmed"
      }
    return withScheme.trimEnd('/')
  }

  private fun getSavedUrl(): String? {
    return getSharedPreferences(PREFS_NAME, MODE_PRIVATE).getString(KEY_SERVER_URL, null)
  }

  private fun saveUrl(url: String) {
    getSharedPreferences(PREFS_NAME, MODE_PRIVATE)
      .edit()
      .putString(KEY_SERVER_URL, url)
      .apply()
  }

  private fun showSetupScreen(hint: String) {
    statusHintText.text = hint
    urlInput.setText(getSavedUrl() ?: DEFAULT_PRODUCTION_URL)
    setupOverlay.visibility = View.VISIBLE
  }

  private fun loadAppUrl(url: String) {
    setupOverlay.visibility = View.GONE
    webView.loadUrl(url)
  }

  @Suppress("DEPRECATION")
  override fun onBackPressed() {
    if (setupOverlay.visibility == View.VISIBLE) {
      finish()
      return
    }
    if (webView.canGoBack()) {
      webView.goBack()
      return
    }
    AlertDialog.Builder(this)
      .setTitle("Rumah Zaky Planner")
      .setMessage("Pilih tindakan yang diinginkan:")
      .setPositiveButton("Keluar") { _, _ -> finish() }
      .setNeutralButton("Ganti Server") { _, _ ->
        showSetupScreen("Ubah alamat server website Anda:")
      }
      .setNegativeButton("Batal", null)
      .show()
  }
}
