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
            float[][][][] smokeInput = new float[1][28][28][1];
            float[][] smokeOutput = new float[1][10];
            model.run(smokeInput, smokeOutput);
            float probabilitySum = 0f;
            for (float probability : smokeOutput[0]) {
                if (!Float.isFinite(probability) || probability < 0f || probability > 1f) {
                    throw new IllegalStateException("ماڈل نے غیر درست probability دی");
                }
                probabilitySum += probability;
            }
            if (probabilitySum < 0.95f || probabilitySum > 1.05f) {
                throw new IllegalStateException("ماڈل کا output probability مجموعہ درست نہیں");
            }
            result.put("ready", true);
            result.put("runtimeSmokeTest", true);
            result.put("inputShape", "1x28x28x1");
            result.put("classes", 10);
            result.put("probabilitySum", probabilitySum);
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
        // The web recognizer sends a small, tightly bounded digit crop. Reject oversized
        // payloads before Base64 decoding to avoid unnecessary memory pressure.
        if (encoded.length() > 2_800_000) {
            call.reject("ہندسے کی تصویر مقررہ حد سے بڑی ہے");
            return;
        }
        Bitmap source = null;
        Bitmap resized = null;
        try {
            byte[] bytes = Base64.decode(encoded, Base64.DEFAULT);
            if (bytes.length > 2 * 1024 * 1024) {
                call.reject("ہندسے کی تصویر مقررہ حد سے بڑی ہے");
                return;
            }
            BitmapFactory.Options bounds = new BitmapFactory.Options();
            bounds.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(bytes, 0, bytes.length, bounds);
            long pixelCount = (long) bounds.outWidth * (long) bounds.outHeight;
            if (bounds.outWidth < 1 || bounds.outHeight < 1
                    || bounds.outWidth > 2048 || bounds.outHeight > 2048
                    || pixelCount > 4_194_304L) {
                call.reject("ہندسے کی تصویر کا سائز درست نہیں");
                return;
            }
            source = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
            if (source == null) {
                call.reject("تصویر نہیں پڑھی جا سکی");
                return;
            }
            // The web segmenter supplies a tightly bounded crop with a small white margin.
            // Resize that complete crop, matching the training pipeline's grayscale 28x28 resize.
            resized = Bitmap.createScaledBitmap(source, 28, 28, true);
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
            Interpreter model = getInterpreter();
            synchronized (model) {
                model.run(input, probabilities);
            }
            int best = 0;
            float probabilitySum = 0f;
            for (int i = 0; i < 10; i++) {
                float probability = probabilities[0][i];
                if (!Float.isFinite(probability) || probability < 0f || probability > 1f) {
                    throw new IllegalStateException("ماڈل نے غیر درست probability دی");
                }
                probabilitySum += probability;
                if (probability > probabilities[0][best]) best = i;
            }
            if (probabilitySum < 0.95f || probabilitySum > 1.05f) {
                throw new IllegalStateException("ماڈل کے probabilities کا مجموعہ درست نہیں");
            }
            JSObject result = new JSObject();
            result.put("digit", best);
            result.put("confidence", probabilities[0][best]);
            result.put("probabilities", probabilities[0]);
            result.put("inputWidth", source.getWidth());
            result.put("inputHeight", source.getHeight());
            call.resolve(result);
        } catch (Exception error) {
            call.reject("اردو ہندسوں کا ماڈل چل نہیں سکا: " + error.getMessage(), error);
        } finally {
            if (resized != null && resized != source && !resized.isRecycled()) resized.recycle();
            if (source != null && !source.isRecycled()) source.recycle();
        }
    }
}