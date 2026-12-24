package br.com.vitra.qualidade;
import android.content.Intent;
import android.os.Bundle;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
    private VitraPdfChannel pdf;
    @Override public void onCreate(Bundle savedInstanceState) {
        registerPlugin(VitraPdfExport.class);
        super.onCreate(savedInstanceState);
        if(getBridge()!=null){
            pdf=new VitraPdfChannel(this);
            WebView view=getBridge().getWebView();
            if(pdf.install(view)&&view.getUrl()!=null)view.reload();
        }
    }
    @Override protected void onActivityResult(int requestCode,int resultCode,Intent data){
        if(pdf!=null&&pdf.onActivityResult(requestCode,resultCode,data))return;
        super.onActivityResult(requestCode,resultCode,data);
    }
}

