package com.luxconvergence.synergy.test;

// Only bundled assets may load inside the bridge-enabled WebView.
final class StudioFiles {
    static String assetType(String path) {
        if (path == null) return null;
        switch (path) {
            case "/": case "/index.html": return "text/html";
            case "/app.js": case "/constructions.js": case "/cymatics.js":
            case "/ask-forma.js": case "/manual.js": case "/sections.js": case "/vector-import.js": case "/geometry-lab.js":
                return "text/javascript";
            case "/style.css": return "text/css";
            case "/manifest.webmanifest": return "application/manifest+json";
            case "/forma-sacra-icon.svg": return "image/svg+xml";
            case "/forma-sacra-icon-180.png": case "/forma-sacra-icon-192.png":
            case "/forma-sacra-icon-512.png": return "image/png";
            default: return null;
        }
    }

    static String exportType(String filename) {
        if (filename == null) return null;
        switch (filename) {
            case "forma-sacra.svg": case "forma-sacra-stencil.svg": return "image/svg+xml";
            case "forma-sacra.pdf": case "forma-sacra-scale-test.pdf": case "forma-sacra-paper-net.pdf": return "application/pdf";
            case "forma-sacra.dxf": return "image/vnd.dxf";
            case "drawing.formasacra": return "application/vnd.synergy+json";
            case "forma-sacra-library.json": return "application/json";
            default: return null;
        }
    }
}
