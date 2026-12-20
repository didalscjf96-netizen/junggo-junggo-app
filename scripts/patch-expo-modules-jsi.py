# expo/expo issue #52754: Xcode 26.2+ rejects "sending 'slot' risks causing data races"
# in expo-modules-jsi JavaScriptObject.swift. Pass the pointer as a plain integer instead.
import glob, sys
old = """    // The isolated closure below runs synchronously on this thread.
    nonisolated(unsafe) let slot = buffer.baseAddress!
"""
new = """    let slot = buffer.baseAddress!
    // Pass the address as a plain integer so the isolated closure doesn't capture a non-Sendable pointer.
    // The isolated closure below runs synchronously on this thread.
    let slotAddress = UInt(bitPattern: slot)
"""
old2 = """      try JavaScriptActor.assumeIsolated {
        try encode(JavaScriptValue.Slot(slot), runtime)
      }"""
new2 = """      try JavaScriptActor.assumeIsolated {
        let slot = UnsafeMutablePointer<facebook.jsi.Value>(bitPattern: slotAddress)!
        try encode(JavaScriptValue.Slot(slot), runtime)
      }"""
files = glob.glob("node_modules/**/expo-modules-jsi/apple/Sources/ExpoModulesJSI/Runtime/Values/JavaScriptObject.swift", recursive=True)
if not files:
    print("expo-modules-jsi source not found"); sys.exit(1)
for f in files:
    s = open(f).read()
    if "slotAddress" in s:
        print("already patched:", f); continue
    if old not in s or old2 not in s:
        print("pattern not found (upstream may have changed):", f); sys.exit(1)
    s = s.replace(old, new, 1).replace(old2, new2, 1)
    open(f, "w").write(s)
    print("patched:", f)
