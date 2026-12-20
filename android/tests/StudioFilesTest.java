package com.luxconvergence.synergy.test;

public final class StudioFilesTest {
    private static void check(boolean value, String message) {
        if (!value) throw new AssertionError(message);
    }
    public static void main(String[] args) {
        for (String asset : args)
            check(StudioFiles.assetType("/" + asset) != null, "Missing asset route: " + asset);
        check(StudioFiles.assetType("/android-build.json") == null, "Metadata must not become a route");
        check(StudioFiles.assetType("/../MainActivity.java") == null, "Traversal route");
        check(StudioFiles.assetType(null) == null, "Null route");
        for (String name : new String[]{"forma-sacra.pdf", "forma-sacra-scale-test.pdf", "forma-sacra-paper-net.pdf"})
            check("application/pdf".equals(StudioFiles.exportType(name)), "PDF MIME");
        for (String name : new String[]{"forma-sacra.svg", "forma-sacra-stencil.svg"})
            check("image/svg+xml".equals(StudioFiles.exportType(name)), "SVG MIME");
        check("application/json".equals(StudioFiles.exportType("forma-sacra-library.json")), "Library backup");
        check(StudioFiles.exportType("drawing.formasacra") != null, "Project backup");
        check(StudioFiles.exportType("../../export.pdf") == null, "Arbitrary filename");
        check(StudioFiles.exportType(null) == null, "Null filename");
        System.out.println("Bundled asset routes and export MIME policy passed");
    }
}
