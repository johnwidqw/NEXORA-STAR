package com.nexorastar.app

import android.Manifest
import android.app.Activity
import android.content.pm.PackageManager
import android.os.Bundle
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.WebResourceRequest
import android.widget.Toast
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat

class MainActivity : Activity() {
    private lateinit var web: WebView
    private var pendingWebPermission: PermissionRequest? = null
    private val mediaPermissionRequest = 4102

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        web = WebView(this)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.mediaPlaybackRequiresUserGesture = true
        web.settings.allowFileAccess = false
        web.settings.allowContentAccess = false
        web.settings.javaScriptCanOpenWindowsAutomatically = false
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val baseHost = android.net.Uri.parse(BuildConfig.BASE_URL).host
                return request.url.scheme != "https" || request.url.host != baseHost
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) {
                runOnUiThread {
                    val requested = request.resources.toSet()
                    val wantsAudio = requested.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)
                    val wantsVideo = requested.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)
                    val missing = mutableListOf<String>()
                    if (wantsAudio && ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) missing.add(Manifest.permission.RECORD_AUDIO)
                    if (wantsVideo && ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) missing.add(Manifest.permission.CAMERA)
                    if (missing.isEmpty()) {
                        request.grant(request.resources)
                    } else {
                        pendingWebPermission?.deny()
                        pendingWebPermission = request
                        ActivityCompat.requestPermissions(this@MainActivity, missing.toTypedArray(), mediaPermissionRequest)
                    }
                }
            }

            override fun onPermissionRequestCanceled(request: PermissionRequest) {
                if (pendingWebPermission == request) pendingWebPermission = null
            }
        }
        setContentView(web)
        if (BuildConfig.BASE_URL.contains("YOUR-DOMAIN")) {
            Toast.makeText(this, "Konfigurasikan NEXORA_BASE_URL saat build", Toast.LENGTH_LONG).show()
        } else {
            web.loadUrl(BuildConfig.BASE_URL)
        }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode != mediaPermissionRequest) return
        val request = pendingWebPermission ?: return
        pendingWebPermission = null
        val granted = permissions.indices.filter { grantResults.getOrNull(it) == PackageManager.PERMISSION_GRANTED }.map { permissions[it] }.toSet()
        val allowedResources = request.resources.filter { resource ->
            (resource == PermissionRequest.RESOURCE_AUDIO_CAPTURE && granted.contains(Manifest.permission.RECORD_AUDIO)) ||
            (resource == PermissionRequest.RESOURCE_VIDEO_CAPTURE && granted.contains(Manifest.permission.CAMERA))
        }.toTypedArray()
        if (allowedResources.isNotEmpty()) request.grant(allowedResources) else request.deny()
    }

    @Deprecated("Deprecated in Android, retained for compatibility")
    override fun onBackPressed() {
        if (::web.isInitialized && web.canGoBack()) web.goBack() else super.onBackPressed()
    }

    override fun onDestroy() {
        pendingWebPermission?.deny()
        pendingWebPermission = null
        if (::web.isInitialized) web.destroy()
        super.onDestroy()
    }
}
