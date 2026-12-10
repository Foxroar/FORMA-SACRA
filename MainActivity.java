package com.luxconvergence.synergy.test;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final int OPEN = 1;
    private static final int SAVE = 2;

    private ValueCallback<Uri[]> fileChooser;
    private String pendingExport;

    @Override
    public void onCreate(Bundle savedState) {
        super.onCreate(savedState);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(13, 11, 19));
        WebView web = new WebView(this);
        web.setBackgroundColor(Color.rgb(13, 11, 19));
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets safe = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
            }
            return insets;
        });
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.addJavascriptInterface(new ExportBridge(), "SynergyAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String path = uri.getPath();
                if ("/".equals(path)) path = "/index.html";
                String mime = path == null ? null : assetType(path);
                if (isLocal(uri) && mime != null) {
                    try {
                        return new WebResourceResponse(mime, "UTF-8",
                            getAssets().open("web" + path));
                    } catch (IOException missingAsset) {
                        // The request falls through to the offline response below.
                    }
                }
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                    Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (isLocal(uri)) return false;
                if (request.isForMainFrame() && "https".equals(uri.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); }
                    catch (android.content.ActivityNotFoundException unavailable) { show("No browser available"); }
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (fileChooser != null) fileChooser.onReceiveValue(null);
                fileChooser = callback;
                Intent picker = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try { startActivityForResult(picker, OPEN); }
                catch (android.content.ActivityNotFoundException unavailable) {
                    fileChooser.onReceiveValue(null);
                    fileChooser = null;
                    show("No file picker available");
                }
                return true;
            }
        });
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        root.requestApplyInsets();
        web.loadUrl("https://" + HOST + "/index.html");
    }

    private static boolean isLocal(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost()) && uri.getPort() == -1;
    }

    private static String assetType(String path) {
        switch (path) {
            case "/index.html": return "text/html";
            case "/app.js":
            case "/constructions.js":
            case "/cymatics.js":
            case "/manual.js": return "text/javascript";
            case "/style.css": return "text/css";
            case "/manifest.webmanifest": return "application/manifest+json";
            case "/forma-sacra-icon.svg": return "image/svg+xml";
            case "/forma-sacra-icon-180.png":
            case "/forma-sacra-icon-192.png":
            case "/forma-sacra-icon-512.png": return "image/png";
            default: return null;
        }
    }

    public final class ExportBridge {
        @JavascriptInterface
        public void save(String filename, String data) {
            if (data == null || data.length() > 100_000_000) {
                show("This export is too large to save");
                return;
            }
            if ("forma-sacra.png".equals(filename)) {
                savePng(data);
                return;
            }
            String mime;
            if ("forma-sacra.svg".equals(filename)) mime = "image/svg+xml";
            else if ("forma-sacra.pdf".equals(filename) || "forma-sacra-scale-test.pdf".equals(filename)) mime = "application/pdf";
            else if ("forma-sacra.dxf".equals(filename)) mime = "image/vnd.dxf";
            else if ("drawing.formasacra".equals(filename)) mime = "application/octet-stream";
            else return;
            runOnUiThread(() -> {
                if (pendingExport != null) return;
                pendingExport = data;
                Intent picker = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType(mime)
                    .putExtra(Intent.EXTRA_TITLE, filename);
                try { startActivityForResult(picker, SAVE); }
                catch (android.content.ActivityNotFoundException unavailable) {
                    pendingExport = null;
                    show("No file picker available");
                }
            });
        }
    }

    private void savePng(String data) {
        Uri entry = null;
        try {
            ContentValues metadata = new ContentValues();
            metadata.put(MediaStore.Images.Media.DISPLAY_NAME, "Forma-Sacra-" + System.currentTimeMillis() + ".png");
            metadata.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
            metadata.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Forma Sacra");
            metadata.put(MediaStore.Images.Media.IS_PENDING, 1);
            entry = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, metadata);
            if (entry == null) throw new IOException("Unable to create media entry");
            writeExport(entry, data);
            ContentValues published = new ContentValues();
            published.put(MediaStore.Images.Media.IS_PENDING, 0);
            getContentResolver().update(entry, published, null, null);
            show("PNG saved to Pictures / Forma Sacra");
        } catch (IOException | RuntimeException failure) {
            if (entry != null) getContentResolver().delete(entry, null, null);
            show("Could not save the PNG");
        }
    }

    private void writeExport(Uri destination, String data) throws IOException {
        try (OutputStream stream = getContentResolver().openOutputStream(destination)) {
            if (stream == null) throw new IOException("Unable to open export");
            stream.write(Base64.decode(data, Base64.DEFAULT));
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent intent) {
        super.onActivityResult(request, result, intent);
        if (request == OPEN && fileChooser != null) {
            fileChooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, intent));
            fileChooser = null;
        } else if (request == SAVE) {
            String data = pendingExport;
            pendingExport = null;
            Uri destination = intent == null ? null : intent.getData();
            if (result == RESULT_OK && destination != null && data != null) {
                new Thread(() -> {
                    try { writeExport(destination, data); show("Export saved"); }
                    catch (IOException | RuntimeException failure) { show("Could not save the export"); }
                }, "synergy-export").start();
            }
        }
    }

    private void show(String text) {
        runOnUiThread(() -> Toast.makeText(this, text, Toast.LENGTH_SHORT).show());
    }
}
