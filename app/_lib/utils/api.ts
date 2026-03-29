import { LSAVR_DEVICE_ID, X_DEVICE_ID } from "../constants";

export function getApiConfig() {
  if (typeof window === "undefined") return {};
  
  const deviceId = localStorage.getItem(LSAVR_DEVICE_ID);
  return {
    headers: {
      [X_DEVICE_ID]: deviceId || "",
    },
  };
}
