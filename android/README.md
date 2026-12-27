# Attendance app

Club admins use it to mark who came to a morning session, and to record monthly and Friday match fees
as they are received. Members see their own recent attendance.
It signs in with the same account as the website and reads and writes the same club records, under
the same database access rules.

The screens are in `src/attendance-app` and are shared by both phones:

- **Android:** an APK with the screens packed inside. This folder holds what wraps them.
- **iPhone:** the website's `/attendance` page. Open it in Safari, then Share, Add to Home Screen.

## Building the APK

Needs `bun install`, plus these Ubuntu packages:

```sh
apt-get install default-jdk-headless aapt apksigner zipalign dalvik-exchange android-sdk-platform-23
```

Raise `VERSION_CODE` in `build.sh`, then:

```sh
KEYSTORE=/path/to/mfc-attendance.keystore KEYSTORE_PASSWORD_FILE=/path/to/keystore-password.txt android/build.sh
```

Always sign with the same key: phones refuse an update signed with another one. The key is not in
this repository and must never be added to it.

A change to the screens reaches iPhones when the website is published. Android phones need a new APK.
