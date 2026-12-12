package org.readinessatlas.demo;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String ORIGIN = "https://" + HOST;
    private static final Set<String> PAGES = new HashSet<>(Arrays.asList("/", "/community", "/field", "/planner", "/offline", "/evidence"));
    private static final int LOCATION = 1;
    private static final int OPEN_FILE = 2;
    private static final int SAVE_FILE = 3;
    private static final String CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
        + "img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";

    private WebView web;
    private GeolocationPermissions.Callback pendingLocation;
    private ValueCallback<Uri[]> pendingFile;
    private byte[] pendingSave;

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(0xfff3f7f5);
        setContentView(web);
        web.setOnApplyWindowInsetsListener((view, insets) -> {
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                var bars = insets.getInsets(android.view.WindowInsets.Type.systemBars() | android.view.WindowInsets.Type.displayCutout());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            }
            return insets;
        });
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setGeolocationEnabled(true);
        settings.setSupportMultipleWindows(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.addJavascriptInterface(new AtlasActions(), "AtlasAndroid");
        web.setWebViewClient(new LocalPages());
        web.setWebChromeClient(new NativePrompts());
        if (state == null || web.restoreState(state) == null) web.loadUrl(ORIGIN + "/community");
    }

    private boolean local(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost())
            && uri.getPort() == -1 && uri.getUserInfo() == null;
    }

    private final class LocalPages extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            String path = uri.getPath();
            if (!local(uri) || !"GET".equals(request.getMethod()) || path == null
                    || path.contains("..") || !path.matches("/[A-Za-z0-9_/.-]*")) return missing();
            if (PAGES.contains(path)) path = "/index.html";
            String mime = mime(path);
            try {
                return new WebResourceResponse(mime, mime.startsWith("font/") || mime.startsWith("image/") ? null : "UTF-8",
                    200, "OK", headers(),
                    getAssets().open(path.substring(1)));
            } catch (IOException unavailable) {
                return missing();
            }
        }

        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (local(uri) && PAGES.contains(uri.getPath())) return false;
            if (!request.isForMainFrame() || !request.hasGesture()) return true;
            if ("tel:112".equals(uri.toString())) open(new Intent(Intent.ACTION_DIAL, uri), "Dialer unavailable. The emergency number is 112.");
            else if ("https".equals(uri.getScheme()) && !local(uri)) open(new Intent(Intent.ACTION_VIEW, uri), "No browser is available.");
            return true;
        }
    }

    private final class NativePrompts extends WebChromeClient {
        @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
            if (!ORIGIN.equals(origin) || pendingLocation != null) { callback.invoke(origin, false, false); return; }
            if (hasLocation()) { callback.invoke(origin, true, false); return; }
            pendingLocation = callback;
            requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, LOCATION);
        }

        @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (pendingFile != null) pendingFile.onReceiveValue(null);
            pendingFile = callback;
            Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE);
            try { startActivityForResult(intent, OPEN_FILE); }
            catch (ActivityNotFoundException e) { pendingFile = null; callback.onReceiveValue(null); }
            return true;
        }
    }

    private final class AtlasActions {
        @JavascriptInterface public void share(String text) {
            if (text == null || text.length() > 5000) return;
            runOnUiThread(() -> open(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain")
                .putExtra(Intent.EXTRA_TEXT, text), "Share village card"), "Sharing is unavailable."));
        }

        @JavascriptInterface public void printPage(String paper) {
            runOnUiThread(() -> {
                PrintManager manager = getSystemService(PrintManager.class);
                if (manager == null) { message("Printing is unavailable."); return; }
                var size = "A5".equals(paper) ? PrintAttributes.MediaSize.ISO_A5 : PrintAttributes.MediaSize.ISO_A4;
                manager.print("Readiness Atlas village card", web.createPrintDocumentAdapter("Readiness Atlas village card"),
                    new PrintAttributes.Builder().setMediaSize(size).build());
            });
        }

        @JavascriptInterface public void saveJson(String name, String content) {
            if (name == null || !name.matches("[A-Za-z0-9._-]{1,90}\\.json") || content == null || content.length() > 5_000_000) return;
            runOnUiThread(() -> saveDocument(name, content.getBytes(StandardCharsets.UTF_8)));
        }

        @JavascriptInterface public void saveMap(String name) {
            if (name == null || !name.matches("ghatal-v[0-9]{1,3}\\.json")) return;
            runOnUiThread(() -> {
                try (InputStream data = getAssets().open("regions/" + name); ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
                    byte[] buffer = new byte[8192];
                    int size;
                    while ((size = data.read(buffer)) != -1) bytes.write(buffer, 0, size);
                    saveDocument(name, bytes.toByteArray());
                } catch (IOException e) { message("The map file is unavailable."); }
            });
        }
    }

    private void saveDocument(String name, byte[] bytes) {
        if (pendingSave != null) return;
        pendingSave = bytes;
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json")
            .addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE, name);
        try { startActivityForResult(intent, SAVE_FILE); }
        catch (ActivityNotFoundException e) { pendingSave = null; message("A file picker is unavailable."); }
    }

    private boolean hasLocation() {
        return checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    @Override public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        if (requestCode == LOCATION && pendingLocation != null) {
            pendingLocation.invoke(ORIGIN, hasLocation(), false);
            pendingLocation = null;
        }
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == OPEN_FILE && pendingFile != null) {
            pendingFile.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
            pendingFile = null;
        }
        if (request == SAVE_FILE) {
            byte[] bytes = pendingSave;
            pendingSave = null;
            if (result != RESULT_OK || data == null || data.getData() == null || bytes == null) return;
            try (OutputStream out = getContentResolver().openOutputStream(data.getData())) {
                if (out == null) throw new IOException("No output stream.");
                out.write(bytes);
                message("File saved.");
            } catch (IOException e) { message("The file could not be saved."); }
        }
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        web.saveState(state);
    }

    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    private void open(Intent intent, String fallback) {
        try { startActivity(intent); } catch (ActivityNotFoundException e) { message(fallback); }
    }

    private void message(String text) { Toast.makeText(this, text, Toast.LENGTH_LONG).show(); }

    private static String mime(String path) {
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".js")) return "text/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".woff2")) return "font/woff2";
        if (path.endsWith(".ttf")) return "font/ttf";
        if (path.endsWith(".svg")) return "image/svg+xml";
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".webmanifest")) return "application/manifest+json";
        return "application/json";
    }

    private static Map<String, String> headers() {
        Map<String, String> headers = new HashMap<>();
        headers.put("Content-Security-Policy", CSP);
        headers.put("Permissions-Policy", "geolocation=(self)");
        headers.put("X-Content-Type-Options", "nosniff");
        headers.put("Cache-Control", "no-store");
        return headers;
    }

    private static WebResourceResponse missing() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }
}
