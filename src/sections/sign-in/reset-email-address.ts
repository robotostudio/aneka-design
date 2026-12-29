/**
 * Whose password is being reset. Kept in memory only, so it survives moving
 * between the prototype's screens and is gone on reload.
 */
let address = "maya@acme.com";

export const resetAddress = () => address;
export const rememberResetAddress = (email: string) => {
  address = email;
};
