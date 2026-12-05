/**
 * Guard Element.releasePointerCapture when no capture is active.
 * Prevents NotFoundError / InvalidPointerId from @react-aria/interactions usePress
 * (used by @headlessui/react) on Firefox and touch devices.
 * @see https://github.com/adobe/react-spectrum/issues/9122
 */
export function installSafePointerCaptureRelease(): void {
  if (typeof Element === "undefined") return;

  const proto = Element.prototype as Element & {
    __safePointerCapturePatched?: boolean;
  };
  const native = proto.releasePointerCapture;
  if (!native || proto.__safePointerCapturePatched) return;

  proto.releasePointerCapture = function (
    this: Element,
    pointerId: number,
  ): void {
    if ("hasPointerCapture" in this && !this.hasPointerCapture(pointerId)) {
      return;
    }
    try {
      native.call(this, pointerId);
    } catch {
      // Stale pointer ids can still throw in some browsers during unmount/navigation.
    }
  };
  proto.__safePointerCapturePatched = true;
}
