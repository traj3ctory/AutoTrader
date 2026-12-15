#!/usr/bin/env python3
"""Sets the app password, or allows another address such as a Tailscale name. Run it yourself in a terminal."""
import getpass
import sys

from services import auth_store, config


def main():
    args = sys.argv[1:]
    try:
        if args[:1] == ["--allow-host"] and len(args) == 2:
            auth_store.allow_host(args[1])
            print(f"The app now answers to {args[1]}")
            return
        if args:
            print("Usage: python3 app/set_password.py [--allow-host NAME]")
            sys.exit(1)
        first = getpass.getpass(f"New password ({config.MIN_PASSWORD_LENGTH}+ characters): ")
        if first != getpass.getpass("Type it again: "):
            raise ValueError("The two entries differ")
        auth_store.set_password(first)
    except (ValueError, auth_store.AuthFileError) as exc:
        print(exc)
        sys.exit(1)
    print(f"Password saved to {config.AUTH_FILE}. Every device now has to sign in again.")


if __name__ == "__main__":
    main()
