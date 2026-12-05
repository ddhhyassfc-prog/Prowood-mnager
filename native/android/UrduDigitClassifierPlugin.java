package pk.woodwork.pro;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.tensorflow.lite.Interpreter;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;

@CapacitorPlugin(name = "UrduDigitClassifier")
public class UrduDigitClassifierPlugin extends Plugin {
    private Interpreter interpreter;
    private String modelError;

    private synchronized Interpreter getInterpreter() throws Exception {
        if (interpreter != null) return interpreter;
        try (InputStream input = getContext().getAssets().open("public/models/urdu_digit_cnn.tflite");
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] chunk = new byte[8192];
            int count;
            while ((count = input.read(chunk)) != -1) output.write(chunk, 0, count);
            byte[] model = output.toByteArray();
            ByteBuffer buffer = ByteBuffer.allocateDirect(model.length).order(ByteOrder.nativeOrder());
            buffer.put(model);
            buffer.rewind();
            interpreter = new Interpreter(buffer, new Interpreter.Options().setNumThreads(2));
            return interpreter;
        } catch (Exception error) {
            modelError = error.getMessage();
            throw error;
        }
    }

    @PluginMethod
    public void getModelStatus(PluginCall call) {
        JSObject result = new JSObject();
        try {
            Interpreter model = getInterpreter();
            result.put("ready", true);
            result.put("inputShape", "1x28x28x1");
            result.put("classes", 10);
            result.put("modelError", (String) null);
        } catch (Exception error) {
            result.put("ready", false);
            result.put("modelError", modelError == null ? error.getMessage() : modelError);
        }
        call.resolve(result);
    }

    @PluginMethod
    public void classifyDigit(PluginCall call) {
        String encoded = call.getString("base64Image");
        if (encoded == null || encoded.isEmpty()) {
            call.reject("ایک ہندسے کی crop تصویر درکار ہے");
            return;
        }
        try {
            byte[] bytes = Base64.decode(encoded, Base64.DEFAULT);
            Bitmap source = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
            if (source == null) {
                call.reject("تصویر نہیں پڑھی جا سکی");
                return;
            }
            int left = source.getWidth(), top = source.getHeight(), right = -1, bottom = -1;
            for (int y = 0; y < source.getHeight(); y++) {
                for (int x = 0; x < source.getWidth(); x++) {
                    int pixel = source.getPixel(x, y);
                    int gray = (int) (0.299 * ((pixel >> 16) & 255)
                            + 0.587 * ((pixel >> 8) & 255) + 0.114 * (pixel & 255));
                    if (gray < 200) {
                        if (x < left) left = x;
                        if (x > right) right = x;
                        if (y < top) top = y;
                        if (y > bottom) bottom = y;
                    }
                }
            }
            if (right < left || bottom < top) {
                call.reject("crop میں کوئی واضح سیاہی/ہندسہ نہیں ملا");
                return;
            }
            Bitmap digit = Bitmap.createBitmap(source, left, top,
                    Math.max(1, right - left + 1), Math.max(1, bottom - top + 1));
            Bitmap resized = Bitmap.createScaledBitmap(digit, 28, 28, true);
            float[][][][] input = new float[1][28][28][1];
            for (int y = 0; y < 28; y++) {
                for (int x = 0; x < 28; x++) {
                    int pixel = resized.getPixel(x, y);
                    int gray = (int) (0.299 * ((pixel >> 16) & 255)
                            + 0.587 * ((pixel >> 8) & 255) + 0.114 * (pixel & 255));
                    // UHaT training export uses bright ink on a dark background.
                    input[0][y][x][0] = (255 - gray) / 255.0f;
                }
            }
            float[][] probabilities = new float[1][10];
            getInterpreter().run(input, probabilities);
            int best = 0;
            for (int i = 1; i < 10; i++) if (probabilities[0][i] > probabilities[0][best]) best = i;
            JSObject result = new JSObject();
            result.put("digit", best);
            result.put("confidence", probabilities[0][best]);
            result.put("probabilities", probabilities[0]);
            result.put("inputWidth", source.getWidth());
            result.put("inputHeight", source.getHeight());
            call.resolve(result);
            source.recycle();
            digit.recycle();
            resized.recycle();
        } catch (Exception error) {
            call.reject("اردو ہندسوں کا ماڈل چل نہیں سکا: " + error.getMessage(), error);
        }
    }
}
