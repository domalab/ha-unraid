import {
  mdiAlert,
  mdiAlertCircle,
  mdiArrowDown,
  mdiArrowUp,
  mdiBattery,
  mdiBatteryAlert,
  mdiBatteryCharging,
  mdiCheckCircle,
  mdiChevronDown,
  mdiChevronUp,
  mdiClockOutline,
  mdiCog,
  mdiCpu64Bit,
  mdiCubeOutline,
  mdiDocker,
  mdiDownload,
  mdiEthernet,
  mdiFlash,
  mdiFolder,
  mdiHarddisk,
  mdiInformation,
  mdiLanConnect,
  mdiLockOutline,
  mdiMemory,
  mdiMonitor,
  mdiOpenInNew,
  mdiPause,
  mdiPlay,
  mdiPower,
  mdiRestart,
  mdiServer,
  mdiShieldAlert,
  mdiShieldCheck,
  mdiSpeedometer,
  mdiStop,
  mdiUpload,
  mdiUsbFlashDrive,
  mdiViewCompact,
  mdiViewGrid,
  mdiViewList,
} from "@mdi/js";
import { html, type TemplateResult } from "lit";

export {
  mdiAlert,
  mdiAlertCircle,
  mdiArrowDown,
  mdiArrowUp,
  mdiBattery,
  mdiBatteryAlert,
  mdiBatteryCharging,
  mdiCheckCircle,
  mdiChevronDown,
  mdiChevronUp,
  mdiClockOutline,
  mdiCog,
  mdiCpu64Bit,
  mdiCubeOutline,
  mdiDocker,
  mdiDownload,
  mdiEthernet,
  mdiFlash,
  mdiFolder,
  mdiHarddisk,
  mdiInformation,
  mdiLanConnect,
  mdiLockOutline,
  mdiMemory,
  mdiMonitor,
  mdiOpenInNew,
  mdiPause,
  mdiPlay,
  mdiPower,
  mdiRestart,
  mdiServer,
  mdiShieldAlert,
  mdiShieldCheck,
  mdiSpeedometer,
  mdiStop,
  mdiUpload,
  mdiUsbFlashDrive,
  mdiViewCompact,
  mdiViewGrid,
  mdiViewList,
};

export function iconTemplate(
  path: string,
  size = 20,
  className = "icon"
): TemplateResult {
  return html`
    <svg
      aria-hidden="true"
      focusable="false"
      class="${className}"
      style="width: ${size}px; height: ${size}px;"
      viewBox="0 0 24 24"
    >
      <path d="${path}" fill="currentColor"></path>
    </svg>
  `;
}
