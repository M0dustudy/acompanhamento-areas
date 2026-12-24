package br.com.vitra.qualidade;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.webkit.WebView;
import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import org.json.JSONObject;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Collections;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

/** Native PDF-only export channel. Accepts messages only from trusted top-level local shell. */
final class VitraPdfChannel {
    private static final String ORIGIN="https://m0dustudy.github.io", CHANNEL="VitraPdfChannel";
    static final int PICK_PDF=0x5649;
    private final MainActivity activity;
    private final ExecutorService io=Executors.newSingleThreadExecutor();
    private final AtomicBoolean busy=new AtomicBoolean(false);
    private volatile Request picker=null;
    VitraPdfChannel(MainActivity activity){this.activity=activity;}
    private static boolean trusted(WebView view) {
        try {
            Uri u=Uri.parse(view.getUrl());
            return "https".equals(u.getScheme()) && "m0dustudy.github.io".equals(u.getHost()) &&
                (u.getPort()==-1||u.getPort()==443) && (u.getPath()==null||u.getPath().isEmpty()||"/".equals(u.getPath())||"/index.html".equals(u.getPath()));
        } catch(Exception ex){return false;}
    }
    boolean install(WebView view){
        if(!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))return false;
        WebViewCompat.addWebMessageListener(view,CHANNEL,Collections.singleton(ORIGIN),
          (v,message,origin,isMain,reply)->{
            if(!isMain||!"https".equals(origin.getScheme())||!"m0dustudy.github.io".equals(origin.getHost())||(origin.getPort()!=-1&&origin.getPort()!=443)||!trusted(v))return;
            String id="";boolean accepted=false;
            try{
                String raw=message.getData();if(raw==null||raw.length()>16000000)throw new IllegalArgumentException("PDF muito grande.");
                JSONObject j=new JSONObject(raw);id=j.optString("id","");
                String filename=j.optString("filename",""),mode=j.optString("mode","");
                if(!id.matches("[a-zA-Z0-9_-]{1,80}")||!filename.matches("VITRA-degrana-(caixa|contentor)-[0-9-]{6,10}\\.pdf")||!("download".equals(mode)||"picker".equals(mode)))throw new IllegalArgumentException("Nome ou pedido de PDF inválido.");
                if(!busy.compareAndSet(false,true)){reply(reply,id,false,false,"Já existe um salvamento em andamento.",null);return;}accepted=true;
                byte[] bytes=Base64.decode(j.getString("base64"),Base64.DEFAULT);
                if(bytes.length<10||bytes.length>11000000||bytes[0]!=37||bytes[1]!=80||bytes[2]!=68||bytes[3]!=70||bytes[4]!=45)throw new IllegalArgumentException("Arquivo PDF inválido.");
                Request req=new Request(id,filename,bytes,reply);
                if("picker".equals(mode)){picker=req;activity.runOnUiThread(()->{
                    try{Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT);intent.addCategory(Intent.CATEGORY_OPENABLE);intent.setType("application/pdf");intent.putExtra(Intent.EXTRA_TITLE,filename);intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);activity.startActivityForResult(intent,PICK_PDF);}
                    catch(Exception ex){picker=null;finish(req,false,false,"Não foi possível abrir o seletor de arquivos.",null);}
                });}
                else io.execute(()->saveDownload(req));
            }catch(Exception ex){if(accepted)busy.set(false);reply(reply,id,false,false,ex instanceof IllegalArgumentException?ex.getMessage():"Não foi possível preparar a gravação.",null);}
          });
        return true;
    }
    boolean onActivityResult(int requestCode,int resultCode,Intent data){
        if(requestCode!=PICK_PDF)return false;
        Request req=picker;picker=null;if(req==null)return true;
        if(resultCode!=Activity.RESULT_OK||data==null||data.getData()==null){finish(req,false,true,"Salvamento cancelado.",null);return true;}
        Uri uri=data.getData();io.execute(()->{
            try{writeAndVerify(uri,req.bytes);finish(req,true,false,null,actualName(uri,req.name));}
            catch(Exception ex){finish(req,false,false,"Não foi possível confirmar o arquivo no local escolhido. Confira o arquivo ou escolha outra pasta.",null);}
        });return true;
    }
    private void saveDownload(Request req){
        if(Build.VERSION.SDK_INT<Build.VERSION_CODES.Q){finish(req,false,false,"Use a opção Salvar em… nesta versão do Android.",null);return;}
        ContentResolver cr=activity.getContentResolver();Uri uri=null;boolean published=false;
        try{
            ContentValues values=new ContentValues();
            values.put(MediaStore.Downloads.DISPLAY_NAME,req.name);
            values.put(MediaStore.Downloads.MIME_TYPE,"application/pdf");
            values.put(MediaStore.Downloads.RELATIVE_PATH,Environment.DIRECTORY_DOWNLOADS+"/VITRA");
            values.put(MediaStore.Downloads.IS_PENDING,1);
            uri=cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI,values);
            if(uri==null)throw new java.io.IOException("Não foi possível criar o arquivo.");
            writeAndVerify(uri,req.bytes);
            ContentValues done=new ContentValues();done.put(MediaStore.Downloads.IS_PENDING,0);
            int updated=cr.update(uri,done,null,null);
            if(updated<1) {
                try(Cursor c=cr.query(uri,new String[]{MediaStore.Downloads.IS_PENDING},null,null,null)){
                    if(c==null||!c.moveToFirst()||c.getInt(0)!=0)throw new java.io.IOException("Arquivo não finalizado.");
                }
            }
            published=true;finish(req,true,false,null,actualName(uri,req.name));
        }catch(Exception ex){
            if(uri!=null&&!published)try{cr.delete(uri,null,null);}catch(Exception ignored){}
            finish(req,false,false,"Não foi possível salvar em Downloads/VITRA ("+ex.getClass().getSimpleName()+"). Use Salvar em…",null);
        }
    }
    private void writeAndVerify(Uri uri,byte[] bytes) throws Exception {
        ContentResolver cr=activity.getContentResolver();
        try(OutputStream out=cr.openOutputStream(uri,"wt")){
            if(out==null)throw new java.io.IOException("Arquivo inacessível.");
            out.write(bytes);out.flush();
        }
        try(InputStream in=cr.openInputStream(uri)){
            if(in==null)throw new java.io.IOException("Não foi possível conferir o arquivo.");
            byte[] part=new byte[8192];int off=0,n;
            while((n=in.read(part))!=-1){
                if(n==0)continue;if(off+n>bytes.length)throw new java.io.IOException("Tamanho do arquivo divergente.");
                for(int i=0;i<n;i++)if(part[i]!=bytes[off+i])throw new java.io.IOException("Conteúdo do PDF divergente.");
                off+=n;
            }
            if(off!=bytes.length)throw new java.io.IOException("PDF incompleto.");
        }
    }
    private String actualName(Uri uri,String fallback){
        try(Cursor c=activity.getContentResolver().query(uri,new String[]{OpenableColumns.DISPLAY_NAME},null,null,null)){
            if(c!=null&&c.moveToFirst()&&c.getString(0)!=null)return c.getString(0);
        }catch(Exception ignored){}return fallback;
    }
    private void finish(Request req,boolean saved,boolean cancelled,String error,String filename){
        busy.set(false);activity.runOnUiThread(()->reply(req.reply,req.id,saved,cancelled,error,filename));
    }
    private static void reply(JavaScriptReplyProxy reply,String id,boolean saved,boolean cancelled,String error,String filename){
        try{JSONObject j=new JSONObject();j.put("id",id);j.put("saved",saved);j.put("cancelled",cancelled);
            if(error!=null)j.put("message",error);if(filename!=null)j.put("filename",filename);reply.postMessage(j.toString());}catch(Exception ignored){}
    }
    private static final class Request {
        final String id,name;final byte[] bytes;final JavaScriptReplyProxy reply;
        Request(String id,String name,byte[] bytes,JavaScriptReplyProxy reply){this.id=id;this.name=name;this.bytes=bytes;this.reply=reply;}
    }
}

