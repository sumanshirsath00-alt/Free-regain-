package com.regainstudy.app

import android.accessibilityservice.AccessibilityService
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.Toast

class StudyBlockerService : AccessibilityService() {

    private var lastBlockedTimestamp = 0L
    private val mainHandler = Handler(Looper.getMainLooper())

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        val packageName = event?.packageName?.toString() ?: return

        val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val focusActive = prefs.getBoolean(KEY_FOCUS_ACTIVE, false)
        val blockYoutube = prefs.getBoolean(KEY_BLOCK_YOUTUBE, true)
        val blockShorts = prefs.getBoolean(KEY_BLOCK_SHORTS, true)
        val blockInstagram = prefs.getBoolean(KEY_BLOCK_INSTAGRAM, true)

        if (!focusActive) return

        when (packageName) {
            "com.instagram.android" -> {
                if (blockInstagram) {
                    blockCurrentScreen("Instagram blocked during your Regain Study session")
                }
            }

            "com.zhiliaoapp.musically", "com.ss.android.ugc.trill" -> {
                if (blockShorts) {
                    blockCurrentScreen("Short-form feeds blocked during your Regain Study session")
                }
            }

            "com.google.android.youtube" -> {
                if (blockYoutube) {
                    blockCurrentScreen("YouTube blocked during your Regain Study session")
                } else if (blockShorts) {
                    val root = rootInActiveWindow ?: return
                    if (isYouTubeShortsVisible(root)) {
                        blockCurrentScreen("YouTube Shorts blocked — stay in study mode")
                    }
                }
            }
        }
    }

    private fun isYouTubeShortsVisible(root: AccessibilityNodeInfo): Boolean {
        val shortsViewIds = listOf(
            "com.google.android.youtube:id/reel_watch_fragment_root",
            "com.google.android.youtube:id/reel_player_page_container",
            "com.google.android.youtube:id/shorts_player_container",
            "com.google.android.youtube:id/reel_recycler"
        )
        for (viewId in shortsViewIds) {
            val matches = root.findAccessibilityNodeInfosByViewId(viewId)
            if (!matches.isNullOrEmpty()) {
                return true
            }
        }
        return false
    }

    private fun blockCurrentScreen(message: String) {
        val now = System.currentTimeMillis()
        if (now - lastBlockedTimestamp < 1200L) return
        lastBlockedTimestamp = now

        performGlobalAction(GLOBAL_ACTION_BACK)
        mainHandler.post {
            Toast.makeText(applicationContext, message, Toast.LENGTH_SHORT).show()
        }
    }

    override fun onInterrupt() {
        // No-op
    }

    companion object {
        const val PREFS_NAME = "regain_study_blocker_prefs"
        const val KEY_FOCUS_ACTIVE = "focus_active"
        const val KEY_BLOCK_YOUTUBE = "block_youtube"
        const val KEY_BLOCK_SHORTS = "block_shorts"
        const val KEY_BLOCK_INSTAGRAM = "block_instagram"
    }
}
