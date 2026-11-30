#!/bin/bash
# Kịch bản bấm thử app trên emulator, chụp màn hình từng bước
set -u
mkdir -p shots
PKG=com.tutorhub.android
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell settings put system time_12_24 24
adb logcat -c
n=0
shot() { n=$((n+1)); sleep "${2:-3}"; adb exec-out screencap -p > "shots/$(printf %02d $n)-$1.png"; echo "shot $n $1"; }
dump() { adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb pull /sdcard/u.xml /tmp/u.xml >/dev/null 2>&1; }
# tap TEXT [mode]: mode=exact|contains|desc
tap() {
  dump
  local xy
  xy=$(python3 - "$1" "${2:-exact}" <<'PY'
import sys, re, xml.etree.ElementTree as ET
t, mode = sys.argv[1], sys.argv[2]
root = ET.parse('/tmp/u.xml').getroot()
for n in root.iter('node'):
    txt = n.get('text') or ''
    desc = n.get('content-desc') or ''
    ok = (mode == 'exact' and (txt == t or desc == t)) or (mode == 'contains' and (t in txt or t in desc))
    if ok:
        a = list(map(int, re.findall(r'\d+', n.get('bounds'))))
        print((a[0]+a[2])//2, (a[1]+a[3])//2); break
PY
)
  if [ -z "$xy" ]; then echo "NOT FOUND: $1"; return 1; fi
  adb shell input tap $xy; echo "tap $1 @ $xy"
}
crashcheck() { if adb logcat -d | grep -q "FATAL EXCEPTION"; then echo "=== CRASH ==="; adb logcat -d | grep -A30 "FATAL EXCEPTION"; exit 1; fi; }

adb shell am start -n $PKG/.MainActivity
shot login 6
tap "Học viên"; sleep 1
tap "Đăng nhập"
shot tutors 6
crashcheck
tap "/giờ" contains
shot tutor-detail 5
crashcheck
adb shell input swipe 540 1800 540 700 400
shot tutor-detail-scroll 2
adb shell input keyevent BACK; sleep 2
tap "Lịch học"; shot bookings 4
crashcheck
tap "Nguyễn Thu Trang" contains; shot booking-detail 4
crashcheck
adb shell input keyevent BACK; sleep 2
tap "Tin nhắn"; shot conversations 4
tap "Nguyễn Thu Trang" contains; shot chat 4
crashcheck
adb shell input keyevent BACK; sleep 2
tap "Ví"; shot wallet 4
crashcheck
tap "Tài khoản"; shot profile 4
tap "Thông báo"; shot notifications 4
crashcheck
adb shell input keyevent BACK; sleep 2
# Đặt lịch + thanh toán
tap "Gia sư"; sleep 3
tap "/giờ" contains; sleep 5
dump
python3 - <<'PY' > /tmp/slot.txt
import re, xml.etree.ElementTree as ET
root = ET.parse('/tmp/u.xml').getroot()
for n in root.iter('node'):
    t = n.get('text') or ''
    if re.match(r'^\d{2}/\d{2}/\d{4}$', t):
        a = list(map(int, re.findall(r'\d+', n.get('bounds'))))
        print((a[0]+a[2])//2, (a[1]+a[3])//2); break
PY
if [ -s /tmp/slot.txt ]; then
  adb shell input tap $(cat /tmp/slot.txt); shot booking-dialog 3
  tap "Đặt lịch"; shot payment 5
  crashcheck
  tap "Thanh toán thành công"; shot payment-success 4
  tap "Xem buổi học"; shot booking-paid 4
  crashcheck
else
  echo "no slot visible"
fi
# Đăng xuất, đăng nhập gia sư
adb shell input keyevent BACK; sleep 1; adb shell input keyevent BACK; sleep 2
tap "Tài khoản"; sleep 2
adb shell input swipe 540 1800 540 600 300; sleep 1
tap "Đăng xuất"; shot logged-out 4
tap "Gia sư"; sleep 1; tap "Đăng nhập"; shot tutor-home 6
crashcheck
tap "Ví"; shot tutor-wallet 4
crashcheck
echo "SMOKE OK"
