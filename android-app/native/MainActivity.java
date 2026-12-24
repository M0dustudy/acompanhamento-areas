package br.com.vitra.qualidade.teste;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle savedInstanceState) {
        registerPlugin(VitraPdfExport.class);
        super.onCreate(savedInstanceState);
    }
}
