export function warnAboutPinArgument() {
  process.stderr.write(
    "warning: --pin is visible in the process list and shell history. Call the library in-process for anything real.\n",
  );
}
