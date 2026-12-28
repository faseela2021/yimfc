package org.yimfc.attendance;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

/** Shows the attendance screens, which are web files packed inside the app. */
public class MainActivity extends Activity {
    /** Reserved by Google for files packed inside an app, so it never reaches a real website. */
    private static final String HOST = "appassets.androidplatform.net";

    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        web.setWebViewClient(new PackedFiles());

        FrameLayout frame = new FrameLayout(this);
        // Keeps the page clear of the status bar, the navigation bar and the keyboard.
        frame.setFitsSystemWindows(true);
        frame.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(frame);
        web.loadUrl("https://" + HOST + "/index.html");
    }

    @Override
    protected void onDestroy() {
        ((ViewGroup) web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }

    private class PackedFiles extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (!HOST.equals(url.getHost())) return null;
            String path = url.getPath() == null ? "" : url.getPath().replaceFirst("^/", "");
            try {
                return new WebResourceResponse(typeOf(path), "utf-8", getAssets().open(path));
            } catch (IOException missing) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                        Collections.<String, String>emptyMap(),
                        new ByteArrayInputStream(new byte[0]));
            }
        }

        /** Links to the club website open in the phone's browser. */
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, String address) {
            Uri url = Uri.parse(address);
            if (HOST.equals(url.getHost())) return false;
            if (!"https".equals(url.getScheme())) return true;
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, url));
            } catch (ActivityNotFoundException noBrowser) {
                // Nothing on the phone can open links, so there is nothing to do.
            }
            return true;
        }
    }

    private static String typeOf(String path) {
        if (path.endsWith(".html")) return "text/html";
        // Browsers refuse to run a module script served as any other type.
        if (path.endsWith(".js")) return "text/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".png")) return "image/png";
        return "application/octet-stream";
    }
}
