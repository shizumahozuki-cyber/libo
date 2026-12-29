import { Capacitor } from "@capacitor/core";

/** In the Android app there is no print dialog or downloads bar: files go out through the phone's share sheet. */
export const canPrint = !Capacitor.isNativePlatform();

export async function saveFile(blob: Blob, name: string): Promise<"shared" | "saved" | "cancelled"> {
  if (!Capacitor.isNativePlatform()) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    return "saved";
  }
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([import("@capacitor/filesystem"), import("@capacitor/share")]);
  const data = await new Promise<string>((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(",")[1]!);
    r.onerror = () => no(r.error);
    r.readAsDataURL(blob);
  });
  const { uri } = await Filesystem.writeFile({ path: name, data, directory: Directory.Cache });
  try {
    await Share.share({ files: [uri] });
    return "shared";
  } catch {
    return "cancelled";
  }
}
