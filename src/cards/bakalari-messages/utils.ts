// utils for Messages

import { toast_msg } from "../shared/utils";

/**
 * Mark a message as seen through the integration service.
 * Toasts are dispatched from `target`, the card element.
 */
export async function signMessage(target: EventTarget, mid: string, child_key: string, hass: any) {
  try {
    await hass.callService("bakalari", "mark_message_as_seen", {
      child_key: child_key,
      message_id: mid,
    });
    toast_msg(target, "Zpráva (" + mid + ") označena jako přečtená.", 4000);
  } catch (err) {
    toast_msg(target, "Nepodařilo se podepsat zprávu. (" + err + ")", 4000);
  }
}
