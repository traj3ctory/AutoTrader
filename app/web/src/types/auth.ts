export enum AuthState {
  Checking = "checking",
  Unavailable = "unavailable",
  SignedOut = "signed_out",
  SignedIn = "signed_in",
  /** No password is set, so this computer needs none. */
  Open = "open",
}

export interface SessionStatus {
  required: boolean;
  signedIn: boolean;
}
