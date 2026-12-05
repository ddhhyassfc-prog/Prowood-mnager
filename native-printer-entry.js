import { Printer } from '@capgo/capacitor-printer';
import { CapacitorPluginMlKitTextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';

// Registered at build time so PDF bills can use Android's native print dialog.
window.WoodWorkPrinter = Printer;
window.WoodWorkTextRecognition = CapacitorPluginMlKitTextRecognition;
