package br.com.vitra.qualidade.teste;

import android.content.ContentValues;
import android.content.ContentResolver;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.JSObject;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.OutputStream;

@CapacitorPlugin(name="VitraPdfExport")
public class VitraPdfExport extends Plugin {
    @PluginMethod public void savePdf(PluginCall call) {
        String name = call.getString("filename"), payload = call.getString("base64");
        if (name == null || !name.matches("VITRA-degrana-(caixa|contentor)-[0-9-]{6,10}\\.pdf")
              || payload == null || payload.length() > 15000000) {
            call.reject("PDF inválido.");
            return;
        }
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            call.reject("Salvamento direto requer Android 10 ou superior.");
            return;
        }
        Uri uri = null;
        ContentResolver resolver = getContext().getContentResolver();
        try {
            byte[] bytes = Base64.decode(payload, Base64.DEFAULT);
            if (bytes.length < 8 || bytes[0] != 37 || bytes[1] != 80 || bytes[2] != 68 || bytes[3] != 70 || bytes[4] != 45)
                throw new IllegalArgumentException("Arquivo não é um PDF.");
            ContentValues values = new ContentValues();
            values.put(MediaStore.Downloads.DISPLAY_NAME, name);
            values.put(MediaStore.Downloads.MIME_TYPE, "application/pdf");
            values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/VITRA");
            values.put(MediaStore.Downloads.IS_PENDING, 1);
            uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
            if (uri == null) throw new java.io.IOException("Não foi possível criar arquivo.");
            try (OutputStream out = resolver.openOutputStream(uri, "w")) {
                if (out == null) throw new java.io.IOException("Arquivo inacessível.");
                out.write(bytes);
                out.flush();
            }
            ContentValues done = new ContentValues();
            done.put(MediaStore.Downloads.IS_PENDING, 0);
            if (resolver.update(uri, done, null, null) != 1) throw new java.io.IOException("Arquivo não finalizado.");
            JSObject result = new JSObject();
            result.put("saved", true);
            result.put("filename", name);
            result.put("directory", "Downloads/VITRA");
            call.resolve(result);
        } catch (Exception e) {
            if (uri != null) try { resolver.delete(uri, null, null); } catch (Exception ignored) {}
            call.reject("Não foi possível salvar o PDF em Downloads/VITRA.", e);
        }
    }
}
