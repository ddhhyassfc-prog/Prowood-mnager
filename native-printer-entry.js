import { Printer } from '@capgo/capacitor-printer';

// Registered at build time so PDF bills can use Android's native print dialog.
window.WoodWorkPrinter = Printer;
