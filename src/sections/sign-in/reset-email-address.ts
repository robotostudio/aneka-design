import { workspace } from "@/lib/workspace";

/**
 * Whose password is being reset. Kept in memory only, so it survives moving
 * between the prototype's screens and is gone on reload.
 */
let address = `maya@${workspace.domain}`;

export const resetAddress = () => address;
export const rememberResetAddress = (email: string) => {
  address = email;
};
